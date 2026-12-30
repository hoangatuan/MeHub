import { useEffect, useState } from "react";
import { api, todayLocal } from "../api";
import { dueLabel } from "../format";
import { icons } from "../icons";
import { Menu } from "../components/Menu";
import { TaskEditor } from "../components/TaskEditor";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: string | null;
  description: string | null;
  display?: { projectTitle: string | null; areaColor: string | null };
};

const tabs = [
  ["inbox", "Inbox"],
  ["open", "Open"],
  ["scheduled", "Scheduled"],
  ["completed", "Completed"],
  ["archived", "Archived"],
] as const;

export function TasksPage({
  reloadKey,
  onChanged,
}: {
  reloadKey: number;
  onChanged: () => void;
}) {
  const [filter, setFilter] = useState<(typeof tabs)[number][0]>("open");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);
  const [plannedIds, setPlannedIds] = useState<Set<string>>(new Set());

  const load = async () => {
    const data = await api<{ tasks: Task[]; openCount: number }>(`/api/tasks?filter=${filter}`);
    setTasks(data.tasks);
    const today = await api<{ plan: Array<{ task: { id: string }; badges: { planned: boolean } }> }>(
      `/api/today?date=${todayLocal()}`,
    );
    setPlannedIds(new Set(today.plan.filter((p) => p.badges.planned).map((p) => p.task.id)));
    const all = await Promise.all(
      tabs.map(async ([key]) => {
        const res = await api<{ tasks: Task[] }>(`/api/tasks?filter=${key}`);
        return [key, res.tasks.length] as const;
      }),
    );
    setCounts(Object.fromEntries(all));
  };

  useEffect(() => {
    void load();
  }, [filter, reloadKey]);

  const today = todayLocal();
  const visible = tasks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <div className="crumb">Tasks / All lists</div>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="lede">Capture, organize and act on everything that needs doing.</p>
        </div>
        <div className="page-head-actions">
          <button className="btn btn-primary" type="button" onClick={() => setCreating(true)}>
            {icons.plus} New task
          </button>
        </div>
      </div>

      {creating && (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            void api("/api/tasks", { method: "POST", body: JSON.stringify({ title }) }).then(() => {
              setTitle("");
              setCreating(false);
              onChanged();
              return load();
            });
          }}
        >
          <div className="compose-row">
            <input className="input" placeholder="Task title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
            <button className="btn btn-primary" type="submit">
              Save
            </button>
          </div>
        </form>
      )}

      <div className="filters">
        <div className="search">
          {icons.search}
          <input type="search" placeholder="Search tasks" aria-label="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button className="select" type="button">
          All {icons.chevDown}
        </button>
      </div>

      <div className="filters" style={{ marginTop: -4 }}>
        <div className="tabs" role="tablist">
          {tabs.map(([key, label]) => (
            <button key={key} className={`tab ${filter === key ? "active" : ""}`} type="button" onClick={() => setFilter(key)}>
              {label}
              {(key === "inbox" || key === "open") && counts[key] != null ? ` · ${counts[key]}` : ""}
            </button>
          ))}
        </div>
      </div>

      <section className="panel">
        <div className="list">
          {visible.length === 0 && <p className="empty">{filter === "inbox" ? "Inbox is empty. Capture a task." : "Nothing here yet."}</p>}
          {visible.map((task) => {
            const overdue = task.status === "open" && task.dueDate != null && task.dueDate < today;
            return (
              <div className="list-row" key={task.id}>
                {task.status !== "archived" && (
                  <button
                    className={`check ${task.status === "completed" ? "done" : ""}`}
                    type="button"
                    aria-label={task.status === "completed" ? "Reopen" : "Complete"}
                    onClick={() =>
                      void api(`/api/tasks/${task.id}/${task.status === "completed" ? "reopen" : "complete"}`, {
                        method: "POST",
                      }).then(() => {
                        onChanged();
                        return load();
                      })
                    }
                  >
                    {task.status === "completed" ? icons.check : null}
                  </button>
                )}
                <div className="row-body">
                  <div className={`row-title ${task.status === "completed" ? "done" : ""}`}>{task.title}</div>
                  <div className="row-sub">
                    <span className="meta-line">
                      <span
                        className="dot-swatch"
                        style={{ background: task.display?.areaColor ?? "var(--text-muted)" }}
                      />
                      {task.display?.projectTitle ?? "Inbox"}
                      {plannedIds.has(task.id) ? (
                        <>
                          <span className="sep">·</span>
                          Planned
                        </>
                      ) : task.dueDate ? (
                        <>
                          <span className="sep">·</span>
                          {dueLabel(task.dueDate, today)}
                        </>
                      ) : null}
                    </span>
                    {task.priority === "high" && <span className="badge badge-high">High</span>}
                    {overdue && <span className="badge badge-overdue">Overdue</span>}
                  </div>
                </div>
                <div className="row-actions">
                  {task.status === "open" &&
                    (task.dueDate === today || (task.dueDate != null && task.dueDate < today) || plannedIds.has(task.id)) && (
                    <button
                      className="btn-icon-sm"
                      type="button"
                      aria-label="Start focus"
                      onClick={() =>
                        void api("/api/focus/start", {
                          method: "POST",
                          body: JSON.stringify({ targetDurationSeconds: 25 * 60, taskId: task.id }),
                        })
                      }
                    >
                      {icons.play}
                    </button>
                  )}
                  <Menu label="More">
                    <button type="button" onClick={() => setEditing(task)}>
                      Edit
                    </button>
                    {task.status === "open" && (
                      <button
                        type="button"
                        onClick={() =>
                          void api("/api/today/plan", { method: "POST", body: JSON.stringify({ taskId: task.id }) })
                        }
                      >
                        Plan today
                      </button>
                    )}
                    {task.status === "completed" && (
                      <button
                        type="button"
                        onClick={() =>
                          void api(`/api/tasks/${task.id}/reopen`, { method: "POST" }).then(() => {
                            onChanged();
                            return load();
                          })
                        }
                      >
                        Reopen
                      </button>
                    )}
                    {task.status === "archived" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void api(`/api/tasks/${task.id}/restore`, { method: "POST" }).then(() => {
                            onChanged();
                            return load();
                          })
                        }
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void api(`/api/tasks/${task.id}/archive`, { method: "POST" }).then(() => {
                            onChanged();
                            return load();
                          })
                        }
                      >
                        Archive
                      </button>
                    )}
                  </Menu>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {editing && (
        <TaskEditor
          task={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
            void load();
          }}
        />
      )}
    </>
  );
}
