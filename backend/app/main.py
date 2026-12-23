
from contextlib import asynccontextmanager
from html import escape

from fastapi import (
    FastAPI, Depends, HTTPException,
    UploadFile, File, Form, Request
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db import Base, engine, get_db, SessionLocal
from app.models import User, Device, Audit
from app.security import hashpw, checkpw, token, userdep

from app.parsers.normalize import detect, parse
from app.compliance.engine import checks, score, security_summary
from app.ai_engine.explain import explain
from app.ai_engine.remediation import generate_remediation
from app.audit.chain import add, verify


# ---------------- DATA MODELS ----------------

class Register(BaseModel):
    username: str
    password: str = Field(min_length=10, max_length=128)


# ---------------- USER OWNERSHIP HELPERS ----------------

def authenticated_user_id(user):
    """Extract the ID of the authenticated user."""

    if isinstance(user, dict):
        user_id = user.get("id")
    elif isinstance(user, int):
        user_id = user
    else:
        user_id = getattr(user, "id", None)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Unable to identify authenticated user"
        )

    try:
        return int(user_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid authenticated user"
        )


def get_owned_audit(db, audit_id, user):
    """Return an audit only if it belongs to the current user."""

    owner_id = authenticated_user_id(user)

    audit = (
        db.query(Audit)
        .filter(
            Audit.id == audit_id,
            Audit.user_id == owner_id
        )
        .first()
    )

    if audit is None:
        raise HTTPException(
            status_code=404,
            detail="Audit not found"
        )

    return audit


# ---------------- APPLICATION STARTUP ----------------

@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)

    if settings.seed_demo_user:
        db = SessionLocal()

        try:
            existing = (
                db.query(User)
                .filter_by(username="admin")
                .first()
            )

            if not existing:
                db.add(
                    User(
                        username="admin",
                        password_hash=hashpw("ChangeMe123!")
                    )
                )
                db.commit()

        finally:
            db.close()

    yield


app = FastAPI(
    title="NetAudit AI",
    version="2.2.0",
    lifespan=lifespan
)


# ---------------- CORS CONFIGURATION ----------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.1.56:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- HOME ----------------

@app.get("/")
def home():
    return {
        "project": "NetAudit AI",
        "status": "running",
        "version": "2.2.0",
        "docs": "/docs"
    }


# ---------------- AUTHENTICATION ----------------

@app.post("/api/auth/register")
def register(
    data: Register,
    db: Session = Depends(get_db)
):
    existing = (
        db.query(User)
        .filter_by(username=data.username)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Username already exists"
        )

    user = User(
        username=data.username,
        password_hash=hashpw(data.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "id": user.id,
        "username": user.username
    }


@app.post("/api/auth/login")
async def login(
    request: Request,
    db: Session = Depends(get_db)
):
    try:
        content_type = request.headers.get(
            "content-type", ""
        )

        if "application/json" in content_type:
            data = await request.json()
        else:
            data = await request.form()

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid login request"
        )

    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        raise HTTPException(
            status_code=400,
            detail="Username and password are required"
        )

    user = (
        db.query(User)
        .filter_by(username=username)
        .first()
    )

    if not user or not checkpw(
        password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

    return {
        "access_token": token(user.id),
        "token_type": "bearer"
    }


# ---------------- AUDIT HISTORY ----------------

@app.get("/api/audits")
def audits(
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    owner_id = authenticated_user_id(user)

    records = (
        db.query(Audit)
        .filter(Audit.user_id == owner_id)
        .order_by(Audit.id.desc())
        .limit(100)
        .all()
    )

    return [
        {
            "id": audit.id,
            "device_name": audit.device_name,
            "vendor": audit.vendor,
            "compliance_score": audit.compliance_score,
            "finding_count": len(audit.findings or [])
        }
        for audit in records
    ]


# ---------------- CONFIGURATION ANALYSIS ----------------

@app.post("/api/audits/upload")
async def upload(
    file: UploadFile = File(...),
    device_name: str = Form("Uploaded device"),
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    owner_id = authenticated_user_id(user)

    if (
        not file.filename
        or not file.filename.lower().endswith(
            (".cfg", ".conf", ".txt")
        )
    ):
        raise HTTPException(
            status_code=400,
            detail="Upload .cfg, .conf or .txt files only"
        )

    raw = await file.read(2_000_001)

    if len(raw) > 2_000_000:
        raise HTTPException(
            status_code=413,
            detail="Configuration file is too large"
        )

    if not raw:
        raise HTTPException(
            status_code=400,
            detail="Configuration file is empty"
        )

    try:
        config_text = raw.decode("utf-8")

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="Configuration file must use UTF-8 encoding"
        )

    # Detect network vendor
    vendor = detect(config_text)

    # Reject unsupported or unknown configurations
    if vendor not in ("cisco", "juniper", "fortinet"):
        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported or invalid configuration file. "
                "Only Cisco, Juniper and Fortinet configurations "
                "are supported."
            )
        )

    # Normalize configuration
    normalized = parse(
        config_text,
        vendor
    )

    findings = explain(
        checks(normalized)
    )

    summary = security_summary(findings)

    remediation = generate_remediation(
        findings,
        vendor
    )

    device = Device(
        name=device_name,
        vendor=vendor,
        hostname=normalized.get("hostname", "unknown")
    )

    db.add(device)
    db.flush()

    audit = Audit(
        user_id=owner_id,
        device_id=device.id,
        device_name=device_name,
        vendor=vendor,
        compliance_score=score(findings),
        findings=findings,
        normalized=normalized
    )

    db.add(audit)
    db.flush()

    add(
        db,
        "configuration_audited",
        {
            "audit_id": audit.id,
            "user_id": owner_id,
            "vendor": vendor,
            "score": audit.compliance_score
        }
    )

    db.commit()
    db.refresh(audit)

    return {
        "id": audit.id,
        "device_name": device_name,
        "vendor": vendor,
        "compliance_score": audit.compliance_score,
        "security_summary": summary,
        "findings": findings,
        "normalized_config": normalized,
        "remediation": remediation
    }


# ---------------- AUDIT DETAILS ----------------

@app.get("/api/audits/{audit_id}")
def detail(
    audit_id: int,
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    audit = get_owned_audit(db, audit_id, user)

    return {
        "id": audit.id,
        "device_name": audit.device_name,
        "vendor": audit.vendor,
        "compliance_score": audit.compliance_score,
        "security_summary": security_summary(
            audit.findings or []
        ),
        "findings": audit.findings or [],
        "normalized_config": audit.normalized or {},
        "remediation": generate_remediation(
            audit.findings or [],
            audit.vendor
        )
    }


# ---------------- REMEDIATION API ----------------

@app.get("/api/audits/{audit_id}/remediation")
def remediation_report(
    audit_id: int,
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    audit = get_owned_audit(db, audit_id, user)

    return {
        "audit_id": audit.id,
        "device_name": audit.device_name,
        "vendor": audit.vendor,
        "execution_mode": "advisory_only",
        "remediation": generate_remediation(
            audit.findings or [],
            audit.vendor
        )
    }


# ---------------- REPORT GENERATION ----------------

@app.get("/api/audits/{audit_id}/report")
def report(
    audit_id: int,
    format: str = "json",
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    audit = get_owned_audit(db, audit_id, user)

    findings = audit.findings or []

    remediation = generate_remediation(
        findings,
        audit.vendor
    )

    summary = security_summary(findings)

    if format == "html":

        finding_rows = ""

        for finding in findings:
            finding_rows += f"""
            <tr>
                <td>{escape(str(finding.get('rule_id', '')))}</td>
                <td>{escape(str(finding.get('title', '')))}</td>
                <td>{escape(str(finding.get('severity', '')))}</td>
                <td>{escape(str(finding.get('recommendation', '')))}</td>
            </tr>
            """

        remediation_sections = ""

        for item in remediation:

            commands = item.get("commands", [])

            if commands:
                command_html = (
                    "<pre>" +
                    escape("\n".join(commands)) +
                    "</pre>"
                )
            else:
                command_html = (
                    "<p>Manual review required. "
                    "No generic commands generated.</p>"
                )

            remediation_sections += f"""
            <section>
                <h3>{escape(str(item.get('finding', '')))}</h3>

                <p>
                    <b>Vendor:</b>
                    {escape(str(item.get('vendor', '')))}
                </p>

                <p>
                    <b>Severity:</b>
                    {escape(str(item.get('severity', '')))}
                </p>

                <p>
                    <b>Status:</b>
                    {escape(str(item.get('status', '')))}
                </p>

                {command_html}
            </section>
            """

        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>NetAudit AI Security Audit Report</title>

            <style>
                body {{
                    font-family: Arial, sans-serif;
                    margin: 35px;
                    color: #222;
                    line-height: 1.5;
                }}

                h1, h2 {{
                    color: #17365d;
                }}

                table {{
                    border-collapse: collapse;
                    width: 100%;
                }}

                th, td {{
                    border: 1px solid #ccc;
                    padding: 10px;
                    text-align: left;
                }}

                th {{
                    background: #e8eef7;
                }}

                section {{
                    border: 1px solid #ddd;
                    padding: 15px;
                    margin: 15px 0;
                }}

                pre {{
                    background: #f2f2f2;
                    padding: 12px;
                    white-space: pre-wrap;
                }}

                .warning {{
                    background: #fff4dc;
                    padding: 15px;
                    border-left: 5px solid #d99b00;
                }}
            </style>
        </head>

        <body>

            <h1>NetAudit AI</h1>

            <h2>Network Security Compliance Audit Report</h2>

            <p>
                <b>Device:</b>
                {escape(str(audit.device_name))}
            </p>

            <p>
                <b>Vendor:</b>
                {escape(str(audit.vendor))}
            </p>

            <p>
                <b>Security Score:</b>
                {audit.compliance_score}%
            </p>

            <p>
                <b>Security Posture:</b>
                {escape(str(summary['security_posture']))}
            </p>

            <h2>Severity Summary</h2>

            <ul>
                <li>Critical: {summary['severity_counts']['critical']}</li>
                <li>High: {summary['severity_counts']['high']}</li>
                <li>Medium: {summary['severity_counts']['medium']}</li>
                <li>Low: {summary['severity_counts']['low']}</li>
            </ul>

            <h2>Security Findings</h2>

            <table>
                <tr>
                    <th>Rule ID</th>
                    <th>Finding</th>
                    <th>Severity</th>
                    <th>Recommendation</th>
                </tr>

                {finding_rows}

            </table>

            <h2>Remediation Recommendations</h2>

            {remediation_sections}

            <div class="warning">
                <b>Important Security Notice:</b>

                Remediation commands are advisory templates.
                Verify the device model, operating system version,
                command syntax and access requirements before use.
                Obtain approval through your organization's change
                management process. NetAudit AI does not execute
                these commands.
            </div>

            <p>
                Generated by NetAudit AI Security Compliance Auditor.
            </p>

        </body>
        </html>
        """

        return Response(
            html,
            media_type="text/html"
        )

    if format != "json":
        raise HTTPException(
            status_code=400,
            detail="Supported formats: json, html"
        )

    return {
        "id": audit.id,
        "device": audit.device_name,
        "vendor": audit.vendor,
        "score": audit.compliance_score,
        "security_summary": summary,
        "findings": findings,
        "remediation": remediation
    }


# ---------------- AUDIT INTEGRITY ----------------

@app.get("/api/audit-integrity/verify")
def integrity(
    db: Session = Depends(get_db),
    user=Depends(userdep)
):
    authenticated_user_id(user)
    return verify(db)
