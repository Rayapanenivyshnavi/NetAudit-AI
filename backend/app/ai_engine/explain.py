
SEVERITY_ORDER = {
    "critical": 1,
    "high": 2,
    "medium": 3,
    "low": 4,
}

EXPLANATIONS = {
    "TEL-001": (
        "Telnet sends management traffic without adequate transport "
        "encryption. Credentials and administrative sessions may be exposed."
    ),
    "SSH-001": (
        "SSH management is not enabled or was not detected. Secure remote "
        "administration should use an approved SSH configuration."
    ),
    "SSH-002": (
        "A weak SSH protocol indicator was detected. Older protocol versions "
        "may expose management sessions to known security weaknesses."
    ),
    "BANNER-001": (
        "The configuration does not show an approved login warning banner. "
        "A banner communicates authorized-use restrictions."
    ),
    "PASS-001": (
        "The expected password-protection indicator was not detected. "
        "Review credential storage and approved encryption settings."
    ),
    "WEB-001": (
        "An insecure HTTP management service indicator was detected. "
        "Prefer HTTPS for protected administrative access."
    ),
    "HOST-001": (
        "A meaningful device hostname was not detected. Unique hostnames "
        "improve inventory, monitoring and incident response."
    ),
}


def explain(findings):
    results = []

    for finding in findings:
        rule_id = finding.get("rule_id", "UNKNOWN")
        severity = finding.get("severity", "low").lower()

        explanation = EXPLANATIONS.get(
            rule_id,
            "This configuration finding may weaken device security. "
            "Review the recommendation against your approved baseline."
        )

        results.append({
            **finding,
            "ai_explanation": explanation,
            "priority": SEVERITY_ORDER.get(severity, 5)
        })

    return sorted(
        results,
        key=lambda item: (
            item["priority"],
            item.get("rule_id", "")
        )
    )
