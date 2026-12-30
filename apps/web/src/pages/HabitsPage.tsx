import { useEffect, useState } from "react";
import { api } from "../api";

type HabitView = {
  habit: { id: string; title: string; areaId: string | null };
  streak: number;
  rate30d: number | null;
  completedToday: boolean;
  heatmap: Array<{ date: string; completed: boolean; eligible: boolean }>;
};

export function HabitsPage({ reloadKey }: { reloadKey: number }) {
  const [habits, setHabits] = useState<HabitView[]>([]);
  const [title, setTitle] = useState("");

  const load = async () => {
    const data = await api<{ habits: HabitView[] }>("/api/habits");
    setHabits(data.habits);
  };

  useEffect(() => {
    void load();
  }, [reloadKey]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Habits</h1>
          <p className="page-sub">Daily yes/no behaviors with streaks and heatmaps.</p>
        </div>
      </div>

      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          void api("/api/habits", { method: "POST", body: JSON.stringify({ title }) }).then(() => {
            setTitle("");
            return load();
          });
        }}
      >
        <input className="input" placeholder="New habit" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn-primary" type="submit">
          Add habit
        </button>
      </form>

      <div className="habit-grid">
        {habits.map((h) => (
          <article key={h.habit.id} className="panel habit-card">
            <div className="habit-card-top">
              <label className="habit-row">
                <input
                  type="checkbox"
                  checked={h.completedToday}
                  onChange={() =>
                    void api(`/api/habits/${h.habit.id}/${h.completedToday ? "uncheck" : "check"}`, {
                      method: "POST",
                      body: "{}",
                    }).then(load)
                  }
                />
                <strong>{h.habit.title}</strong>
              </label>
              <div className="habit-stats">
                <span>Streak {h.streak}</span>
                <span>
                  30d {h.rate30d == null ? "—" : `${Math.round(h.rate30d * 100)}%`}
                </span>
              </div>
            </div>
            <div className="heatmap" aria-hidden="true">
              {h.heatmap.map((cell) => (
                <span
                  key={cell.date}
                  className={`heat ${cell.completed ? "on" : ""} ${!cell.eligible ? "off" : ""}`}
                  title={cell.date}
                />
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
