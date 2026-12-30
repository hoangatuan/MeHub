import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDuration, formatTimer, todayLocal } from "../api";

export function FocusPage({ reloadKey }: { reloadKey: number }) {
  const [active, setActive] = useState<{
    session: { id: string; targetDurationSeconds: number; taskId: string | null };
    remainingSeconds: number;
  } | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [preset, setPreset] = useState(25);
  const [custom, setCustom] = useState("");
  const [history, setHistory] = useState<
    Array<{
      id: string;
      status: string;
      actualDurationSeconds: number | null;
      targetDurationSeconds: number;
      taskId: string | null;
    }>
  >([]);
  const [tasks, setTasks] = useState<Record<string, string>>({});

  const load = async () => {
    const [a, today, taskList] = await Promise.all([
      api<{ active: typeof active }>("/api/focus/active"),
      api<{ focusHistory: typeof history; summary: { focusSeconds: number } }>(`/api/today?date=${todayLocal()}`),
      api<{ tasks: Array<{ id: string; title: string }> }>("/api/tasks?filter=open"),
    ]);
    setActive(a.active);
    setRemaining(a.active?.remainingSeconds ?? 0);
    setHistory(today.focusHistory.filter((s) => s.status !== "active"));
    setTasks(Object.fromEntries(taskList.tasks.map((t) => [t.id, t.title])));
  };

  useEffect(() => {
    void load();
  }, [reloadKey]);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [active?.session.id]);

  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "granted" || !active) return;
    const ms = remaining * 1000;
    if (ms <= 0) return;
    const t = window.setTimeout(() => {
      new Notification("Focus session complete", { body: "Time to take a break." });
      void load();
    }, ms);
    return () => clearTimeout(t);
  }, [active?.session.id]);

  const total = history.reduce((s, h) => s + (h.actualDurationSeconds ?? 0), 0);

  return (
    <>
      <div className="crumb">Focus / Session</div>
      <div className="page-head">
        <div>
          <h1>Focus</h1>
          <p className="lede">One session at a time. History stays with the day.</p>
        </div>
        <div className="page-head-actions">
          <Link className="btn btn-ghost btn-sm" to="/today">
            ← Today
          </Link>
        </div>
      </div>

      <div className="focus-layout">
        <section className="focus-card timer-hero">
          <div className="focus-label">{active ? "In progress" : "Focus session"}</div>
          <div className="focus-time">{active ? formatTimer(remaining) : formatTimer(preset * 60)}</div>
          <div className="focus-task">
            {active?.session.taskId ? tasks[active.session.taskId] ?? "Linked task" : "Unassigned"}
          </div>
          <div className="timer-controls">
            {active ? (
              <>
                <button className="btn-focus" type="button" onClick={() => void api("/api/focus/end", { method: "POST" }).then(load)}>
                  End early
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => void api("/api/focus/discard", { method: "POST" }).then(load)}>
                  Discard
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn-focus"
                  type="button"
                  onClick={() =>
                    void api("/api/focus/start", {
                      method: "POST",
                      body: JSON.stringify({
                        targetDurationSeconds: (Number(custom) > 0 ? Number(custom) : preset) * 60,
                      }),
                    }).then(load)
                  }
                >
                  Start focus
                </button>
                <button
                  className="focus-select"
                  type="button"
                  onClick={() => setPreset((p) => (p === 25 ? 30 : p === 30 ? 45 : 25))}
                >
                  {preset} min
                </button>
                <input
                  className="focus-select"
                  inputMode="numeric"
                  placeholder="Custom"
                  aria-label="Custom minutes"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onBlur={() => {
                    const n = Number(custom);
                    if (n > 0) setPreset(n);
                  }}
                  style={{ width: 72 }}
                />
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Today’s sessions</h2>
            <span className="panel-meta">{formatDuration(total)}</span>
          </div>
          <div className="list">
            {history.length === 0 && <p className="empty">No sessions yet today.</p>}
            {history.map((s) => (
              <div className="list-row" key={s.id}>
                <div className="row-body">
                  <div className="row-title">{s.taskId ? tasks[s.taskId] ?? "Session" : "Unassigned"}</div>
                  <div className="row-sub">
                    {s.status} · {formatDuration(s.actualDurationSeconds)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
