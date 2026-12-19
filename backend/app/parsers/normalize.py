
import re


def detect(text):
    """Identify the network vendor from configuration syntax."""
    t = text.lower()

    if "config system global" in t or "config system admin" in t or "set admin-ssh" in t:
        return "fortinet"

    if "set system host-name" in t or "set system services" in t or "set security" in t:
        return "juniper"

    if re.search(r"^\s*hostname\s+", text, re.I | re.M):
        return "cisco"

    if re.search(r"^\s*version\s+\d", text, re.I | re.M):
        return "cisco"

    return "unknown"


def _juniper_service(lines, service):
    """Evaluate Juniper service statements, respecting later delete statements."""
    state = None

    for line in lines:
        line = line.strip().lower()

        if re.match(rf"^set system services {service}(?:\s|$)", line):
            state = True
        elif re.match(rf"^delete system services {service}(?:\s|$)", line):
            state = False

    return state is True


def parse(text, vendor):
    """Normalize supported Cisco IOS, Juniper JunOS and FortiGate settings."""
    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip() and not line.strip().startswith(("!", "#"))
    ]

    low = text.lower()
    hostname = "unknown"

    ssh_enabled = False
    telnet_enabled = False
    ssh_weak = False
    login_banner = False
    password_encryption = False

    if vendor == "cisco":
        for line in lines:
            match = re.match(r"hostname\s+(\S+)", line, re.I)
            if match:
                hostname = match.group(1)

        ssh_enabled = bool(
            re.search(r"^\s*ip ssh version [2-9]\b", text, re.I | re.M)
            or re.search(r"^\s*transport input .*?\bssh\b", text, re.I | re.M)
        )

        telnet_enabled = bool(
            re.search(r"^\s*transport input (?:all|.*\btelnet\b)", text, re.I | re.M)
        )

        ssh_weak = bool(
            re.search(r"^\s*ip ssh version 1(?:\s|$)", text, re.I | re.M)
        )

        login_banner = bool(
            re.search(r"^\s*banner login\b", text, re.I | re.M)
        )

        password_encryption = bool(
            re.search(r"^\s*service password-encryption\s*$", text, re.I | re.M)
        )

    elif vendor == "juniper":
        for line in lines:
            match = re.match(r'set system host-name\s+"?([^"\s]+)', line, re.I)
            if match:
                hostname = match.group(1)

        ssh_enabled = _juniper_service(lines, "ssh")
        telnet_enabled = _juniper_service(lines, "telnet")

        ssh_weak = bool(re.search(r"protocol-version\s+v?1\b", low))

        login_banner = bool(
            re.search(r"^\s*set system login message\s+", text, re.I | re.M)
        )

        password_encryption = bool(
            re.search(r"^\s*set system login password\s+encrypted-password\b", text, re.I | re.M)
        )

    elif vendor == "fortinet":
        for line in lines:
            match = re.match(r"set hostname\s+(.+)", line, re.I)
            if match:
                hostname = match.group(1).strip('"')

        ssh_enabled = bool(
            re.search(r"^\s*set admin-ssh enable\s*$", text, re.I | re.M)
        )

        telnet_enabled = bool(
            re.search(r"^\s*set admin-telnet enable\s*$", text, re.I | re.M)
        )

        ssh_weak = bool(
            re.search(r"^\s*set admin-ssh-protocol\s+v1\b", text, re.I | re.M)
        )

        login_banner = bool(
            re.search(r"^\s*set pre-login-banner enable\s*$", text, re.I | re.M)
        )

        password_encryption = bool(
            re.search(r"^\s*set password ENC\s+", text, re.I | re.M)
        )

    unused_services = [
        line for line in lines
        if re.search(r"\bip http server\b", line, re.I)
    ]

    return {
        "vendor": vendor,
        "hostname": hostname,
        "ssh_enabled": ssh_enabled,
        "ssh_weak": ssh_weak,
        "telnet_enabled": telnet_enabled,
        "login_banner": login_banner,
        "password_encryption": password_encryption,
        "unused_services": unused_services,
        "line_count": len(lines),
        "parser_version": "2.0"
    }
