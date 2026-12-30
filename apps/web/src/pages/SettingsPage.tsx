import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getAccessToken, setAccessToken } from "../api";
import { chipClass } from "../format";
import { Menu } from "../components/Menu";

export function SettingsPage({ connected }: { connected: boolean }) {
  const [token, setToken] = useState(getAccessToken() ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [areas, setAreas] = useState<Array<{ id: string; name: string; color: string | null; archivedAt: string | null }>>(
    [],
  );
  const [areaName, setAreaName] = useState("");
  const [areaColor, setAreaColor] = useState("#6b8cae");
  const [editingArea, setEditingArea] = useState<(typeof areas)[number] | null>(null);

  const loadAreas = async () => {
    const data = await api<{ areas: typeof areas }>("/api/areas");
    setAreas(data.areas);
  };

  useEffect(() => {
    void loadAreas();
  }, []);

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
    <>
      <div className="crumb">Settings</div>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="lede">Server connection, notifications, and data export.</p>
        </div>
        <div className="page-head-actions">
          <Link className="btn btn-ghost btn-sm" to="/today">
            ← Today
          </Link>
        </div>
      </div>
      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Server</h2>
          </div>
          <div className="list">
            <div className="list-row">
              <div className="row-body">
                <div className="row-title">{window.location.host}</div>
                <div className="row-sub mono">{connected ? "Reachable on this network" : "Cannot reach the server"}</div>
              </div>
              <span className="status-chip">{connected ? "Connected" : "Offline"}</span>
            </div>
            <div className="list-row">
              <div className="row-body">
                <div className="row-title">Focus notifications</div>
                <div className="row-sub">Alert when a session ends</div>
              </div>
              <button className="btn btn-outline btn-sm" type="button" onClick={() => void requestNotifications()}>
                Enable
              </button>
            </div>
            <div className="list-row">
              <div className="row-body">
                <div className="row-title">Access token</div>
                <div className="row-sub">Needed when MEHUB_ACCESS_TOKEN is set</div>
              </div>
            </div>
            <div className="field">
              <input className="input" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Optional access token" />
            </div>
            <button
              className="btn btn-outline btn-sm"
              type="button"
              onClick={() => {
                setAccessToken(token.trim() || null);
                setMsg("Token saved in this browser.");
              }}
            >
              Save token
            </button>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Export</h2>
          </div>
          <p className="secondary" style={{ fontSize: "var(--fs-md)", marginBottom: "var(--space-4)" }}>
            Download a JSON file of all your data.
          </p>
          <button className="btn btn-primary" type="button" onClick={() => void exportData()}>
            Export data
          </button>
          {msg && <p className="muted">{msg}</p>}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <h2 className="panel-title">Areas</h2>
        </div>
        <div className="compose-row" style={{ marginBottom: 10 }}>
          <input className="input" placeholder="New area" value={areaName} onChange={(e) => setAreaName(e.target.value)} />
          <input
            className="input"
            type="color"
            value={areaColor}
            onChange={(e) => setAreaColor(e.target.value)}
            style={{ width: 48 }}
          />
          <button
            className="btn btn-outline"
            type="button"
            onClick={() => {
              if (!areaName.trim()) return;
              void api("/api/areas", { method: "POST", body: JSON.stringify({ name: areaName, color: areaColor }) }).then(
                () => {
                  setAreaName("");
                  return loadAreas();
                },
              );
            }}
          >
            Add area
          </button>
        </div>
        {areas.map((area) => (
          <div className="list-row" key={area.id}>
            <span className={chipClass(area.name)}>
              <span className="swatch" style={area.color ? { background: area.color } : undefined} />
              {area.name}
              {area.archivedAt ? " · archived" : ""}
            </span>
            <Menu label={`Area ${area.name}`}>
              <button type="button" onClick={() => setEditingArea(area)}>
                Edit
              </button>
              {area.archivedAt ? (
                <button
                  type="button"
                  onClick={() => void api(`/api/areas/${area.id}/restore`, { method: "POST" }).then(loadAreas)}
                >
                  Restore
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void api(`/api/areas/${area.id}/archive`, { method: "POST" }).then(loadAreas)}
                >
                  Archive
                </button>
              )}
            </Menu>
          </div>
        ))}
      </section>
      {editingArea && (
        <AreaEditor
          area={editingArea}
          onClose={() => setEditingArea(null)}
          onSaved={() => {
            setEditingArea(null);
            void loadAreas();
          }}
        />
      )}
    </>
  );
}

function AreaEditor(props: {
  area: { id: string; name: string; color: string | null };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(props.area.name);
  const [color, setColor] = useState(props.area.color ?? "#6b8cae");
  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="panel-title">Edit area</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div className="field">
          <label>Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label>Color</label>
          <input className="input" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              void api(`/api/areas/${props.area.id}`, {
                method: "PATCH",
                body: JSON.stringify({ name, color }),
              }).then(props.onSaved)
            }
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
