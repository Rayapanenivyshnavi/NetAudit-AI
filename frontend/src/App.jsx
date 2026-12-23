
import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:8000`;

const DEMO_USERNAME = "";

const styles = `
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #0b1220;
  color: #e8eef8;
  font-family: Inter, Segoe UI, Arial, sans-serif;
}
button, input, select { font: inherit; }
button { cursor: pointer; }
.app { min-height: 100vh; }
.topbar {
  height: 72px;
  padding: 0 5%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #111c30;
  border-bottom: 1px solid #263651;
}
.brand { display:flex; align-items:center; gap:12px; }
.brand-icon {
  width:40px; height:40px; display:grid; place-items:center;
  border-radius:12px; background:#1767d2; font-size:21px;
}
.brand h2 { margin:0; font-size:19px; }
.brand small { color:#91a3bd; }
.top-actions { display:flex; align-items:center; gap:12px; }
.container { max-width:1250px; margin:30px auto; padding:0 22px 50px; }
.page-heading {
  display:flex; justify-content:space-between; align-items:center;
  gap:16px; margin-bottom:24px;
}
.page-heading h1 { margin:0 0 7px; font-size:27px; }
.muted { color:#91a3bd; font-size:13px; }
.grid { display:grid; gap:18px; }
.stats { grid-template-columns:repeat(4,minmax(0,1fr)); }
.two-col { grid-template-columns:1.15fr .85fr; }
.panel, .stat {
  background:#142139; border:1px solid #293b58;
  border-radius:14px; padding:21px; min-width:0;
}
.stat-label { color:#91a3bd; font-size:13px; }
.stat-value { font-size:30px; font-weight:750; margin-top:10px; }
.panel h2 { margin:0 0 17px; font-size:17px; }
.panel-heading {
  display:flex; align-items:center; justify-content:space-between;
  gap:10px; margin-bottom:17px;
}
.panel-heading h2 { margin:0; }
.button {
  border:0; border-radius:8px; padding:11px 16px;
  background:#1767d2; color:white; font-weight:650;
}
.button:hover { filter:brightness(1.12); }
.button:disabled { opacity:.55; cursor:not-allowed; }
.button.secondary { background:#263954; color:#e8eef8; }
.button.danger { background:#8e3345; }
.button.small { padding:8px 11px; font-size:12px; }
.input {
  width:100%; padding:12px 13px; border-radius:8px;
  background:#0d1728; border:1px solid #344966;
  color:#e8eef8; outline:none; margin-top:7px;
}
.input:focus { border-color:#3185ef; }
.field { margin-bottom:15px; }
.field label { font-size:13px; color:#b9c8dc; }
.upload-area {
  border:1px dashed #486284; border-radius:12px;
  padding:24px; text-align:center; background:#101c30;
}
.upload-area input { max-width:100%; margin-top:14px; }
.notice, .error {
  padding:12px 15px; border-radius:9px; margin-bottom:18px;
  font-size:14px;
}
.notice { background:#123c32; color:#9af0c8; border:1px solid #23654f; }
.error { background:#421f2b; color:#ffb6c1; border:1px solid #743747; }
.table-wrap { overflow-x:auto; }
table { width:100%; border-collapse:collapse; min-width:600px; }
th, td {
  padding:13px 11px; text-align:left;
  border-bottom:1px solid #293b58; font-size:13px;
}
th { color:#91a3bd; font-weight:600; }
tr:last-child td { border-bottom:0; }
.score { font-weight:750; color:#73c7ff; }
.pill {
  display:inline-block; padding:5px 9px; border-radius:30px;
  background:#263954; font-size:11px; text-transform:capitalize;
}
.severity { display:inline-block; padding:5px 9px; border-radius:20px; font-size:11px; font-weight:700; }
.severity.critical { background:#642637; color:#ff9dac; }
.severity.high { background:#62351f; color:#ffc18d; }
.severity.medium { background:#5a4b20; color:#ffe18b; }
.severity.low { background:#194b42; color:#8ce4c5; }
.severity.info { background:#263d62; color:#a8caff; }
.finding-card {
  border:1px solid #30445f; border-radius:10px;
  padding:15px; margin-top:12px; background:#101b2e;
}
.finding-title { font-weight:700; margin-bottom:9px; }
.finding-detail { color:#aebed2; font-size:13px; line-height:1.6; margin-top:9px; }
.empty { padding:22px; color:#91a3bd; text-align:center; }
.progress {
  height:9px; border-radius:10px; background:#263954;
  overflow:hidden; margin-top:12px;
}
.progress > div { height:100%; background:#2c9be8; }
.score-circle {
  width:115px; height:115px; border-radius:50%;
  border:9px solid #287fc8; display:grid; place-items:center;
  font-size:27px; font-weight:800; margin:10px auto 18px;
}
.login-page {
  min-height:100vh; display:grid; place-items:center; padding:20px;
  background:radial-gradient(circle at top,#1c3c67,#0b1220 60%);
}
.login-card {
  width:min(430px,100%); background:#142139;
  border:1px solid #30445f; border-radius:17px; padding:32px;
}
.login-card h1 { margin:0 0 8px; }
.login-card p { color:#91a3bd; font-size:13px; line-height:1.6; }
.login-card .button { width:100%; margin-top:8px; }
.link-button {
  color:#75baff; background:none; border:0; padding:8px;
}
.actions { display:flex; gap:8px; flex-wrap:wrap; }
.section-gap { margin-top:19px; }
.footer { text-align:center; color:#71839d; font-size:12px; padding:25px; }
pre {
  white-space:pre-wrap; overflow-wrap:anywhere;
  background:#0b1424; border:1px solid #293b58;
  border-radius:9px; padding:15px; color:#b9d8f5;
  font-size:12px; line-height:1.6;
}
@media(max-width:850px) {
  .stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .two-col { grid-template-columns:1fr; }
}
@media(max-width:520px) {
  .topbar { padding:0 15px; }
  .brand h2 { font-size:15px; }
  .brand small { display:none; }
  .container { padding:0 13px 35px; margin-top:20px; }
  .stats { grid-template-columns:1fr 1fr; gap:10px; }
  .stat { padding:15px; }
  .stat-value { font-size:24px; }
  .page-heading { align-items:flex-start; flex-direction:column; }
}
`;

async function apiRequest(path, options = {}, token = "") {
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  let data;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const message =
      typeof data === "object"
        ? data.detail || data.message || "Request failed"
        : data || "Request failed";

    throw new Error(message);
  }

  return data;
}

function getFindings(audit) {
  if (!audit || !Array.isArray(audit.findings)) return [];
  return audit.findings;
}

function getSeverity(finding) {
  return String(finding?.severity || "info").toLowerCase();
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || ""
  );

  const [username, setUsername] = useState(
    () => localStorage.getItem("username") || DEMO_USERNAME
  );

  const [authMode, setAuthMode] = useState("login");
  const [loginUsername, setLoginUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [audits, setAudits] = useState([]);
  const [selectedAudit, setSelectedAudit] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");

  const [deviceName, setDeviceName] = useState("");
  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [integrity, setIntegrity] = useState(null);
  const [integrityLoading, setIntegrityLoading] = useState(false);

  const loadAudits = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    try {
      const data = await apiRequest("/api/audits", {}, token);
      setAudits(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      loadAudits();
    }
  }, [token, loadAudits]);

  const totalAudits = audits.length;

  const averageScore = useMemo(() => {
    if (!audits.length) return 0;

    const total = audits.reduce(
      (sum, audit) => sum + Number(audit.compliance_score || 0),
      0
    );

    return Math.round(total / audits.length);
  }, [audits]);

  const vendors = useMemo(() => {
    return new Set(
      audits.map((audit) =>
        String(audit.vendor || "unknown").toLowerCase()
      )
    ).size;
  }, [audits]);

  const latestScore = audits.length
    ? Number(audits[0].compliance_score || 0)
    : 0;

  async function handleAuthentication(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!loginUsername.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }

    if (authMode === "register") {
      if (password.length < 10) {
        setError("Password must contain at least 10 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setBusy(true);

    try {
      const endpoint =
        authMode === "login"
          ? "/api/auth/login"
          : "/api/auth/register";

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          username: loginUsername.trim(),
          password,
        }),
      });

      if (authMode === "register") {
        setAuthMode("login");
        setPassword("");
        setConfirmPassword("");
        setLoginUsername("");
        setNotice("Registration successful. Please sign in.");
        return;
      }

      const receivedToken = data.access_token || data.token;

      if (!receivedToken) {
        throw new Error("Login succeeded but no access token was returned.");
      }

      localStorage.setItem("token", receivedToken);
      localStorage.setItem("username", loginUsername.trim());

      setToken(receivedToken);
      setUsername(loginUsername.trim());
      setPassword("");
      setNotice("Signed in successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");

    setToken("");
    setLoginUsername("");
    setPassword("");
    setConfirmPassword("");
    setAudits([]);
    setSelectedAudit(null);
    setIntegrity(null);
    setActivePage("Dashboard");
    setError("");
    setNotice("");
  }

  async function uploadConfiguration(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!file) {
      setError("Please select a configuration file first.");
      return;
    }

    const allowedExtensions = [".cfg", ".conf", ".txt"];
    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Only .cfg, .conf and .txt files are supported.");
      return;
    }

    if (file.size > 2000000) {
      setError("File size must not exceed 2 MB.");
      return;
    }

    const form = new FormData();
    form.append("device_name", deviceName.trim() || "Uploaded device");
    form.append("file", file);

    setBusy(true);

    try {
      const data = await apiRequest(
        "/api/audits/upload",
        {
          method: "POST",
          body: form,
        },
        token
      );

      setNotice(
        `Configuration analyzed successfully. Compliance score: ${
          data.compliance_score ?? "N/A"
        }%`
      );

      setFile(null);
      setDeviceName("");

      event.target.reset();

      await loadAudits();

      if (data.id) {
        await openAudit(data.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openAudit(id) {
    setError("");
    setBusy(true);

    try {
      const data = await apiRequest(
        `/api/audits/${id}`,
        {},
        token
      );

      setSelectedAudit(data);
      setActivePage("Audit Details");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function downloadReport(id) {
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/api/audits/${id}/report?format=html`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to download report.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `netaudit-report-${id}.html`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  async function verifyIntegrity() {
    setError("");
    setIntegrityLoading(true);

    try {
      const data = await apiRequest(
        "/api/audit-integrity/verify",
        {},
        token
      );

      setIntegrity(data);
      setNotice("Audit integrity verification completed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setIntegrityLoading(false);
    }
  }

  function navigate(page) {
    setActivePage(page);
    setError("");
    setNotice("");
  }

  if (!token) {
    return (
      <>
        <style>{styles}</style>

        <div className="login-page">
          <div className="login-card">
            <div className="brand">
              <div className="brand-icon">◈</div>
              <div>
                <h2>NetAudit AI</h2>
                <small className="muted">
                  Network Security Compliance Center
                </small>
              </div>
            </div>

            <div style={{ marginTop: 30 }}>
              <h1>
                {authMode === "login" ? "Welcome back" : "Create account"}
              </h1>

              <p>
                {authMode === "login"
                  ? "Sign in to manage network security audits and compliance."
                  : "Register a new NetAudit AI account."}
              </p>
            </div>

            {error && <div className="error">{error}</div>}
            {notice && <div className="notice">{notice}</div>}

            <form onSubmit={handleAuthentication}>
              <div className="field">
                <label>Username</label>
                <input
                  className="input"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="field">
                <label>Password</label>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete={
                    authMode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                />
              </div>

              {authMode === "register" && (
                <div className="field">
                  <label>Confirm password</label>
                  <input
                    className="input"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    required
                  />
                </div>
              )}

              <button className="button" type="submit" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Sign In"
                  : "Create Account"}
              </button>
            </form>

            <div style={{ textAlign: "center", marginTop: 17 }}>
              <button
                className="link-button"
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setError("");
                  setNotice("");
                  setPassword("");
                  setConfirmPassword("");
                }}
              >
                {authMode === "login"
                  ? "Create an account"
                  : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  const selectedFindings = getFindings(selectedAudit);

  const severityCounts = selectedFindings.reduce((counts, finding) => {
    const severity = getSeverity(finding);
    counts[severity] = (counts[severity] || 0) + 1;
    return counts;
  }, {});

  return (
    <>
      <style>{styles}</style>

      <div className="app">
        <header className="topbar">
          <div className="brand">
            <div className="brand-icon">◈</div>
            <div>
              <h2>NetAudit AI</h2>
              <small>Network Security Compliance Center</small>
            </div>
          </div>

          <div className="top-actions">
            <span className="muted">{username}</span>
            <button
              className="button secondary small"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="container">
          <div className="page-heading">
            <div>
              <h1>{activePage}</h1>
              <div className="muted">
                Network configuration security and compliance monitoring
              </div>
            </div>

            <button
              className="button secondary"
              onClick={loadAudits}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {error && (
            <div className="error">
              {error}
              <button
                className="link-button"
                onClick={() => setError("")}
                style={{ float: "right" }}
              >
                Dismiss
              </button>
            </div>
          )}

          {notice && (
            <div className="notice">
              {notice}
              <button
                className="link-button"
                onClick={() => setNotice("")}
                style={{ float: "right" }}
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="actions" style={{ marginBottom: 20 }}>
            {["Dashboard", "Recent Audits", "Security Analysis", "Integrity Check"].map(
              (page) => (
                <button
                  key={page}
                  className={`button small ${
                    activePage === page ? "" : "secondary"
                  }`}
                  onClick={() => navigate(page)}
                >
                  {page}
                </button>
              )
            )}
          </div>

          {activePage === "Dashboard" && (
            <>
              <div className="grid stats">
                <div className="stat">
                  <div className="stat-label">Total Audits</div>
                  <div className="stat-value">{totalAudits}</div>
                  <div className="muted">Completed configuration audits</div>
                </div>

                <div className="stat">
                  <div className="stat-label">Latest Security Score</div>
                  <div className="stat-value">{latestScore}%</div>
                  <div className="muted">Most recent audit</div>
                </div>

                <div className="stat">
                  <div className="stat-label">Vendors Detected</div>
                  <div className="stat-value">{vendors}</div>
                  <div className="muted">Unique network vendors</div>
                </div>

                <div className="stat">
                  <div className="stat-label">Average Compliance</div>
                  <div className="stat-value">{averageScore}%</div>
                  <div className="muted">Across your audits</div>
                </div>
              </div>

              <div className="grid two-col section-gap">
                <section className="panel">
                  <h2>Upload Configuration</h2>

                  <form onSubmit={uploadConfiguration}>
                    <div className="field">
                      <label>Device name</label>
                      <input
                        className="input"
                        value={deviceName}
                        onChange={(e) => setDeviceName(e.target.value)}
                        placeholder="Example: Core Router"
                      />
                    </div>

                    <div className="upload-area">
                      <div style={{ fontSize: 30 }}>⇧</div>
                      <strong>Select configuration file</strong>
                      <div className="muted" style={{ marginTop: 7 }}>
                        Supported formats: .cfg, .conf, .txt · Maximum 2 MB
                      </div>

                      <input
                        type="file"
                        accept=".cfg,.conf,.txt"
                        onChange={(e) =>
                          setFile(e.target.files?.[0] || null)
                        }
                      />

                      {file && (
                        <div className="muted" style={{ marginTop: 10 }}>
                          Selected: {file.name}
                        </div>
                      )}
                    </div>

                    <button
                      className="button"
                      type="submit"
                      disabled={busy}
                      style={{ marginTop: 16, width: "100%" }}
                    >
                      {busy ? "Analyzing..." : "Analyze Configuration"}
                    </button>
                  </form>
                </section>

                <section className="panel">
                  <h2>Compliance Overview</h2>

                  <div className="score-circle">
                    {averageScore}%
                  </div>

                  <div className="muted" style={{ textAlign: "center" }}>
                    Average compliance score
                  </div>

                  <div className="progress">
                    <div style={{ width: `${averageScore}%` }} />
                  </div>

                  <div className="muted" style={{ marginTop: 17 }}>
                    Scores are calculated from the security checks performed
                    on uploaded network configurations.
                  </div>
                </section>
              </div>

              <section className="panel section-gap">
                <div className="panel-heading">
                  <h2>Recent Audits</h2>
                  <button
                    className="button secondary small"
                    onClick={() => navigate("Recent Audits")}
                  >
                    View all
                  </button>
                </div>

                <AuditTable
                  audits={audits.slice(0, 5)}
                  onOpen={openAudit}
                  onDownload={downloadReport}
                  loading={loading}
                />
              </section>
            </>
          )}

          {activePage === "Recent Audits" && (
            <section className="panel">
              <div className="panel-heading">
                <h2>Audit History</h2>
                <span className="pill">{audits.length} records</span>
              </div>

              <AuditTable
                audits={audits}
                onOpen={openAudit}
                onDownload={downloadReport}
                loading={loading}
              />
            </section>
          )}

          {activePage === "Security Analysis" && (
            <section className="panel">
              <h2>Security Analysis</h2>

              {audits.length === 0 ? (
                <div className="empty">
                  Upload a configuration file to view security analysis.
                </div>
              ) : (
                <>
                  <div className="grid stats">
                    <div className="stat">
                      <div className="stat-label">Audits analyzed</div>
                      <div className="stat-value">{audits.length}</div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Average score</div>
                      <div className="stat-value">{averageScore}%</div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Vendors</div>
                      <div className="stat-value">{vendors}</div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Latest score</div>
                      <div className="stat-value">{latestScore}%</div>
                    </div>
                  </div>

                  <div className="section-gap">
                    <h2>Audit Security Scores</h2>

                    {audits.map((audit) => (
                      <div
                        key={audit.id}
                        style={{ marginBottom: 18 }}
                      >
                        <div className="panel-heading">
                          <span>
                            {audit.device_name || "Unknown device"} ·{" "}
                            {audit.vendor || "Unknown vendor"}
                          </span>
                          <strong className="score">
                            {audit.compliance_score ?? 0}%
                          </strong>
                        </div>

                        <div className="progress">
                          <div
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  Number(audit.compliance_score || 0)
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {activePage === "Integrity Check" && (
            <section className="panel">
              <h2>Audit Integrity Verification</h2>

              <p className="muted">
                Verify the SHA-256 hash chain used to detect unauthorized
                modifications to audit events.
              </p>

              <button
                className="button"
                onClick={verifyIntegrity}
                disabled={integrityLoading}
              >
                {integrityLoading
                  ? "Verifying..."
                  : "Verify Audit Integrity"}
              </button>

              {integrity && (
                <div className="section-gap">
                  <div
                    className={
                      integrity.valid === false ||
                      integrity.verified === false
                        ? "error"
                        : "notice"
                    }
                  >
                    <strong>
                      {integrity.valid === false ||
                      integrity.verified === false
                        ? "Audit chain verification failed"
                        : "Audit chain verification completed"}
                    </strong>
                  </div>

                  <div className="grid stats">
                    <div className="stat">
                      <div className="stat-label">Events verified</div>
                      <div className="stat-value">
                        {integrity.events_verified ??
                          integrity.verified_count ??
                          integrity.count ??
                          0}
                      </div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Integrity status</div>
                      <div className="stat-value" style={{ fontSize: 20 }}>
                        {integrity.valid === false ||
                        integrity.verified === false
                          ? "Failed"
                          : "Checked"}
                      </div>
                    </div>
                  </div>

                  <pre>{JSON.stringify(integrity, null, 2)}</pre>
                </div>
              )}
            </section>
          )}

          {activePage === "Audit Details" && (
            <section className="panel">
              {!selectedAudit ? (
                <div className="empty">
                  Select an audit from Recent Audits to view its details.
                </div>
              ) : (
                <>
                  <div className="panel-heading">
                    <div>
                      <h2>
                        {selectedAudit.device_name || "Audit Details"}
                      </h2>
                      <div className="muted">
                        Vendor: {selectedAudit.vendor || "Unknown"} · Audit ID:{" "}
                        {selectedAudit.id}
                      </div>
                    </div>

                    <div className="actions">
                      <button
                        className="button secondary small"
                        onClick={() => navigate("Recent Audits")}
                      >
                        Back
                      </button>

                      <button
                        className="button small"
                        onClick={() => downloadReport(selectedAudit.id)}
                      >
                        Download Report
                      </button>
                    </div>
                  </div>

                  <div className="grid stats">
                    <div className="stat">
                      <div className="stat-label">Compliance score</div>
                      <div className="stat-value">
                        {selectedAudit.compliance_score ?? 0}%
                      </div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Total findings</div>
                      <div className="stat-value">
                        {selectedFindings.length}
                      </div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Vendor</div>
                      <div className="stat-value" style={{ fontSize: 22 }}>
                        {selectedAudit.vendor || "Unknown"}
                      </div>
                    </div>

                    <div className="stat">
                      <div className="stat-label">Audit ID</div>
                      <div className="stat-value">
                        {selectedAudit.id}
                      </div>
                    </div>
                  </div>

                  <div className="section-gap">
                    <h2>Security Findings</h2>

                    {selectedFindings.length === 0 ? (
                      <div className="empty">
                        No security findings were returned.
                      </div>
                    ) : (
                      selectedFindings.map((finding, index) => (
                        <div
                          className="finding-card"
                          key={finding.rule_id || finding.id || index}
                        >
                          <div className="panel-heading">
                            <div className="finding-title">
                              {finding.title ||
                                finding.rule_id ||
                                finding.name ||
                                `Finding ${index + 1}`}
                            </div>

                            <span
                              className={`severity ${getSeverity(finding)}`}
                            >
                              {finding.severity || "Unspecified"}
                            </span>
                          </div>

                          <div className="finding-detail">
                            {finding.description ||
                              finding.details ||
                              finding.message ||
                              ""}
                          </div>

                          {finding.recommendation && (
                            <div className="finding-detail">
                              <strong>Recommendation:</strong>{" "}
                              {finding.recommendation}
                            </div>
                          )}

                          {finding.command && (
                            <pre>{finding.command}</pre>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="section-gap">
                    <h2>Severity Summary</h2>

                    <div className="actions">
                      {["critical", "high", "medium", "low", "info"].map(
                        (severity) => (
                          <span
                            className={`severity ${severity}`}
                            key={severity}
                          >
                            {severity}: {severityCounts[severity] || 0}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {selectedAudit.remediation && (
                    <div className="section-gap">
                      <h2>Remediation Guidance</h2>

                      <pre>
                        {typeof selectedAudit.remediation === "string"
                          ? selectedAudit.remediation
                          : JSON.stringify(
                              selectedAudit.remediation,
                              null,
                              2
                            )}
                      </pre>
                    </div>
                  )}

                  {selectedAudit.security_summary && (
                    <div className="section-gap">
                      <h2>Security Summary</h2>

                      <pre>
                        {typeof selectedAudit.security_summary === "string"
                          ? selectedAudit.security_summary
                          : JSON.stringify(
                              selectedAudit.security_summary,
                              null,
                              2
                            )}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </main>

        <footer className="footer">
          NetAudit AI Security Compliance Auditor
        </footer>
      </div>
    </>
  );
}

function AuditTable({ audits, onOpen, onDownload, loading }) {
  if (loading && audits.length === 0) {
    return <div className="empty">Loading audits...</div>;
  }

  if (!audits.length) {
    return (
      <div className="empty">
        No audits found. Upload a network configuration to begin.
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Device</th>
            <th>Vendor</th>
            <th>Compliance Score</th>
            <th>Findings</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {audits.map((audit) => (
            <tr key={audit.id}>
              <td>{audit.device_name || "Unknown device"}</td>

              <td>
                <span className="pill">
                  {audit.vendor || "Unknown"}
                </span>
              </td>

              <td className="score">
                {audit.compliance_score ?? 0}%
              </td>

              <td>{audit.finding_count ?? 0}</td>

              <td>
                <div className="actions">
                  <button
                    className="button small"
                    onClick={() => onOpen(audit.id)}
                  >
                    View
                  </button>

                  <button
                    className="button secondary small"
                    onClick={() => onDownload(audit.id)}
                  >
                    Report
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
