import { useEffect, useState } from "react";
import { api } from "../api";
import { chipClass, habitIconClass } from "../format";
import { icons } from "../icons";
import { Menu } from "../components/Menu";

type HabitView = {
  habit: { id: string; title: string; areaId: string | null; archivedAt: string | null };
  streak: number;
  rate30d: number | null;
  completedToday: boolean;
  areaName: string | null;
  areaColor: string | null;
  heatmap: Array<{ date: string; completed: boolean; eligible: boolean }>;
};

export function HabitsPage({ reloadKey }: { reloadKey: number }) {
  const [habits, setHabits] = useState<HabitView[]>([]);
  const [areas, setAreas] = useState<Array<{ id: string; name: string; archivedAt: string | null }>>([]);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [areaId, setAreaId] = useState("");
  const [editing, setEditing] = useState<HabitView["habit"] | null>(null);

  const load = async () => {
    const [h, a] = await Promise.all([
      api<{ habits: HabitView[] }>("/api/habits"),
      api<{ areas: Array<{ id: string; name: string; archivedAt: string | null }> }>("/api/areas"),
    ]);
    setHabits(h.habits);
    setAreas(a.areas);
  };

  useEffect(() => {
    void load();
  }, [reloadKey]);

  const iconFor = (name: string | null) => {
    if (name === "Health") return icons.heart;
    if (name === "Indie") return icons.phone;
    return icons.book;
  };

  return (
    <>
      <div className="crumb">Habits / Daily</div>
      <div className="page-head">
        <div>
          <h1>Habits</h1>
          <p className="lede">Small actions become a remarkable record of consistency.</p>
        </div>
        <div className="page-head-actions">
          <button className="btn btn-primary" type="button" onClick={() => setCreating(true)}>
            {icons.plus} New habit
          </button>
        </div>
      </div>

      {creating && (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            void api("/api/habits", {
              method: "POST",
              body: JSON.stringify({ title, areaId: areaId || null }),
            }).then(() => {
              setTitle("");
              setCreating(false);
              return load();
            });
          }}
        >
          <div className="compose-row">
            <input className="input" placeholder="Habit title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <select className="input" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">No area</option>
              {areas.filter((a) => !a.archivedAt).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <button className="btn btn-primary" type="submit">
              Save
            </button>
          </div>
        </form>
      )}

      <div className="habits-grid">
        {habits
          .filter((h) => !h.habit.archivedAt)
          .map((h) => (
          <article key={h.habit.id} className="habit-card">
            <div className="habit-card-top">
              <div className={habitIconClass(h.areaName)}>{iconFor(h.areaName)}</div>
              <div className="titles">
                <h2>{h.habit.title}</h2>
                <div className="row-sub">
                  {h.areaName && (
                    <span className={chipClass(h.areaName)}>
                      <span className="swatch" style={h.areaColor ? { background: h.areaColor } : undefined} />
                      {h.areaName}
                    </span>
                  )}
                  <span>Daily</span>
                </div>
              </div>
              <div className="habit-card-actions">
                <button
                  className={`habit-check ${h.completedToday ? "done" : ""}`}
                  type="button"
                  aria-label={h.completedToday ? "Uncheck today" : "Check today"}
                  onClick={() =>
                    void api(`/api/habits/${h.habit.id}/${h.completedToday ? "uncheck" : "check"}`, {
                      method: "POST",
                      body: "{}",
                    }).then(load)
                  }
                >
                  {h.completedToday ? icons.check : null}
                </button>
                <Menu label="Habit menu">
                  <button type="button" onClick={() => setEditing(h.habit)}>
                    Edit
                  </button>
                  {h.habit.archivedAt ? (
                    <button type="button" onClick={() => void api(`/api/habits/${h.habit.id}/restore`, { method: "POST" }).then(load)}>
                      Restore
                    </button>
                  ) : (
                    <button type="button" onClick={() => void api(`/api/habits/${h.habit.id}/archive`, { method: "POST" }).then(load)}>
                      Archive
                    </button>
                  )}
                </Menu>
              </div>
            </div>
            <div className="heatmap-label">Last 15 weeks</div>
            <div className="habit-heat" aria-label={`${h.habit.title} heatmap`}>
              {h.heatmap.map((cell, i) => (
                <button
                  key={cell.date}
                  type="button"
                  className={`cell ${cell.completed ? "on" : ""} ${!cell.eligible ? "off" : ""} ${
                    i === h.heatmap.length - 1 ? "today" : ""
                  }`}
                  title={cell.date}
                  disabled={!cell.eligible}
                  onClick={() =>
                    void api(`/api/habits/${h.habit.id}/${cell.completed ? "uncheck" : "check"}`, {
                      method: "POST",
                      body: JSON.stringify({ localDate: cell.date }),
                    }).then(load)
                  }
                />
              ))}
            </div>
            <div className="habit-stats">
              <div>
                <div className="stat-value">{h.streak} days</div>
                <div className="stat-label">Current streak</div>
              </div>
              <div>
                <div className="stat-value">{h.rate30d == null ? "—" : `${Math.round(h.rate30d * 100)}%`}</div>
                <div className="stat-label">30-day completion</div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {editing && (
        <HabitEditor
          habit={editing}
          areas={areas.filter((a) => !a.archivedAt)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
      {habits.some((h) => h.habit.archivedAt) && (
        <section className="panel" style={{ marginTop: 16 }}>
          <div className="panel-head">
            <h2 className="panel-title">Archived</h2>
          </div>
          {habits
            .filter((h) => h.habit.archivedAt)
            .map((h) => (
              <div className="list-row" key={h.habit.id}>
                <div className="row-body">
                  <div className="row-title">{h.habit.title}</div>
                </div>
                <button
                  className="btn btn-outline btn-sm"
                  type="button"
                  onClick={() => void api(`/api/habits/${h.habit.id}/restore`, { method: "POST" }).then(load)}
                >
                  Restore
                </button>
              </div>
            ))}
        </section>
      )}
    </>
  );
}

function HabitEditor(props: {
  habit: HabitView["habit"];
  areas: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(props.habit.title);
  const [areaId, setAreaId] = useState(props.habit.areaId ?? "");
  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="panel-title">Edit habit</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div className="field">
          <label>Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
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
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              void api(`/api/habits/${props.habit.id}`, {
                method: "PATCH",
                body: JSON.stringify({ title, areaId: areaId || null }),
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
