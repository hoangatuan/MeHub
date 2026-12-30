import { useState } from "react";
import { api, getAccessToken, setAccessToken } from "../api";

export function SettingsPage({ connected }: { connected: boolean }) {
  const [token, setToken] = useState(getAccessToken() ?? "");
  const [msg, setMsg] = useState<string | null>(null);

  const exportData = async () => {
    const bundle = await api<unknown>("/api/export");
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mehub-export.json";
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Export downloaded.");
  };

  const requestNotifications = async () => {
    if (!("Notification" in window)) {
      setMsg("Notifications are not supported in this browser.");
      return;
    }
    const permission = await Notification.requestPermission();
    setMsg(`Notification permission: ${permission}`);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-sub">Connection, notifications, and export.</p>
        </div>
      </div>

      <section className="panel">
        <h2>Connection</h2>
        <p>{connected ? "Connected to this MeHub server." : "Cannot reach the server."}</p>
        <label className="field">
          Access token (optional)
          <input
            className="input"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="If MEHUB_ACCESS_TOKEN is set on the server"
          />
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setAccessToken(token.trim() || null);
            setMsg("Token saved in this browser.");
          }}
        >
          Save token
        </button>
      </section>

      <section className="panel">
        <h2>Notifications</h2>
        <p className="muted">Used for focus completion cues when the tab can show them.</p>
        <button type="button" className="btn-secondary" onClick={() => void requestNotifications()}>
          Request permission
        </button>
      </section>

      <section className="panel">
        <h2>Export</h2>
        <p className="muted">Versioned JSON of all entities. Backup the SQLite file separately.</p>
        <button type="button" className="btn-primary" onClick={() => void exportData()}>
          Export data
        </button>
      </section>

      {msg && <p className="muted">{msg}</p>}
    </div>
  );
}
