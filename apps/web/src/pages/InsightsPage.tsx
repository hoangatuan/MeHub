import { useEffect, useState } from "react";
import { api, formatDuration } from "../api";

type Insights = {
  range: string;
  focus: {
    totalSeconds: number;
    sessionCount: number;
    averageSeconds: number | null;
    longestSeconds: number | null;
    byDay: Array<{ date: string; seconds: number }>;
    byArea: Array<{ id: string; name: string; seconds: number }>;
    byProject: Array<{ id: string; name: string; seconds: number }>;
  };
  tasks: { completed: number; planCompletionRate: number | null };
  habits: {
    consistency: number | null;
    perHabit: Array<{ habit: { title: string }; rate: number | null; streak: number }>;
  };
};

export function InsightsPage({ reloadKey }: { reloadKey: number }) {
  const [range, setRange] = useState<"today" | "7d" | "30d">("7d");
  const [data, setData] = useState<Insights | null>(null);
  const [group, setGroup] = useState<"area" | "project">("area");

  useEffect(() => {
    void api<Insights>(`/api/insights?range=${range}`).then(setData);
  }, [range, reloadKey]);

  if (!data) return <div className="page"><p className="muted">Loading…</p></div>;

  const maxDay = Math.max(1, ...data.focus.byDay.map((d) => d.seconds));
  const breakdown = group === "area" ? data.focus.byArea : data.focus.byProject;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Insights</h1>
          <p className="page-sub">Trends for focus, tasks, and habits.</p>
        </div>
        <div className="segmented">
          {(["today", "7d", "30d"] as const).map((r) => (
            <button key={r} type="button" className={range === r ? "active" : ""} onClick={() => setRange(r)}>
              {r === "today" ? "Today" : r === "7d" ? "7 days" : "30 days"}
            </button>
          ))}
        </div>
      </div>

      <div className="summary-row">
        <div className="summary-card">
          <div className="summary-label">Focus</div>
          <div className="summary-value">{formatDuration(data.focus.totalSeconds)}</div>
          <div className="muted">{data.focus.sessionCount} sessions</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Average</div>
          <div className="summary-value">{formatDuration(data.focus.averageSeconds)}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Longest</div>
          <div className="summary-value">{formatDuration(data.focus.longestSeconds)}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Tasks done</div>
          <div className="summary-value">{data.tasks.completed}</div>
          <div className="muted">
            Plan{" "}
            {data.tasks.planCompletionRate == null
              ? "—"
              : `${Math.round(data.tasks.planCompletionRate * 100)}%`}
          </div>
        </div>
      </div>

      <section className="panel">
        <h2>Focus by day</h2>
        <div className="bar-chart">
          {data.focus.byDay.map((d) => (
            <div key={d.date} className="bar-col">
              <div className="bar" style={{ height: `${(d.seconds / maxDay) * 100}%` }} />
              <span className="bar-label">{d.date.slice(5)}</span>
            </div>
          ))}
          {data.focus.byDay.length === 0 && <p className="empty">No focus in this range.</p>}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Time by {group === "area" ? "area" : "project"}</h2>
          <div className="segmented">
            <button type="button" className={group === "area" ? "active" : ""} onClick={() => setGroup("area")}>
              Area
            </button>
            <button
              type="button"
              className={group === "project" ? "active" : ""}
              onClick={() => setGroup("project")}
            >
              Project
            </button>
          </div>
        </div>
        {breakdown.map((row) => (
          <div key={row.id} className="breakdown-row">
            <span>{row.name}</span>
            <span>{formatDuration(row.seconds)}</span>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Habits</h2>
        <p className="muted">
          Consistency{" "}
          {data.habits.consistency == null ? "—" : `${Math.round(data.habits.consistency * 100)}%`}
        </p>
        {data.habits.perHabit.map((h) => (
          <div key={h.habit.title} className="breakdown-row">
            <span>{h.habit.title}</span>
            <span>
              {h.rate == null ? "—" : `${Math.round(h.rate * 100)}%`} · streak {h.streak}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
