import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDuration, formatTimer, shiftDate, todayLocal } from "../api";
import { dueLabel, formatLongDate, formatShortDate, habitIconClass } from "../format";
import { icons } from "../icons";
import { Menu } from "../components/Menu";
import { TaskEditor } from "../components/TaskEditor";

type Display = {
  projectTitle: string | null;
  areaName: string | null;
  areaColor: string | null;
};
type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: string | null;
  description: string | null;
};
type TodayData = {
  localDate: string;
  summary: {
    planCompleted: number;
    planTotal: number;
    focusSeconds: number;
    focusSessions: number;
    habitsCompleted: number;
    habitsTotal: number;
  };
  plan: Array<{
    task: Task;
    display: Display;
    badges: { due: boolean; planned: boolean };
    item: { completedOnDateAt: string | null };
  }>;
  overdue: Array<Task & { display: Display }>;
  habits: Array<{
    habit: { id: string; title: string };
    completed: boolean;
    streak: number;
    areaName: string | null;
    areaColor: string | null;
  }>;
  activeFocus: {
    session: { id: string; targetDurationSeconds: number; taskId: string | null };
    remainingSeconds: number;
  } | null;
  day: { energyRating: number | null; wentWell: string | null } | null;
};

export function TodayPage({ reloadKey }: { reloadKey: number }) {
  const [date, setDate] = useState(todayLocal());
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [preset, setPreset] = useState(25);
  const [editing, setEditing] = useState<Task | null>(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [phone, setPhone] = useState(() => window.innerWidth <= 900);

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
    const onResize = () => setPhone(window.innerWidth <= 900);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (remaining == null) return;
    const id = window.setInterval(() => setRemaining((r) => (r == null ? r : Math.max(0, r - 1))), 1000);
    return () => clearInterval(id);
  }, [data?.activeFocus?.session.id]);

  const isToday = date === todayLocal();
  const planDone = (row: TodayData["plan"][number]) =>
    row.task.status === "completed" || !!row.item.completedOnDateAt;

  const visiblePlan = useMemo(() => {
    if (!data) return [];
    return data.plan.filter((row) => {
      const done = planDone(row);
      if (filter === "open") return !done;
      if (filter === "done") return done;
      return true;
    });
  }, [data, filter]);

  const toggleTask = async (taskId: string, completed: boolean) => {
    await api(`/api/tasks/${taskId}/${completed ? "reopen" : "complete"}`, { method: "POST" });
    await load();
  };

  const startFocus = async (taskId?: string) => {
    await api("/api/focus/start", {
      method: "POST",
      body: JSON.stringify({ targetDurationSeconds: preset * 60, taskId: taskId ?? null }),
    });
    await load();
  };

  const cyclePreset = () => setPreset((p) => (p === 25 ? 30 : p === 30 ? 45 : 25));

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const remainingPlan = Math.max(0, data.summary.planTotal - data.summary.planCompleted);
  const habitPct =
    data.summary.habitsTotal === 0
      ? null
      : Math.round((data.summary.habitsCompleted / data.summary.habitsTotal) * 100);
  const focusTask =
    data.plan.find((p) => p.task.id === data.activeFocus?.session.taskId)?.task.title ??
    data.plan.find((p) => !planDone(p))?.task.title ??
    "Unassigned";

  const habitIcon = (name: string | null) => {
    if (name === "Health") return icons.heart;
    if (name === "Indie") return icons.phone;
    return icons.book;
  };

  const taskRow = (
    task: Task,
    display: Display,
    opts: { done?: boolean; planned?: boolean; overdue?: boolean; compact?: boolean },
  ) => (
    <div className="list-row" key={task.id} style={opts.compact ? { padding: "8px 2px" } : undefined}>
      <button
        className={`check ${opts.done ? "done" : ""}`}
        type="button"
        aria-label={opts.done ? "Reopen" : "Complete"}
        onClick={() => void toggleTask(task.id, !!opts.done)}
      >
        {opts.done ? icons.check : null}
      </button>
      <div className="row-body">
        <div className={`row-title ${opts.done ? "done" : ""}`}>{task.title}</div>
        <div className="row-sub">
          <span className="meta-line">
            <span className="dot-swatch" style={{ background: display.areaColor ?? "var(--text-muted)" }} />
            {display.projectTitle ?? "Inbox"}
            <span className="sep">·</span>
            {opts.overdue
              ? formatShortDate(task.dueDate!)
              : opts.planned && !opts.done
                ? "Planned"
                : dueLabel(task.dueDate, date) || (opts.planned ? "Planned" : "Today")}
          </span>
          {task.priority === "high" && <span className="badge badge-high">High</span>}
          {opts.overdue && <span className="badge badge-overdue">Overdue</span>}
        </div>
      </div>
      {!opts.compact && (
        <div className="row-actions">
          {!opts.done && (
            <button className="btn-icon-sm" type="button" aria-label="Start focus" onClick={() => void startFocus(task.id)}>
              {icons.play}
            </button>
          )}
          <Menu label="More">
            <button type="button" onClick={() => setEditing(task)}>
              Edit
            </button>
            <button
              type="button"
              onClick={() =>
                void api("/api/today/plan", { method: "POST", body: JSON.stringify({ taskId: task.id }) }).then(load)
              }
            >
              Add to plan
            </button>
            <button
              type="button"
              onClick={() => void api(`/api/today/plan/${task.id}`, { method: "DELETE" }).then(load)}
            >
              Remove from plan
            </button>
            <button type="button" onClick={() => void api(`/api/tasks/${task.id}/archive`, { method: "POST" }).then(load)}>
              Archive
            </button>
          </Menu>
        </div>
      )}
    </div>
  );

  const focusCard = (
    <section className="focus-card" style={phone ? { minHeight: 148, padding: 16 } : undefined}>
      <div className="focus-label">Focus session</div>
      <div className="focus-task">{focusTask}</div>
      <div className="focus-time" style={phone ? { fontSize: "2rem", marginTop: 12 } : undefined}>
        {data.activeFocus && remaining != null ? formatTimer(remaining) : formatTimer(preset * 60)}
      </div>
      <div className="focus-actions" style={phone ? { paddingTop: 12 } : undefined}>
        {data.activeFocus ? (
          <>
            <button className="btn-focus" type="button" onClick={() => void api("/api/focus/end", { method: "POST" }).then(load)}>
              End early
            </button>
            <button
              className="focus-select"
              type="button"
              onClick={() => void api("/api/focus/discard", { method: "POST" }).then(load)}
            >
              Discard
            </button>
          </>
        ) : (
          <>
            <button className="btn-focus" type="button" onClick={() => void startFocus()}>
              Start focus
            </button>
            <button className="focus-select" type="button" onClick={cyclePreset}>
              {preset} min {phone ? null : icons.chevDown}
            </button>
          </>
        )}
      </div>
    </section>
  );

  const habitsCard = phone ? (
    <section className="panel" style={{ padding: 14 }}>
      <div className="panel-head" style={{ marginBottom: 6 }}>
        <h2 className="panel-title">Habits</h2>
        <span className="panel-meta">
          {data.summary.habitsCompleted}/{data.summary.habitsTotal}
        </span>
      </div>
      <div className="list">
        {data.habits.map((h) => (
          <div className="list-row" key={h.habit.id} style={{ padding: "8px 2px" }}>
            <button
              className={`check ${h.completed ? "done" : ""}`}
              type="button"
              aria-label={`Check ${h.habit.title}`}
              onClick={() =>
                void api(`/api/habits/${h.habit.id}/${h.completed ? "uncheck" : "check"}`, {
                  method: "POST",
                  body: JSON.stringify({ localDate: date }),
                }).then(load)
              }
            >
              {h.completed ? icons.check : null}
            </button>
            <div className="row-body">
              <div className={`row-title ${h.completed ? "done" : ""}`}>{h.habit.title}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  ) : (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Daily habits</h2>
        <Link className="link-quiet" to="/habits">
          All →
        </Link>
      </div>
      {data.habits.map((h) => (
        <div className="habit-row" key={h.habit.id}>
          <div className={habitIconClass(h.areaName)}>{habitIcon(h.areaName)}</div>
          <div className="row-body">
            <div className="row-title">{h.habit.title}</div>
            <div className="row-sub">{h.streak} day streak</div>
          </div>
          <button
            className={`check ${h.completed ? "done" : ""}`}
            type="button"
            aria-label={`Check ${h.habit.title}`}
            onClick={() =>
              void api(`/api/habits/${h.habit.id}/${h.completed ? "uncheck" : "check"}`, {
                method: "POST",
                body: JSON.stringify({ localDate: date }),
              }).then(load)
            }
          >
            {h.completed ? icons.check : null}
          </button>
        </div>
      ))}
      <Link className="link-add" to="/habits">
        {icons.plus} Add a habit
      </Link>
    </section>
  );

  return (
    <>
      {!phone && <div className="crumb">Today / {formatLongDate(date)}</div>}
      <div className="page-head" style={phone ? { marginBottom: 10 } : undefined}>
        <div>
          <h1>Today</h1>
          <p className="lede">
            {phone
              ? `${data.summary.planCompleted}/${data.summary.planTotal} · ${formatDuration(data.summary.focusSeconds)} · ${data.summary.habitsCompleted}/${data.summary.habitsTotal}`
              : "Clear the plan. Keep the streak."}
          </p>
        </div>
        <div className="page-head-actions">
          <div className="date-nav" aria-label="Change date">
            <button className="btn btn-icon-sm" type="button" aria-label="Previous day" onClick={() => setDate(shiftDate(date, -1))}>
              {icons.chevL}
            </button>
            <span className="date-label">{phone ? formatShortDate(date) : formatLongDate(date)}</span>
            <button className="btn btn-icon-sm" type="button" aria-label="Next day" onClick={() => setDate(shiftDate(date, 1))}>
              {icons.chevR}
            </button>
          </div>
        </div>
      </div>

      {!phone && (
        <div className="summary-cards">
          <div className="summary-card">
            <div className="label">Task progress</div>
            <div className="value">
              {data.summary.planCompleted} / {data.summary.planTotal}
            </div>
            <div className="progress thin">
              <span
                style={{
                  width: `${data.summary.planTotal ? (data.summary.planCompleted / data.summary.planTotal) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="hint">{remainingPlan} remaining</div>
          </div>
          <div className="summary-card">
            <div className="label">Focus time</div>
            <div className="value">{formatDuration(data.summary.focusSeconds)}</div>
            <div className="hint">{data.summary.focusSessions} sessions</div>
          </div>
          <div className="summary-card">
            <div className="label">Habits</div>
            <div className="value">
              {data.summary.habitsCompleted} / {data.summary.habitsTotal}
            </div>
            <div className="progress thin">
              <span style={{ width: `${habitPct ?? 0}%` }} />
            </div>
            <div className="hint">{habitPct == null ? "No habits yet" : `${habitPct}% complete`}</div>
          </div>
        </div>
      )}

      {phone ? (
        <div className="stack" style={{ gap: 10 }}>
          {focusCard}
          <section className="panel" style={{ padding: 14 }}>
            <div className="panel-head" style={{ marginBottom: 8 }}>
              <h2 className="panel-title">
                Tasks <span className="count-pill">{data.plan.length}</span>
              </h2>
            </div>
            <div className="list">
              {data.plan.map((row) =>
                taskRow(row.task, row.display, { done: planDone(row), planned: row.badges.planned, compact: true }),
              )}
            </div>
            {data.overdue.length > 0 && (
              <>
                <div className="section-label">
                  <span>Overdue</span>
                </div>
                <div className="list">
                  {data.overdue.map((t) => taskRow(t, t.display, { overdue: true, compact: true }))}
                </div>
              </>
            )}
            <button
              className="link-add"
              type="button"
              style={{ marginBottom: 28 }}
              onClick={() => document.getElementById("today-habits")?.scrollIntoView({ behavior: "smooth" })}
            >
              Show more
            </button>
          </section>
          <div id="today-habits">{habitsCard}</div>
          <section className="panel reflect-card" style={{ padding: 14 }}>
            <div>
              <h2 className="panel-title">Daily reflection</h2>
              <p>Close the day.</p>
            </div>
            <Link className="btn btn-outline btn-sm" to={`/review?date=${date}`}>
              Reflect
            </Link>
          </section>
        </div>
      ) : (
        <div className="today-grid">
          <div className="stack">
            <section className="panel">
              <div className="panel-head">
                <h2 className="panel-title">
                  Today’s tasks <span className="count-pill">{data.plan.length}</span>
                </h2>
                <div className="segmented" role="tablist">
                  {(["all", "open", "done"] as const).map((f) => (
                    <button key={f} type="button" className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
                      {f[0]!.toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="list">
                {visiblePlan.map((row) =>
                  taskRow(row.task, row.display, { done: planDone(row), planned: row.badges.planned }),
                )}
              </div>
              {isToday && data.overdue.length > 0 && (
                <>
                  <div className="section-label">
                    <span>Overdue</span>
                  </div>
                  <div className="list">{data.overdue.map((t) => taskRow(t, t.display, { overdue: true }))}</div>
                </>
              )}
              {adding ? (
                <form
                  className="compose"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newTitle.trim()) return;
                    void api("/api/tasks", {
                      method: "POST",
                      body: JSON.stringify({ title: newTitle.trim(), dueDate: date }),
                    }).then(() => {
                      setNewTitle("");
                      setAdding(false);
                      return load();
                    });
                  }}
                >
                  <div className="compose-row">
                    <input
                      className="input"
                      placeholder="Task title"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      autoFocus
                    />
                    <button className="btn btn-primary" type="submit">
                      Save
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => setAdding(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button className="link-add" type="button" onClick={() => setAdding(true)}>
                  {icons.plus} Add a task
                </button>
              )}
            </section>
            <section className="panel reflect-card">
              <div>
                <h2 className="panel-title">Daily reflection</h2>
                <p>
                  {data.day?.wentWell || data.day?.energyRating
                    ? `Energy ${data.day.energyRating ?? "—"} · ${data.day.wentWell ?? "Saved"}`
                    : "Take a moment to review your day."}
                </p>
              </div>
              <Link className="btn btn-outline btn-sm" to={`/review?date=${date}`}>
                {icons.pencil} Reflect
              </Link>
            </section>
          </div>
          <aside className="stack">
            {focusCard}
            {habitsCard}
          </aside>
        </div>
      )}

      {editing && (
        <TaskEditor
          task={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </>
  );
}
