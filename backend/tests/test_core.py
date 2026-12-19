
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base
from app.models import AuditEvent
from app.parsers.normalize import detect, parse
from app.compliance.engine import checks, score
from app.audit.chain import add, verify


CONFIG_DIR = Path(__file__).resolve().parents[2] / "configs" / "sample_devices"


def load_config(filename):
    return (CONFIG_DIR / filename).read_text(encoding="utf-8")


def create_test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine)
    return engine, TestSession()


def test_vendor_detection():
    assert detect("set system host-name edge") == "juniper"
    assert detect("hostname edge") == "cisco"
    assert detect("config system global\nend") == "fortinet"


def test_cisco_parser():
    text = load_config("cisco_router.cfg")
    result = parse(text, detect(text))

    assert result["vendor"] == "cisco"
    assert result["hostname"] == "edge-cisco-01"
    assert result["telnet_enabled"] is True
    assert result["login_banner"] is True
    assert result["password_encryption"] is True


def test_juniper_parser():
    text = load_config("juniper_router.conf")
    result = parse(text, detect(text))

    assert result["vendor"] == "juniper"
    assert result["hostname"] == "edge-juniper-01"
    assert result["ssh_enabled"] is True
    assert result["telnet_enabled"] is True
    assert result["login_banner"] is True


def test_fortinet_parser():
    text = load_config("fortinet_firewall.conf")
    result = parse(text, detect(text))

    assert result["vendor"] == "fortinet"
    assert result["hostname"] == "edge-fortigate-01"
    assert result["ssh_enabled"] is True
    assert result["telnet_enabled"] is True


def test_telnet_compliance():
    findings = checks(
        parse("hostname edge\ntransport input telnet", "cisco")
    )

    assert any(x["rule_id"] == "TEL-001" for x in findings)
    assert score(findings) < 100


def test_http_service_compliance():
    config = {
        "unused_services": ["ip http server"]
    }

    findings = checks(config)

    assert any(x["rule_id"] == "WEB-001" for x in findings)


def test_missing_hostname_compliance():
    config = {
        "hostname": "unknown"
    }

    findings = checks(config)

    assert any(x["rule_id"] == "HOST-001" for x in findings)


def test_audit_chain_valid():
    engine, db = create_test_db()

    try:
        add(db, "test_event", {"device": "router-01"})
        add(db, "test_event", {"device": "firewall-01"})
        db.commit()

        result = verify(db)

        assert result["valid"] is True
        assert result["checked"] == 2
        assert result["failed_event_id"] is None

    finally:
        db.close()
        engine.dispose()


def test_audit_chain_detects_tampering():
    engine, db = create_test_db()

    try:
        add(db, "test_event", {"device": "router-01"})
        db.commit()

        event = db.query(AuditEvent).first()
        event.payload = '{"device":"modified-device"}'
        db.commit()

        result = verify(db)

        assert result["valid"] is False
        assert result["failed_event_id"] == event.id

    finally:
        db.close()
        engine.dispose()
