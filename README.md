
# ◈ NetAudit AI
### Intelligent Network Security Compliance Auditor

NetAudit AI is a proposed implementation for **SIH26155**, designed to analyze network device configurations, identify security misconfigurations, calculate compliance scores, and provide remediation recommendations.

> **Disclaimer:** This is a proposed starter implementation based on the problem title, not the official NTRO technical specification. Verify the detailed requirements before submission.

## 🚀 Features

- **Authentication:** JWT-based user login.
- **Configuration Upload:** Upload network device configuration files.
- **Multi-Vendor Analysis:** Starter support for Cisco, Juniper and Fortinet.
- **Security Auditing:** Identify configuration weaknesses using security policies.
- **Compliance Scoring:** Calculate security compliance scores.
- **Severity Classification:** Critical, High, Medium and Low findings.
- **AI-Style Explanations:** Understand detected security issues through deterministic explanations.
- **Remediation Suggestions:** Vendor-specific corrective command templates.
- **Audit History:** Review previous security assessments.
- **Audit Integrity:** SHA-256 hash-chain verification of audit events.
- **HTML Reports:** Download detailed security assessment reports.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Authentication | JWT |
| Database | SQLite / PostgreSQL (Docker configuration) |
| Security | SHA-256 hash chaining |
| Configuration policies | YAML |
| Reports | HTML |

## 🏗️ Project Architecture

```text
User
  |
  v
React + Vite Frontend
  |
  v
FastAPI Backend
  |
  +---- Authentication
  |
  +---- Configuration Upload
  |
  +---- Vendor Detection and Parsing
  |
  +---- YAML Security Policy Checks
  |
  +---- Compliance Scoring
  |
  +---- Security Findings
  |
  +---- Remediation Recommendations
  |
  +---- Audit History and SHA-256 Verification
  |
  v
Database
  |
  v
HTML Security Audit Report
```

## ⚙️ Requirements

- Python 3.11+
- Node.js 20+
- npm
- Git

## 💻 Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/Rayapanenivyshnavi/NetAudit-AI.git
cd NetAudit-AI
```

### 2. Backend setup

Open a terminal:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Configure the environment variables in `.env` before starting the backend.

Run the backend:

```bash
uvicorn app.main:app --reload
```

Backend:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 3. Frontend setup

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

http://localhost:5173

## 🔍 Security Assessment Workflow

1. User logs into the application.
2. User uploads a network device configuration.
3. Backend detects the vendor.
4. Configuration is analyzed against available security policies.
5. Security findings are generated.
6. A compliance score is calculated.
7. Explanations and remediation suggestions are displayed.
8. Audit events are recorded and integrity can be verified.
9. User downloads the HTML audit report.

## 🐳 Docker Setup

The project includes Docker Compose configuration.

Copy the environment example file to `.env` in the location expected by your Docker configuration, configure the required values, and run:

```bash
docker compose up --build
```

## 🔐 Security and Safety

- Change default credentials before deployment.
- Use a strong, private JWT secret.
- Never commit `.env` files, passwords or access tokens.
- Review configuration files before uploading.
- Remediation commands are advisory templates only.
- NetAudit AI does not automatically execute commands on network devices.
- Verify device model, operating system, syntax and access requirements before applying any suggested changes.

## ⚠️ Current Limitations

- Vendor parsers are starter implementations, not complete vendor grammars.
- Security rules are illustrative and are not official NTRO controls.
- The explanation layer is deterministic and does not connect to an external LLM.
- SHA-256 hash chaining provides tamper-evident audit logging, not decentralized blockchain.
- Live network device collection is not implemented.
- Production security hardening is still required.

## 🔮 Future Enhancements

- Expand vendor configuration support.
- Add more comprehensive security policies.
- Integrate an external LLM for contextual security explanations.
- Introduce live network device monitoring.
- Improve dashboard responsiveness.
- Add PDF report generation.
- Strengthen authentication and deployment security.

## 👩‍💻 Developer

**Vyshnavi Rayapaneni**

B.Tech – Artificial Intelligence and Data Science

## 📌 Project Status

Core application functionality implemented and tested.

This project is a proposed implementation for SIH26155 and requires further validation against official problem requirements before final submission.
