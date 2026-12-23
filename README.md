# NetAudit AI

### Intelligent Network Security Compliance Auditor

**Live Application:** [NetAudit AI – Open Application](https://netaudit-ai-frontend.onrender.com/)

NetAudit AI is a network security auditing application developed as a proposed implementation for **SIH26155**. It analyzes network device configurations, identifies security misconfigurations, calculates compliance scores, and provides remediation recommendations.

> **Disclaimer:** This is a proposed implementation based on the problem title, not the official NTRO technical specification. Verify the official requirements before submission.

## Features

- JWT-based user authentication.
- Network configuration file uploads.
- Multi-vendor support for Cisco, Juniper and Fortinet.
- Automated security configuration checks.
- Security compliance scoring.
- Severity classification: Critical, High, Medium and Low.
- AI-style explanations for detected security issues.
- Vendor-specific remediation recommendations.
- Audit history and assessment details.
- SHA-256 audit integrity verification.
- Downloadable HTML security reports.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | SQLite / PostgreSQL |
| Authentication | JWT |
| Security | SHA-256 hash chaining |
| Configuration policies | YAML |
| Reports | HTML |

## Project Structure

```text
NetAudit-AI/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── parsers/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── style.css
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

## Security Assessment Workflow

1. User logs into the application.
2. User uploads a network device configuration file.
3. The backend identifies the network vendor.
4. Configuration settings are analyzed against available security policies.
5. Security findings are generated.
6. A compliance score is calculated.
7. Explanations and remediation recommendations are displayed.
8. Audit events are recorded and integrity can be verified.
9. User can download the HTML audit report.

## Security and Safety

- Configure a strong JWT secret before deployment.
- Never share `.env` files, passwords or authentication tokens.
- Do not upload sensitive production network configurations without authorization.
- Remediation commands are advisory templates only.
- Verify device model, operating system and command syntax before applying recommendations.
- NetAudit AI does not automatically execute remediation commands on network devices.

## Current Limitations

- Vendor parsers are starter implementations, not complete vendor grammars.
- Security rules are illustrative and are not official NTRO controls.
- The explanation layer is deterministic and does not connect to an external LLM.
- SHA-256 hash chaining provides tamper-evident audit logging, not decentralized blockchain.
- Live network device collection is not implemented.
- Additional production security hardening is required.

## Future Enhancements

- Expand network vendor support.
- Introduce more comprehensive security policies.
- Integrate an external LLM for contextual security explanations.
- Add live network device monitoring.
- Improve dashboard responsiveness.
- Introduce PDF report generation.
- Strengthen deployment and authentication security.

## Developer

**Vyshnavi Rayapaneni**

B.Tech – Artificial Intelligence and Data Science

## Project Status

Core application functionality has been implemented and tested.

This project is a proposed implementation for SIH26155 and requires further validation against the official problem requirements before final submission.