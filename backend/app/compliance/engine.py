
from pathlib import Path
import yaml

POLICY = Path(__file__).resolve().parents[2] / "policies" / "baseline.yaml"

SEVERITY_WEIGHTS = {
    "critical": 25,
    "high": 15,
    "medium": 8,
    "low": 3
}


def checks(config):
    rules = yaml.safe_load(
        POLICY.read_text(encoding="utf-8")
    )["rules"]

    findings = []

    for rule in rules:
        value = config.get(rule["field"])
        failed = False

        if rule.get("fail_if_nonempty"):
            failed = bool(value)
        elif "fail_values" in rule:
            failed = value in rule["fail_values"]
        elif rule.get("must_be_true"):
            failed = not bool(value)

        if failed:
            findings.append({
                "rule_id": rule["id"],
                "title": rule["title"],
                "severity": rule["severity"],
                "description": rule["description"],
                "recommendation": rule["recommendation"]
            })

    for service in config.get("unused_services", []):
        findings.append({
            "rule_id": "SVC-001",
            "title": "Potentially unnecessary service enabled",
            "severity": "medium",
            "description": service,
            "recommendation": (
                "Disable if not required by an approved business use case."
            )
        })

    return findings


def score(findings):
    total_penalty = sum(
        SEVERITY_WEIGHTS.get(item["severity"], 0)
        for item in findings
    )

    return max(0, 100 - total_penalty)


def security_summary(findings):
    counts = {
        "critical": 0,
        "high": 0,
        "medium": 0,
        "low": 0
    }

    for finding in findings:
        severity = finding.get("severity", "").lower()

        if severity in counts:
            counts[severity] += 1

    overall_score = score(findings)

    if counts["critical"] > 0:
        posture = "Critical"
    elif overall_score >= 85:
        posture = "Good"
    elif overall_score >= 70:
        posture = "Moderate"
    elif overall_score >= 50:
        posture = "Poor"
    else:
        posture = "Critical"

    return {
        "security_score": overall_score,
        "security_posture": posture,
        "total_findings": len(findings),
        "severity_counts": counts
    }
