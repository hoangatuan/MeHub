import { useEffect, useState } from "react";
import { api, formatDuration, formatTimer, todayLocal } from "../api";

export function FocusPage({ reloadKey }: { reloadKey: number }) {
  const [active, setActive] = useState<{
    session: { id: string; targetDurationSeconds: number; taskId: string | null };
    remainingSeconds: number;
  } | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [history, setHistory] = useState<
    Array<{ id: string; status: string; actualDurationSeconds: number | null; targetDurationSeconds: number }>
  >([]);

  const load = async () => {
    const [a, today] = await Promise.all([
      api<{ active: typeof active }>("/api/focus/active"),
      api<{ focusHistory: typeof history }>(`/api/today?date=${todayLocal()}`),
    ]);
    setActive(a.active);
    setRemaining(a.active?.remainingSeconds ?? 0);
    setHistory(today.focusHistory.filter((s) => s.status !== "active"));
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
  }, [active?.session.id, active?.session.targetDurationSeconds]);

  return (
    <div className="page focus-page">
      <div className="page-header">
        <div>
          <h1>Focus</h1>
          <p className="page-sub">One session at a time. Timer state lives on the server.</p>
        </div>
      </div>

      <section className="panel focus-card large">
        {active ? (
          <>
            <div className="timer mono">{formatTimer(remaining)}</div>
            <div className="focus-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => void api("/api/focus/end", { method: "POST" }).then(load)}
              >
                End early
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void api("/api/focus/discard", { method: "POST" }).then(load)}
              >
                Discard
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">Start a session. Completing a task will not end it.</p>
            <div className="preset-row">
              {[25, 30, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    void api("/api/focus/start", {
                      method: "POST",
                      body: JSON.stringify({ targetDurationSeconds: m * 60 }),
                    }).then(load)
                  }
                >
                  {m} min
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <h2>Today’s sessions</h2>
        {history.length === 0 && <p className="empty">No sessions yet today.</p>}
        {history.map((s) => (
          <div key={s.id} className="breakdown-row">
            <span>{s.status}</span>
            <span>
              {formatDuration(s.actualDurationSeconds)} / {formatDuration(s.targetDurationSeconds)}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
