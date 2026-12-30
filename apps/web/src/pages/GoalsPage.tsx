import { useEffect, useState } from "react";
import { api } from "../api";

type GoalView = {
  goal: {
    id: string;
    title: string;
    status: string;
    targetDate: string | null;
    areaId: string | null;
  };
  projects: Array<{
    project: { id: string; title: string; status: string };
    progress: { completed: number; total: number; ratio: number | null };
  }>;
};

export function GoalsPage({ reloadKey }: { reloadKey: number }) {
  const [goals, setGoals] = useState<GoalView[]>([]);
  const [areas, setAreas] = useState<Array<{ id: string; name: string; color: string | null }>>([]);
  const [title, setTitle] = useState("");

  const load = async () => {
    const [g, a] = await Promise.all([
      api<{ goals: GoalView[] }>("/api/goals"),
      api<{ areas: Array<{ id: string; name: string; color: string | null }> }>("/api/areas"),
    ]);
    setGoals(g.goals);
    setAreas(a.areas);
  };

  useEffect(() => {
    void load();
  }, [reloadKey]);

  const active = goals.filter((g) => g.goal.status === "active" || g.goal.status === "paused");
  const history = goals.filter((g) => g.goal.status === "achieved" || g.goal.status === "archived");

  const areaName = (id: string | null) => areas.find((a) => a.id === id)?.name;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Goals</h1>
          <p className="page-sub">Long-term outcomes and the projects under them.</p>
        </div>
      </div>

      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          void api("/api/goals", { method: "POST", body: JSON.stringify({ title }) }).then(() => {
            setTitle("");
            return load();
          });
        }}
      >
        <input className="input" placeholder="New goal title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn-primary" type="submit">
          Add goal
        </button>
      </form>

      <div className="goal-grid">
        {active.map(({ goal, projects }) => (
          <article key={goal.id} className="goal-card panel">
            <div className="goal-card-top">
              <div>
                {goal.areaId && (
                  <span className="area-chip" style={{ background: areas.find((a) => a.id === goal.areaId)?.color ?? undefined }}>
                    {areaName(goal.areaId)}
                  </span>
                )}
                <h2>{goal.title}</h2>
                {goal.targetDate && <div className="muted">Target {goal.targetDate}</div>}
              </div>
              <button
                type="button"
                className="btn-text"
                onClick={() =>
                  void api(`/api/goals/${goal.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ status: "achieved" }),
                  }).then(load)
                }
              >
                Mark achieved
              </button>
            </div>
            <div className="project-list">
              {projects.length === 0 && <p className="empty">Add a project</p>}
              {projects.map(({ project, progress }) => (
                <div key={project.id} className="project-row">
                  <div className="project-title">{project.title}</div>
                  <div className="progress-meta">
                    {progress.total === 0 ? "0 tasks" : `${progress.completed}/${progress.total}`}
                    {progress.ratio != null ? ` · ${Math.round(progress.ratio * 100)}%` : ""}
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress.ratio == null ? 0 : progress.ratio * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="btn-text"
                onClick={() => {
                  const t = window.prompt("Project title");
                  if (!t) return;
                  void api("/api/projects", {
                    method: "POST",
                    body: JSON.stringify({ title: t, goalId: goal.id, areaId: goal.areaId }),
                  }).then(load);
                }}
              >
                + Add project
              </button>
            </div>
          </article>
        ))}
      </div>

      {history.length > 0 && (
        <>
          <h2 className="section-heading">History</h2>
          <ul className="history-list">
            {history.map(({ goal }) => (
              <li key={goal.id}>
                {goal.title} · {goal.status}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
