import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, formatDuration, shiftDate, todayLocal } from "../api";
import { formatLongDate } from "../format";
import { icons } from "../icons";

export function ReviewPage({ reloadKey }: { reloadKey: number }) {
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get("date") || todayLocal());
  const [energy, setEnergy] = useState<number | null>(null);
  const [wentWell, setWentWell] = useState("");
  const [improve, setImprove] = useState("");
  const [data, setData] = useState<{
    summary: { planCompleted: number; planTotal: number; focusSeconds: number; focusSessions: number; habitsCompleted: number; habitsTotal: number };
    plan: Array<{ task: { title: string; status: string }; item: { completedOnDateAt: string | null } }>;
    overdue: Array<{ title: string }>;
  } | null>(null);

  const load = async () => {
    const res = await api<{
      day: { energyRating: number | null; wentWell: string | null; improveTomorrow: string | null } | null;
      plan: Array<{ task: { title: string; status: string }; item: { completedOnDateAt: string | null } }>;
      overdue: Array<{ title: string }>;
      summary: {
        planCompleted: number;
        planTotal: number;
        focusSeconds: number;
        focusSessions: number;
        habitsCompleted: number;
        habitsTotal: number;
      };
    }>(`/api/review?date=${date}`);
    setEnergy(res.day?.energyRating ?? null);
    setWentWell(res.day?.wentWell ?? "");
    setImprove(res.day?.improveTomorrow ?? "");
    setData(res);
  };

  useEffect(() => {
    void load();
  }, [date, reloadKey]);

  const setDateAndParam = (d: string) => {
    setDate(d);
    setParams({ date: d });
  };

  const completed = data?.plan.filter((p) => p.item.completedOnDateAt || p.task.status === "completed") ?? [];
  const open = data?.plan.filter((p) => !(p.item.completedOnDateAt || p.task.status === "completed")) ?? [];

  return (
    <>
      <div className="crumb">Review / {formatLongDate(date)}</div>
      <div className="page-head">
        <div>
          <h1>Review</h1>
          <p className="lede">Close the day with a short reflection.</p>
        </div>
        <div className="page-head-actions">
          <div className="date-nav">
            <button className="btn btn-icon-sm" type="button" onClick={() => setDateAndParam(shiftDate(date, -1))}>
              {icons.chevL}
            </button>
            <span className="date-label">{formatLongDate(date)}</span>
            <button className="btn btn-icon-sm" type="button" onClick={() => setDateAndParam(shiftDate(date, 1))}>
              {icons.chevR}
            </button>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/today">
            ← Today
          </Link>
        </div>
      </div>

      {data && (
        <div className="summary-cards">
          <div className="summary-card">
            <div className="label">Plan</div>
            <div className="value">
              {data.summary.planCompleted} / {data.summary.planTotal}
            </div>
            <div className="hint">Tasks done today</div>
          </div>
          <div className="summary-card">
            <div className="label">Focus</div>
            <div className="value">{formatDuration(data.summary.focusSeconds)}</div>
            <div className="hint">{data.summary.focusSessions} sessions</div>
          </div>
          <div className="summary-card">
            <div className="label">Habits</div>
            <div className="value">
              {data.summary.habitsCompleted} / {data.summary.habitsTotal}
            </div>
            <div className="hint">Checked in</div>
          </div>
        </div>
      )}

      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Reflection</h2>
          </div>
          <div className="field">
            <label>Energy</label>
            <div className="energy">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={energy === n ? "active" : ""} onClick={() => setEnergy(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="well">What went well</label>
            <textarea className="textarea" id="well" value={wentWell} onChange={(e) => setWentWell(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="improve">Improve tomorrow</label>
            <textarea className="textarea" id="improve" value={improve} onChange={(e) => setImprove(e.target.value)} />
          </div>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() =>
              void api("/api/review", {
                method: "PUT",
                body: JSON.stringify({
                  localDate: date,
                  energyRating: energy,
                  wentWell: wentWell || null,
                  improveTomorrow: improve || null,
                }),
              })
            }
          >
            Save
          </button>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Activity</h2>
          </div>
          <div className="section-label">
            <span>Completed</span>
          </div>
          <div className="list">
            {completed.map((p) => (
              <div className="list-row" key={p.task.title}>
                <div className="row-body">
                  <div className="row-title">{p.task.title}</div>
                </div>
              </div>
            ))}
            {completed.length === 0 && <p className="empty">No completed plan items.</p>}
          </div>
          <div className="section-label" style={{ marginTop: "var(--space-3)" }}>
            <span>Still open</span>
          </div>
          <div className="list">
            {open.map((p) => (
              <div className="list-row" key={p.task.title}>
                <div className="row-body">
                  <div className="row-title">{p.task.title}</div>
                </div>
              </div>
            ))}
            {data?.overdue.map((t) => (
              <div className="list-row" key={t.title}>
                <div className="row-body">
                  <div className="row-title">{t.title}</div>
                  <div className="row-sub">
                    <span className="badge badge-overdue">Overdue</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
