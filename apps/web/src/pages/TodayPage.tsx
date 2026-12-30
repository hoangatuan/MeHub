import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDuration, formatTimer, shiftDate, todayLocal } from "../api";
import { icons } from "../icons";

type TodayData = {
  localDate: string;
  summary: {
    planCompleted: number;
    planTotal: number;
    focusSeconds: number;
    habitsCompleted: number;
    habitsTotal: number;
  };
  plan: Array<{
    task: { id: string; title: string; status: string; priority: string };
    badges: { due: boolean; planned: boolean };
    item: { completedOnDateAt: string | null };
  }>;
  overdue: Array<{ id: string; title: string; dueDate: string }>;
  habits: Array<{ habit: { id: string; title: string }; completed: boolean }>;
  activeFocus: { session: { id: string; targetDurationSeconds: number }; remainingSeconds: number } | null;
  day: { energyRating: number | null; wentWell: string | null } | null;
};

export function TodayPage({ reloadKey }: { reloadKey: number }) {
  const [date, setDate] = useState(todayLocal());
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  const load = async () => {
    try {
      const res = await api<TodayData>(`/api/today?date=${date}`);
      setData(res);
      setRemaining(res.activeFocus?.remainingSeconds ?? null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  };

  useEffect(() => {
    void load();
  }, [date, reloadKey]);

  useEffect(() => {
    if (remaining == null) return;
    const id = window.setInterval(() => setRemaining((r) => (r == null ? r : Math.max(0, r - 1))), 1000);
    return () => clearInterval(id);
  }, [data?.activeFocus?.session.id]);

  const toggleTask = async (taskId: string, completed: boolean) => {
    await api(`/api/tasks/${taskId}/${completed ? "reopen" : "complete"}`, { method: "POST" });
    await load();
  };

  const toggleHabit = async (habitId: string, completed: boolean) => {
    await api(`/api/habits/${habitId}/${completed ? "uncheck" : "check"}`, {
      method: "POST",
      body: JSON.stringify({ localDate: date }),
    });
    await load();
  };

  const startFocus = async (seconds: number, taskId?: string) => {
    await api("/api/focus/start", {
      method: "POST",
      body: JSON.stringify({ targetDurationSeconds: seconds, taskId: taskId ?? null }),
    });
    await load();
  };

  if (error) return <div className="page"><p className="error">{error}</p></div>;
  if (!data) return <div className="page"><p className="muted">Loading…</p></div>;

  const isToday = date === todayLocal();

  return (
    <div className="page today-page">
      <div className="page-header">
        <div>
          <h1>Today</h1>
          <p className="page-sub">Execute this day. Plan, focus, habits.</p>
        </div>
        <div className="date-nav">
          <button type="button" className="icon-btn" onClick={() => setDate(shiftDate(date, -1))} aria-label="Previous day">
            {icons.chevL}
          </button>
          <span className="date-label">{date}{isToday ? " · today" : ""}</span>
          <button type="button" className="icon-btn" onClick={() => setDate(shiftDate(date, 1))} aria-label="Next day">
            {icons.chevR}
          </button>
        </div>
      </div>

      <div className="summary-row">
        <div className="summary-card">
          <div className="summary-label">Plan</div>
          <div className="summary-value">
            {data.summary.planCompleted}/{data.summary.planTotal}
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Focus</div>
          <div className="summary-value">{formatDuration(data.summary.focusSeconds)}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Habits</div>
          <div className="summary-value">
            {data.summary.habitsCompleted}/{data.summary.habitsTotal}
          </div>
        </div>
      </div>

      <div className="today-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Today’s tasks</h2>
          </div>
          {data.overdue.length > 0 && (
            <div className="overdue-block">
              <div className="section-label">Overdue</div>
              {data.overdue.map((t) => (
                <div key={t.id} className="task-row">
                  <button type="button" className="check" onClick={() => void toggleTask(t.id, false)} aria-label="Complete">
                    {icons.check}
                  </button>
                  <div className="task-main">
                    <div className="task-title">{t.title}</div>
                    <div className="task-meta">Due {t.dueDate}</div>
                  </div>
                  <button type="button" className="btn-text" onClick={() => void api("/api/today/plan", { method: "POST", body: JSON.stringify({ taskId: t.id }) }).then(load)}>
                    Add to plan
                  </button>
                </div>
              ))}
            </div>
          )}
          {data.plan.length === 0 ? (
            <p className="empty">No tasks planned. Capture one or set a deadline for today.</p>
          ) : (
            data.plan.map((row) => {
              const done = row.task.status === "completed" || !!row.item.completedOnDateAt;
              return (
                <div key={row.task.id} className={`task-row ${done ? "done" : ""}`}>
                  <button
                    type="button"
                    className={`check ${done ? "checked" : ""}`}
                    onClick={() => void toggleTask(row.task.id, done)}
                    aria-label={done ? "Reopen" : "Complete"}
                  >
                    {icons.check}
                  </button>
                  <div className="task-main">
                    <div className="task-title">{row.task.title}</div>
                    <div className="task-meta">
                      {row.badges.due && <span className="chip">Due</span>}
                      {row.badges.planned && <span className="chip">Planned</span>}
                    </div>
                  </div>
                  {!done && (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Start focus"
                      onClick={() => void startFocus(25 * 60, row.task.id)}
                    >
                      {icons.play}
                    </button>
                  )}
                </div>
              );
            })
          )}

          <div className="panel-header" style={{ marginTop: 24 }}>
            <h2>Daily reflection</h2>
            <Link className="btn-text" to={`/review?date=${date}`}>
              Reflect
            </Link>
          </div>
          <p className="muted">
            {data.day?.wentWell || data.day?.energyRating
              ? `Energy ${data.day.energyRating ?? "—"} · ${data.day.wentWell ?? "No notes yet"}`
              : "Capture what went well and what to improve."}
          </p>
        </section>

        <aside className="today-side">
          <section className="panel focus-card">
            <div className="panel-header">
              <h2>Focus session</h2>
              <Link to="/focus" className="btn-text">
                Open
              </Link>
            </div>
            {data.activeFocus && remaining != null ? (
              <>
                <div className="timer mono">{formatTimer(remaining)}</div>
                <div className="focus-actions">
                  <button type="button" className="btn-secondary" onClick={() => void api("/api/focus/end", { method: "POST" }).then(load)}>
                    End early
                  </button>
                  <button type="button" className="btn-text" onClick={() => void api("/api/focus/discard", { method: "POST" }).then(load)}>
                    Discard
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="muted">Pick a length and start. Remaining time comes from the server.</p>
                <div className="preset-row">
                  {[25, 30, 45].map((m) => (
                    <button key={m} type="button" className="btn-secondary" onClick={() => void startFocus(m * 60)}>
                      {m}m
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Daily habits</h2>
            </div>
            {data.habits.map((h) => (
              <label key={h.habit.id} className="habit-row">
                <input
                  type="checkbox"
                  checked={h.completed}
                  onChange={() => void toggleHabit(h.habit.id, h.completed)}
                />
                <span>{h.habit.title}</span>
              </label>
            ))}
            {data.habits.length === 0 && <p className="empty">No habits yet.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
