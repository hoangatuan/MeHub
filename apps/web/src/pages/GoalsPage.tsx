import { useEffect, useState } from "react";
import { api } from "../api";
import { chipClass, formatShortDate } from "../format";
import { icons } from "../icons";
import { Menu } from "../components/Menu";

type GoalView = {
  goal: {
    id: string;
    title: string;
    status: string;
    targetDate: string | null;
    areaId: string | null;
    description: string | null;
  };
  projects: Array<{
    project: { id: string; title: string; status: string; dueDate: string | null };
    progress: { completed: number; total: number; ratio: number | null };
  }>;
};

export function GoalsPage({ reloadKey }: { reloadKey: number }) {
  const [goals, setGoals] = useState<GoalView[]>([]);
  const [areas, setAreas] = useState<Array<{ id: string; name: string; color: string | null; archivedAt: string | null }>>(
    [],
  );
  const [tab, setTab] = useState<"active" | "history">("active");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [areaId, setAreaId] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [editingGoal, setEditingGoal] = useState<GoalView["goal"] | null>(null);

  const load = async () => {
    const [g, a] = await Promise.all([
      api<{ goals: GoalView[] }>("/api/goals"),
      api<{ areas: Array<{ id: string; name: string; color: string | null; archivedAt: string | null }> }>("/api/areas"),
    ]);
    setGoals(g.goals);
    setAreas(a.areas);
  };

  useEffect(() => {
    void load();
  }, [reloadKey]);

  const shown = goals.filter((g) =>
    tab === "active" ? g.goal.status === "active" || g.goal.status === "paused" : g.goal.status === "achieved" || g.goal.status === "archived",
  );

  const areaOf = (id: string | null) => areas.find((a) => a.id === id);

  return (
    <>
      <div className="crumb">Goals / {tab === "active" ? "Active" : "History"}</div>
      <div className="page-head">
        <div>
          <h1>Goals</h1>
          <p className="lede">Keep your long-term direction connected to the work you do.</p>
        </div>
        <div className="page-head-actions">
          <div className="segmented">
            <button type="button" className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>
              Active
            </button>
            <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
              History
            </button>
          </div>
          <button className="btn btn-primary" type="button" onClick={() => setCreating(true)}>
            {icons.plus} New goal
          </button>
        </div>
      </div>

      {creating && (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            void api("/api/goals", {
              method: "POST",
              body: JSON.stringify({
                title,
                areaId: areaId || null,
                targetDate: targetDate || null,
              }),
            }).then(() => {
              setTitle("");
              setCreating(false);
              return load();
            });
          }}
        >
          <div className="compose-row">
            <input className="input" placeholder="Goal title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <select className="input" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">No area</option>
              {areas.filter((a) => !a.archivedAt).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input className="input" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            <button className="btn btn-primary" type="submit">
              Save
            </button>
          </div>
        </form>
      )}

      <div className="goals-grid">
        {shown.map(({ goal, projects }) => {
          const area = areaOf(goal.areaId);
          return (
            <article key={goal.id} className="goal-card">
              <div className="goal-card-top">
                <span className={chipClass(area?.name)}>
                  <span className="swatch" style={area?.color ? { background: area.color } : undefined} />
                  {area?.name ?? "No area"}
                </span>
                <Menu label="Goal menu">
                  <button type="button" onClick={() => setEditingGoal(goal)}>
                    Edit goal
                  </button>
                  {projects.map(({ project }) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        const t = window.prompt(`Rename ${project.title}`, project.title);
                        if (!t) return;
                        void api(`/api/projects/${project.id}`, { method: "PATCH", body: JSON.stringify({ title: t }) }).then(
                          load,
                        );
                      }}
                    >
                      Edit {project.title}
                    </button>
                  ))}
                  {projects.map(({ project }) => (
                    <button
                      key={`${project.id}-due`}
                      type="button"
                      onClick={() => {
                        const due = window.prompt(`Due date for ${project.title} (YYYY-MM-DD)`, project.dueDate ?? "");
                        if (due == null) return;
                        void api(`/api/projects/${project.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ dueDate: due || null }),
                        }).then(load);
                      }}
                    >
                      Due date · {project.title}
                    </button>
                  ))}
                  {projects.map(({ project }) => (
                    <button
                      key={`${project.id}-done`}
                      type="button"
                      onClick={() =>
                        void api(`/api/projects/${project.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: "completed" }),
                        }).then(load)
                      }
                    >
                      Complete {project.title}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      void api(`/api/goals/${goal.id}`, { method: "PATCH", body: JSON.stringify({ status: "achieved" }) }).then(load)
                    }
                  >
                    Mark achieved
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void api(`/api/goals/${goal.id}`, { method: "PATCH", body: JSON.stringify({ status: "paused" }) }).then(load)
                    }
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void api(`/api/goals/${goal.id}`, { method: "PATCH", body: JSON.stringify({ status: "archived" }) }).then(load)
                    }
                  >
                    Archive
                  </button>
                </Menu>
              </div>
              <div>
                <h2>{goal.title}</h2>
                <div className="goal-meta">
                  {goal.status[0]!.toUpperCase() + goal.status.slice(1)}
                  {goal.targetDate ? ` · Target ${formatShortDate(goal.targetDate)}` : ""}
                </div>
              </div>
              {projects.map(({ project, progress }) => (
                <div key={project.id} className="project-block">
                  <div className="ptitle-row">
                    <div className="ptitle">{project.title}</div>
                    <div className="frac">
                      {progress.completed}/{progress.total}
                    </div>
                  </div>
                  <div className="progress">
                    <span style={{ width: `${progress.ratio == null ? 0 : progress.ratio * 100}%` }} />
                  </div>
                  <div className="pct-label">
                    {progress.total === 0 ? "No tasks yet" : `${Math.round((progress.ratio ?? 0) * 100)}% of tasks complete`}
                  </div>
                  <button
                    className="link-add"
                    type="button"
                    onClick={() => {
                      const t = window.prompt("Task title");
                      if (!t) return;
                      void api("/api/tasks", { method: "POST", body: JSON.stringify({ title: t, projectId: project.id }) }).then(load);
                    }}
                  >
                    {icons.plus} Add task
                  </button>
                </div>
              ))}
              <button
                className="link-add"
                type="button"
                onClick={() => {
                  const t = window.prompt("Project title");
                  if (!t) return;
                  void api("/api/projects", {
                    method: "POST",
                    body: JSON.stringify({ title: t, goalId: goal.id, areaId: goal.areaId }),
                  }).then(load);
                }}
              >
                {icons.plus} Add project
              </button>
            </article>
          );
        })}
      </div>

      {editingGoal && (
        <GoalEditor
          goal={editingGoal}
          areas={areas.filter((a) => !a.archivedAt)}
          onClose={() => setEditingGoal(null)}
          onSaved={() => {
            setEditingGoal(null);
            void load();
          }}
        />
      )}
    </>
  );
}

function GoalEditor(props: {
  goal: GoalView["goal"];
  areas: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(props.goal.title);
  const [description, setDescription] = useState(props.goal.description ?? "");
  const [areaId, setAreaId] = useState(props.goal.areaId ?? "");
  const [targetDate, setTargetDate] = useState(props.goal.targetDate ?? "");

  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="panel-title">Edit goal</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div className="field">
          <label>Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <label>Area</label>
          <select className="input" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
            <option value="">No area</option>
            {props.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Target date</label>
          <input className="input" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              void api(`/api/goals/${props.goal.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                  title,
                  description: description || null,
                  areaId: areaId || null,
                  targetDate: targetDate || null,
                }),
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
