import { useEffect, useState } from "react";
import { api, formatDuration } from "../api";
import { areaBarClass, chipClass, weekdayShort } from "../format";
import { icons } from "../icons";

type Insights = {
  range: string;
  focus: {
    totalSeconds: number;
    sessionCount: number;
    averageSeconds: number | null;
    longestSeconds: number | null;
    longest: { seconds: number; localDate: string; taskTitle: string | null } | null;
    byDay: Array<{ date: string; seconds: number }>;
    byArea: Array<{ id: string; name: string; color: string | null; seconds: number }>;
    byProject: Array<{ id: string; name: string; seconds: number }>;
  };
  tasks: {
    completed: number;
    planCompletionRate: number | null;
    planTrend: Array<{ date: string; rate: number | null }>;
  };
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

  if (!data) return <p className="muted">Loading…</p>;

  const maxDay = Math.max(1, ...data.focus.byDay.map((d) => d.seconds));
  const breakdown = group === "area" ? data.focus.byArea : data.focus.byProject;
  const totalBreak = Math.max(1, breakdown.reduce((sum, b) => sum + b.seconds, 0));
  const planLabel =
    data.tasks.planCompletionRate == null ? "Plan rate —" : `Plan rate ${Math.round(data.tasks.planCompletionRate * 100)}%`;

  return (
    <>
      <div className="crumb">Insights / {range === "today" ? "Today" : range === "7d" ? "Last 7 days" : "Last 30 days"}</div>
      <div className="page-head">
        <div>
          <h1>Insights</h1>
          <p className="lede">See how your daily effort compounds.</p>
        </div>
        <div className="page-head-actions">
          <div className="segmented">
            {(["today", "7d", "30d"] as const).map((r) => (
              <button key={r} type="button" className={range === r ? "active" : ""} onClick={() => setRange(r)}>
                {r === "today" ? "Today" : r === "7d" ? "7 days" : "30 days"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="insights-main">
        <div className="metric-grid cols-4">
          <div className="metric">
            <div className="metric-icon">{icons.clock}</div>
            <div className="label">Total focus</div>
            <div className="value">{formatDuration(data.focus.totalSeconds)}</div>
            <div className="hint">{data.focus.sessionCount} recorded sessions</div>
          </div>
          <div className="metric">
            <div className="metric-icon">{icons.target}</div>
            <div className="label">Average focus</div>
            <div className="value">{formatDuration(data.focus.averageSeconds)}</div>
            <div className="hint">Per recorded session</div>
          </div>
          <div className="metric">
            <div className="metric-icon">{icons.clock}</div>
            <div className="label">Longest session</div>
            <div className="value">{formatDuration(data.focus.longestSeconds)}</div>
            <div className="hint">
              {data.focus.longest
                ? `${weekdayShort(data.focus.longest.localDate)} · ${data.focus.longest.taskTitle ?? "Unassigned"}`
                : "No sessions yet"}
            </div>
          </div>
          <div className="metric">
            <div className="metric-icon">{icons.check}</div>
            <div className="label">Tasks completed</div>
            <div className="value">{data.tasks.completed}</div>
            <div className="hint">{planLabel}</div>
            <div className="spark" aria-hidden="true">
              {data.tasks.planTrend.map((p, i) => (
                <span
                  key={p.date}
                  className={i === data.tasks.planTrend.length - 1 ? "on" : ""}
                  style={{ height: `${Math.max(8, (p.rate ?? 0) * 100)}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Focus time by day</h2>
            <span className="panel-meta">Minutes</span>
          </div>
          <div className="bars">
            {data.focus.byDay.map((d, i) => {
              const peak = i === data.focus.byDay.length - 1 && d.seconds > 0;
              const label = range === "30d" ? d.date.slice(8) : weekdayShort(d.date);
              return (
                <div className="bar-col" key={d.date}>
                  <div className="val">{d.seconds ? `${Math.round(d.seconds / 60)}m` : ""}</div>
                  <div className={`bar ${peak ? "peak" : ""}`} style={{ height: `${Math.max(4, (d.seconds / maxDay) * 100)}%` }} />
                  <div className="day">{label}</div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="insights-bottom">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Time by {group}</h2>
              <div className="segmented">
                <button type="button" className={group === "area" ? "active" : ""} onClick={() => setGroup("area")}>
                  Area
                </button>
                <button type="button" className={group === "project" ? "active" : ""} onClick={() => setGroup("project")}>
                  Project
                </button>
              </div>
            </div>
            {breakdown.map((row) => (
              <div className="area-row" key={row.id}>
                <div className="progress-meta">
                  <span className={chipClass(row.name)}>
                    {"color" in row && typeof row.color === "string" ? (
                      <span className="swatch" style={{ background: row.color }} />
                    ) : null}
                    {row.name}
                  </span>
                  <span className="pct">{formatDuration(row.seconds)}</span>
                </div>
                <div className={areaBarClass(row.name)}>
                  <span style={{ width: `${(row.seconds / totalBreak) * 100}%` }} />
                </div>
              </div>
            ))}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Habit consistency</h2>
              <span className="panel-meta">
                {data.habits.consistency == null ? "—" : `${Math.round(data.habits.consistency * 100)}%`}
              </span>
            </div>
            {data.habits.perHabit.map((h) => (
              <div className="consistency-row" key={h.habit.title}>
                <div className="top">
                  <span>{h.habit.title}</span>
                  <span>
                    {h.rate == null ? "—" : `${Math.round(h.rate * 100)}%`} · {h.streak}-day streak
                  </span>
                </div>
                <div className="progress">
                  <span style={{ width: `${(h.rate ?? 0) * 100}%` }} />
                </div>
              </div>
            ))}
            <p className="muted" style={{ fontSize: "var(--fs-sm)", margin: "8px 0 0" }}>
              Individual habits: last 30 completed days.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
