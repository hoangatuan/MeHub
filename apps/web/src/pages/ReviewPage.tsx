import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, shiftDate, todayLocal } from "../api";
import { icons } from "../icons";

export function ReviewPage({ reloadKey }: { reloadKey: number }) {
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get("date") || todayLocal());
  const [energy, setEnergy] = useState<number | "">("");
  const [wentWell, setWentWell] = useState("");
  const [improve, setImprove] = useState("");
  const [activity, setActivity] = useState<string[]>([]);

  useEffect(() => {
    void api<{
      day: { energyRating: number | null; wentWell: string | null; improveTomorrow: string | null } | null;
      plan: Array<{ task: { title: string }; item: { completedOnDateAt: string | null } }>;
      habits: Array<{ habit: { title: string }; completed: boolean }>;
      summary: { focusSeconds: number };
    }>(`/api/review?date=${date}`).then((data) => {
      setEnergy(data.day?.energyRating ?? "");
      setWentWell(data.day?.wentWell ?? "");
      setImprove(data.day?.improveTomorrow ?? "");
      const lines = [
        ...data.plan.map(
          (p) => `Task: ${p.task.title}${p.item.completedOnDateAt ? " ✓" : ""}`,
        ),
        ...data.habits.map((h) => `Habit: ${h.habit.title}${h.completed ? " ✓" : ""}`),
        `Focus: ${Math.round(data.summary.focusSeconds / 60)}m`,
      ];
      setActivity(lines);
    });
  }, [date, reloadKey]);

  const setDateAndParam = (d: string) => {
    setDate(d);
    setParams({ date: d });
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Review</h1>
          <p className="page-sub">Reflect on a day without changing its history.</p>
        </div>
        <div className="date-nav">
          <button type="button" className="icon-btn" onClick={() => setDateAndParam(shiftDate(date, -1))}>
            {icons.chevL}
          </button>
          <span className="date-label">{date}</span>
          <button type="button" className="icon-btn" onClick={() => setDateAndParam(shiftDate(date, 1))}>
            {icons.chevR}
          </button>
        </div>
      </div>

      <section className="panel">
        <label className="field">
          Energy (1–5)
          <input
            className="input"
            type="number"
            min={1}
            max={5}
            value={energy}
            onChange={(e) => setEnergy(e.target.value ? Number(e.target.value) : "")}
          />
        </label>
        <label className="field">
          What went well
          <textarea className="input" rows={3} value={wentWell} onChange={(e) => setWentWell(e.target.value)} />
        </label>
        <label className="field">
          Improve tomorrow
          <textarea className="input" rows={3} value={improve} onChange={(e) => setImprove(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn-primary"
          onClick={() =>
            void api("/api/review", {
              method: "PUT",
              body: JSON.stringify({
                localDate: date,
                energyRating: energy === "" ? null : energy,
                wentWell: wentWell || null,
                improveTomorrow: improve || null,
              }),
            })
          }
        >
          Save reflection
        </button>
      </section>

      <section className="panel">
        <h2>Activity</h2>
        {activity.map((line) => (
          <div key={line} className="breakdown-row">
            <span>{line}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
