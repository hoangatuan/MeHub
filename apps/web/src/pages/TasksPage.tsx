import { useEffect, useState } from "react";
import { api } from "../api";
import { icons } from "../icons";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: string | null;
};

const tabs = ["inbox", "open", "scheduled", "completed", "archived"] as const;

export function TasksPage({
  reloadKey,
  onChanged,
}: {
  reloadKey: number;
  onChanged: () => void;
}) {
  const [filter, setFilter] = useState<(typeof tabs)[number]>("inbox");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");

  const load = async () => {
    const data = await api<{ tasks: Task[] }>(`/api/tasks?filter=${filter}`);
    setTasks(data.tasks);
  };

  useEffect(() => {
    void load();
  }, [filter, reloadKey]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-sub">Capture, organize, and clear the inbox.</p>
        </div>
      </div>

      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          void api("/api/tasks", { method: "POST", body: JSON.stringify({ title }) }).then(() => {
            setTitle("");
            onChanged();
            return load();
          });
        }}
      >
        <input
          className="input"
          placeholder="New task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn-primary" type="submit">
          Add
        </button>
      </form>

      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} type="button" className={filter === t ? "active" : ""} onClick={() => setFilter(t)}>
            {t[0]!.toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tasks.length === 0 ? (
        <p className="empty">Nothing here yet.</p>
      ) : (
        tasks.map((task) => (
          <div key={task.id} className="task-row">
            {task.status === "open" && (
              <button
                type="button"
                className="check"
                aria-label="Complete"
                onClick={() =>
                  void api(`/api/tasks/${task.id}/complete`, { method: "POST" }).then(() => {
                    onChanged();
                    return load();
                  })
                }
              >
                {icons.check}
              </button>
            )}
            <div className="task-main">
              <div className="task-title">{task.title}</div>
              <div className="task-meta">
                {task.dueDate ? `Due ${task.dueDate}` : "No deadline"}
                {task.priority !== "none" ? ` · ${task.priority}` : ""}
                {!task.projectId && task.status === "open" ? " · Inbox" : ""}
              </div>
            </div>
            {task.status === "open" && (
              <>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => {
                    const due = window.prompt("Due date YYYY-MM-DD", task.dueDate ?? "");
                    if (due === null) return;
                    void api(`/api/tasks/${task.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ dueDate: due || null }),
                    }).then(load);
                  }}
                >
                  Deadline
                </button>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() =>
                    void api("/api/today/plan", {
                      method: "POST",
                      body: JSON.stringify({ taskId: task.id }),
                    })
                  }
                >
                  Plan today
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Focus"
                  onClick={() =>
                    void api("/api/focus/start", {
                      method: "POST",
                      body: JSON.stringify({ targetDurationSeconds: 25 * 60, taskId: task.id }),
                    })
                  }
                >
                  {icons.play}
                </button>
              </>
            )}
            {task.status === "completed" && (
              <button
                type="button"
                className="btn-text"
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
          </div>
        ))
      )}
    </div>
  );
}
