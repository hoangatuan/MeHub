import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export function CaptureModal(props: { onClose: () => void; onCreated: () => void }) {
  const [mode, setMode] = useState<"task" | "habit" | "goal" | "focus">("task");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === "task") {
        await api("/api/tasks", { method: "POST", body: JSON.stringify({ title }) });
      } else if (mode === "habit") {
        await api("/api/habits", { method: "POST", body: JSON.stringify({ title }) });
      } else if (mode === "goal") {
        await api("/api/goals", { method: "POST", body: JSON.stringify({ title }) });
      } else {
        await api("/api/focus/start", {
          method: "POST",
          body: JSON.stringify({ targetDurationSeconds: 25 * 60 }),
        });
        props.onCreated();
        navigate("/focus");
        return;
      }
      props.onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={props.onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="panel-title">Quick capture</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div className="segmented" style={{ marginBottom: 12 }}>
          {(["task", "habit", "goal", "focus"] as const).map((m) => (
            <button key={m} type="button" className={mode === m ? "active" : ""} onClick={() => setMode(m)}>
              {m === "focus" ? "Start focus" : `New ${m}`}
            </button>
          ))}
        </div>
        {mode !== "focus" ? (
          <input
            autoFocus
            className="input"
            placeholder={mode === "task" ? "Task title" : mode === "habit" ? "Habit title" : "Goal title"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && title.trim()) void submit();
            }}
          />
        ) : (
          <p className="muted">Starts a 25-minute unassigned focus session.</p>
        )}
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || (mode !== "focus" && !title.trim())}
            onClick={() => void submit()}
          >
            {mode === "focus" ? "Start" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
