# NetAudit AI
Runnable starter for SIH26155, based on the problem title. This is a proposed implementation, not the official NTRO technical specification. Verify detailed requirements before submission.

## Local run
Backend (Python 3.11+):
    cd backend
    py -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    copy .env.example .env
    uvicorn app.main:app --reload

Frontend (Node 20+), in another terminal:
    cd frontend
    npm install
    npm run dev

Open http://localhost:5173; API docs http://127.0.0.1:8000/docs.
Demo account when seeding is enabled: admin / ChangeMe123! Change credentials and JWT secret before deployment.
Docker: copy .env.example to .env, then docker compose up --build.

Includes FastAPI, React/Vite, SQLite default/PostgreSQL Docker, JWT login, config upload, starter vendor detection, YAML policy checks, findings and scoring, deterministic AI-style explanations, SHA-256 audit chain verification, HTML report, sample configs and tests.

Limitations: starter parsers are not complete vendor grammars; rules are illustrative, not official controls; explanation layer is deterministic, not a connected LLM; hash chaining is tamper-evident logging, not decentralized blockchain. Live collection and production security hardening are not included. Do not use production configs or credentials without review.
