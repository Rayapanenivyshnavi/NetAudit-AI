
REMEDIATIONS = {
    "TEL-001": {
        "cisco": [
            "configure terminal",
            "line vty 0 4",
            "transport input ssh",
            "end"
        ],
        "juniper": [
            "delete system services telnet",
            "commit check"
        ],
        "fortinet": [
            "config system global",
            "set admin-telnet disable",
            "end"
        ]
    },

    "SSH-001": {
        "cisco": [
            "configure terminal",
            "ip domain-name example.local",
            "crypto key generate rsa",
            "ip ssh version 2",
            "end"
        ],
        "juniper": [
            "set system services ssh",
            "commit check"
        ],
        "fortinet": [
            "config system global",
            "set admin-ssh enable",
            "end"
        ]
    },

    "SSH-002": {
        "cisco": [
            "configure terminal",
            "ip ssh version 2",
            "end"
        ],
        "juniper": [
            "set system services ssh protocol-version v2",
            "commit check"
        ],
        "fortinet": [
            "Review FortiOS SSH management protocol settings and disable weak protocol versions where supported."
        ]
    },

    "BANNER-001": {
        "cisco": [
            "configure terminal",
            "banner login # Authorized access only #",
            "end"
        ],
        "juniper": [
            'set system login message "Authorized access only"',
            "commit check"
        ],
        "fortinet": [
            "config system global",
            "set pre-login-banner enable",
            "end"
        ]
    },

    "PASS-001": {
        "cisco": [
            "configure terminal",
            "service password-encryption",
            "end"
        ],
        "juniper": [
            "Review authentication configuration and use approved encrypted password authentication."
        ],
        "fortinet": [
            "Review administrator accounts and enforce approved credential protection settings."
        ]
    },

    "WEB-001": {
        "cisco": [
            "configure terminal",
            "no ip http server",
            "ip http secure-server",
            "end"
        ],
        "juniper": [
            "Review enabled web-management services and disable unencrypted HTTP access."
        ],
        "fortinet": [
            "Review administrative HTTPS settings and disable unencrypted HTTP management where supported."
        ]
    },

    "HOST-001": {
        "cisco": [
            "configure terminal",
            "hostname REPLACE_WITH_DEVICE_NAME",
            "end"
        ],
        "juniper": [
            "set system host-name REPLACE_WITH_DEVICE_NAME",
            "commit check"
        ],
        "fortinet": [
            "config system global",
            "set hostname REPLACE_WITH_DEVICE_NAME",
            "end"
        ]
    }
}


def generate_remediation(findings, vendor):
    results = []
    normalized_vendor = (vendor or "unknown").lower()

    for finding in findings:
        rule_id = finding.get("rule_id")
        vendor_commands = REMEDIATIONS.get(rule_id, {})
        commands = vendor_commands.get(normalized_vendor, [])

        results.append({
            "rule_id": rule_id,
            "finding": finding.get("title"),
            "severity": finding.get("severity"),
            "vendor": normalized_vendor,
            "commands": commands,
            "status": (
                "remediation_available"
                if commands
                else "manual_review_required"
            ),
            "execution_mode": "manual_approval_required",
            "warning": (
                "Review commands against the device model, OS version, "
                "approved baseline and change-management procedure before use."
            )
        })

    return results
