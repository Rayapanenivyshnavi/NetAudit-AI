
import React, { useEffect, useState, useCallback } from "react";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const severityColors = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e"
};

const vendorColors = {
  cisco: "#38bdf8",
  juniper: "#a78bfa",
  fortinet: "#22c55e",
  unknown: "#94a3b8"
};

function displayDeviceName(name = "") {
  return name.replace(/^uniper\b/i, "Juniper");
}

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [file, setFile] = useState(null);
  const [deviceName, setDeviceName] = useState("Lab router");
  const [audits, setAudits] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [integrity, setIntegrity] = useState(null);
  const [integrityLoading, setIntegrityLoading] = useState(false);

  async function api(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(token ? { Authorization: "Bearer " + token } : {})
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Request failed");
    }

    return data;
  }

  async function refresh() {
    try {
      const data = await api("/api/audits");
      setAudits(data);
      setError("");
      return data;
    } catch (err) {
      setError(err.message);
      return [];
    }
  }

  const verifyIntegrity = useCallback(async () => {
    if (!token) return;

    setIntegrityLoading(true);

    try {
      const result = await api("/api/audit-integrity/verify");
      setIntegrity(result);
    } catch (err) {
      setIntegrity({
        valid: false,
        checked: 0,
        failed_event_id: null,
        error: err.message
      });
    } finally {
      setIntegrityLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refresh();
      verifyIntegrity();
    }
  }, [token, verifyIntegrity]);

  async function login(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API + "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed");
      }

      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function upload(event) {
    event.preventDefault();

    if (!file) {
      setError("Please select a configuration file.");
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("device_name", deviceName);

    setLoading(true);
    setError("");

    try {
      const result = await api("/api/audits/upload", {
        method: "POST",
        body: form
      });

      setSelected(result);
      setFile(null);
      event.target.reset();

      await refresh();
      await verifyIntegrity();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openAudit(id) {
    setLoading(true);
    setError("");

    try {
      setSelected(await api("/api/audits/" + id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function downloadReport() {
    if (!selected) return;

    try {
      const response = await fetch(
        API + "/api/audits/" + selected.id + "/report?format=html",
        {
          headers: {
            Authorization: "Bearer " + token
          }
        }
      );

      if (!response.ok) {
        throw new Error("Could not download report");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "NetAudit_Report_" + selected.id + ".html";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message);
    }
  }

  function signOut() {
    localStorage.removeItem("token");
    setToken("");
    setSelected(null);
    setAudits([]);
    setIntegrity(null);
    setPassword("");
    setUsername("");
    setError("");
  }

  if (!token) {
    return (
      <main className="login">
        <section>
          <h1>◈ NetAudit AI</h1>
          <p>Intelligent Network Security Compliance Auditor</p>

          <form onSubmit={login}>
            <label>
              Username
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <button disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {error && <p className="error">{error}</p>}
        </section>
      </main>
    );
  }

  const latestScore = audits[0]?.compliance_score ?? 0;

  const selectedScore = Math.max(
    0,
    Math.min(100, Number(selected?.compliance_score ?? 0))
  );

  const findings = selected?.findings || [];
  const remediation = selected?.remediation || [];
  const summary = selected?.security_summary || {};

  const counts = {
    critical: findings.filter(
      x => x.severity?.toLowerCase() === "critical"
    ).length,
    high: findings.filter(
      x => x.severity?.toLowerCase() === "high"
    ).length,
    medium: findings.filter(
      x => x.severity?.toLowerCase() === "medium"
    ).length,
    low: findings.filter(
      x => x.severity?.toLowerCase() === "low"
    ).length
  };

  const vendorCounts = audits.reduce((result, audit) => {
    const vendor = (audit.vendor || "unknown").toLowerCase();
    result[vendor] = (result[vendor] || 0) + 1;
    return result;
  }, {});

  const securityPosture =
    summary.security_posture ||
    (selectedScore >= 85
      ? "Good"
      : selectedScore >= 70
        ? "Moderate"
        : selectedScore >= 50
          ? "Poor"
          : "Critical");

  const scoreColor =
    selectedScore >= 85
      ? "#22c55e"
      : selectedScore >= 70
        ? "#eab308"
        : selectedScore >= 50
          ? "#f97316"
          : "#ef4444";

  return (
    <main className="dashboard">

      <header>
        <div>
          <h1>◈ NetAudit AI</h1>
          <p>Network Security Compliance Center</p>
        </div>
        <button onClick={signOut}>Sign out</button>
      </header>

      {error && <p className="error">{error}</p>}

      {loading && (
        <p className="loading-message">
          Please wait, processing your request...
        </p>
      )}

      <section>
        <h2>Security overview</h2>

        <div className="cards">
          <article>
            <span>Total audits</span>
            <strong>{audits.length}</strong>
            <small>Completed configuration audits</small>
          </article>

          <article>
            <span>Latest security score</span>
            <strong>
              {audits.length ? latestScore + "%" : "—"}
            </strong>
            <small>Most recent audit</small>
          </article>

          <article>
            <span>Vendors detected</span>
            <strong>{Object.keys(vendorCounts).length}</strong>
            <small>Unique network vendors</small>
          </article>
        </div>
      </section>

      <section>
        <h2>Audit integrity verification</h2>

        <p>
          Verify the SHA-256 hash chain used to detect
          unauthorized modifications to audit events.
        </p>

        <div className="integrity-panel">
          {integrityLoading ? (
            <p>Verifying audit integrity...</p>
          ) : integrity === null ? (
            <p>Integrity verification has not been completed.</p>
          ) : integrity.error ? (
            <>
              <h3 style={{ color: "#f97316" }}>
                Verification unavailable
              </h3>
              <p>{integrity.error}</p>
            </>
          ) : integrity.valid ? (
            <>
              <h3 style={{ color: "#22c55e" }}>
                ✓ Audit chain verified
              </h3>
              <p>
                All checked audit events passed hash-chain
                verification.
              </p>
              <strong>
                Events verified: {integrity.checked}
              </strong>
            </>
          ) : (
            <>
              <h3 style={{ color: "#ef4444" }}>
                ✕ Integrity verification failed
              </h3>
              <p>
                The audit chain could not be verified.
                Investigate the audit records.
              </p>
              <strong>
                Failed event ID:{" "}
                {integrity.failed_event_id ?? "Unavailable"}
              </strong>
            </>
          )}
        </div>

        <button
          onClick={verifyIntegrity}
          disabled={integrityLoading}
        >
          {integrityLoading
            ? "Verifying..."
            : "Verify audit integrity"}
        </button>
      </section>

      <section>
        <h2>Vendor distribution</h2>

        <p>Distribution of audited network devices by vendor.</p>

        {Object.entries(vendorCounts).map(([vendor, count]) => {
          const percentage = audits.length
            ? (count / audits.length) * 100
            : 0;

          return (
            <div className="vendor-item" key={vendor}>
              <div className="vendor-label">
                <strong>{vendor.toUpperCase()}</strong>
                <span>
                  {count} audit(s) · {percentage.toFixed(1)}%
                </span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: percentage + "%",
                    background: vendorColors[vendor] || "#64748b"
                  }}
                />
              </div>
            </div>
          );
        })}

        {audits.length === 0 && (
          <p>No vendor data available yet.</p>
        )}
      </section>

      <section>
        <h2>Upload configuration</h2>

        <form onSubmit={upload}>
          <label>
            Device name
            <input
              value={deviceName}
              onChange={e => setDeviceName(e.target.value)}
              required
            />
          </label>

          <label>
            Configuration file
            <input
              type="file"
              accept=".cfg,.conf,.txt"
              onChange={e => setFile(e.target.files?.[0] || null)}
              required
            />
          </label>

          {file && (
            <small className="selected-file">
              Selected file: {file.name}
            </small>
          )}

          <button disabled={!file || loading}>
            {loading ? "Analyzing..." : "Analyze configuration"}
          </button>
        </form>
      </section>

      <section>
        <h2>Recent audits</h2>

        <p className="section-description">
          Select an audit to view its security assessment and findings.
        </p>

        {audits.length === 0 && (
          <p>No audits available yet.</p>
        )}

        <div className="audit-list">
          {audits.map(audit => (
            <button
              className={`row ${
                selected?.id === audit.id ? "row-active" : ""
              }`}
              key={audit.id}
              onClick={() => openAudit(audit.id)}
            >
              <span className="audit-row-content">
                <span className="audit-device">
                  {displayDeviceName(audit.device_name)}
                </span>

                <span className="audit-meta">
                  <span className="audit-vendor">
                    {audit.vendor || "unknown"}
                  </span>
                  <span className="audit-score">
                    {audit.compliance_score}%
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <>
          <section>
            <h2>Security assessment</h2>

            <div className="score-layout">
              <div
                className="score-circle"
                style={{
                  background: `conic-gradient(${scoreColor} ${
                    selectedScore * 3.6
                  }deg, #293852 0deg)`
                }}
              >
                <div className="score-inner">
                  <strong>{selectedScore}%</strong>
                  <span>Security score</span>
                </div>
              </div>

              <div className="score-information">
                <h3>{displayDeviceName(selected.device_name)}</h3>
                <p><b>Vendor:</b> {selected.vendor}</p>

                <p>
                  <b>Security posture:</b>{" "}
                  <span style={{ color: scoreColor, fontWeight: 700 }}>
                    {securityPosture}
                  </span>
                </p>

                <p>Total findings: <b>{findings.length}</b></p>
              </div>
            </div>
          </section>

          <section>
            <h2>Severity breakdown</h2>

            <div className="cards">
              {Object.entries(counts).map(([severity, count]) => (
                <article key={severity}>
                  <span style={{ color: severityColors[severity] }}>
                    {severity.toUpperCase()}
                  </span>
                  <strong style={{ color: severityColors[severity] }}>
                    {count}
                  </strong>
                </article>
              ))}
            </div>

            <div className="severity-bars">
              {Object.entries(counts).map(([severity, count]) => {
                const percentage = findings.length
                  ? (count / findings.length) * 100
                  : 0;

                return (
                  <div className="severity-item" key={severity}>
                    <div className="severity-label">
                      <span>{severity.toUpperCase()}</span>
                      <span>{count}</span>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: percentage + "%",
                          background: severityColors[severity]
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h2>Audit report</h2>
            <p>
              Download the detailed security assessment
              and remediation report.
            </p>
            <button onClick={downloadReport}>
              Download HTML audit report
            </button>
          </section>

          <section>
            <h2>Security findings</h2>

            {findings.length === 0 && (
              <p>No security findings detected.</p>
            )}

            {findings.map((finding, index) => (
              <article key={finding.rule_id || index}>
                <div className="finding-heading">
                  <b>{finding.title}</b>

                  <span
                    className="severity-badge"
                    style={{
                      background:
                        severityColors[
                          finding.severity?.toLowerCase()
                        ] || "#64748b"
                    }}
                  >
                    {(finding.severity || "unknown").toUpperCase()}
                  </span>
                </div>

                <p>Rule ID: {finding.rule_id}</p>
                <p>{finding.description}</p>

                <p>
                  <b>Recommendation:</b> {finding.recommendation}
                </p>

                <div className="ai-explanation">
                  <b>AI security explanation</b>
                  <p>
                    {finding.ai_explanation ||
                      "Review this finding against the approved security baseline."}
                  </p>
                </div>
              </article>
            ))}
          </section>

          <section>
            <h2>Remediation recommendations</h2>

            <p>
              Vendor-specific corrective command templates
              generated for the detected security findings.
            </p>

            {remediation.length === 0 && (
              <p>No remediation recommendations available.</p>
            )}

            {remediation.map((item, index) => (
              <article key={item.rule_id || index}>
                <h3>{item.finding || item.rule_id}</h3>

                <p><b>Vendor:</b> {item.vendor}</p>
                <p><b>Severity:</b> {item.severity}</p>

                <p>
                  <b>Status:</b>{" "}
                  {item.status === "remediation_available"
                    ? "Remediation available"
                    : "Manual review required"}
                </p>

                {item.commands?.length > 0 ? (
                  <>
                    <p><b>Suggested commands:</b></p>
                    <pre className="commands">
                      {item.commands.join("\n")}
                    </pre>
                  </>
                ) : (
                  <p>
                    No generic commands generated.
                    Review the device configuration manually.
                  </p>
                )}

                <small>
                  Execution mode:{" "}
                  {item.execution_mode || "manual_approval_required"}
                </small>
              </article>
            ))}

            <p className="error">
              Warning: These commands are advisory templates only.
              Verify device model, OS version, syntax and access
              requirements. Review and approve changes before
              applying them. NetAudit AI does not execute commands.
            </p>
          </section>
        </>
      )}

      <footer className="dashboard-footer">
        NetAudit AI · Multi-Vendor Network Security Compliance Auditor
      </footer>
    </main>
  );
}
