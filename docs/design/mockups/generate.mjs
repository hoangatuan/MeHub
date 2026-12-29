#!/usr/bin/env node
/**
 * Generates static MeHub phase-1 mockup HTML from shared shell + page bodies.
 * Rerun: node docs/design/mockups/generate.mjs
 *
 * Shared sample day: Wed Dec 24, 2025. Keep counts/colors/times aligned across screens.
 *
 * Dataset snapshot
 * ----------------
 * Areas: Career (blue), Indie (green), Health (orange)
 * Goals (no numeric targets):
 *   1. Become a Staff Engineer · Career · Active · Target Mar 30
 *      - Master System Design 4/6 (67%)
 *      - Ship promotion packet 0/3 (0%)
 *   2. Launch my first indie app · Indie · Active · Target Feb 15
 *      - Build Indie MVP 2/5 (40%)
 *      - Sunday vlog series 1/4 (25%)
 *   3. Run a half marathon · Health · Active · Target Apr 12
 *      - Base building 3/4 (75%)
 *      - Race prep 0/2 (0%)
 * Today plan: 2/5 done · Focus today 1h 10m = 70m (2 sessions) · Habits 2/3
 * Tasks badge (open): 7 — completed tasks are not in Open
 * Habits:
 *   Read 20 minutes · Career · Daily · streak 3 · 30d 73% · done today
 *   Exercise · Health · Daily · streak 0 · 30d 63% · open today
 *   No social media before work · Indie · Daily · streak 5 · 30d 53% · done today
 * Insights (7d): focus 8h 0m / 14 sessions / avg 34m · longest 45m · tasks 9 · plan rate 71%
 *   Focus by day (min): Th 65, Fr 90, Sa 40, Su 55, Mo 90, Tu 70, We 70
 *   Time by area: Career 5h 15m, Indie 2h 45m
 *   Habit consistency overall 61% (+ streaks on each row)
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

const icons = {
  logo: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>`,
  today: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  goals: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`,
  tasks: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  habits: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`,
  insights: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 13a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a7.4 7.4 0 0 0-1.7-1l-.3-2.4H9.8l-.3 2.4a7.4 7.4 0 0 0-1.7 1L5.5 6.4l-2 3.4 2 1.2a7.8 7.8 0 0 0 0 2l-2 1.2 2 3.4 2.3-.6a7.4 7.4 0 0 0 1.7 1l.3 2.4h4.4l.3-2.4a7.4 7.4 0 0 0 1.7-1l2.3.6 2-3.4-2-1.2z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>`,
  more: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  chevL: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevR: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.2 6.3L19 12l-5.8 3.7L12 22l-1.2-6.3L5 12l5.8-3.7L12 2z"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>`,
  book: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  target: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`,
  chevDown: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`,
};

const nav = [
  { id: "today", href: "today.html", label: "Today", icon: "today" },
  { id: "goals", href: "goals.html", label: "Goals", icon: "goals" },
  { id: "tasks", href: "tasks.html", label: "Tasks", icon: "tasks", badge: "7" },
  { id: "habits", href: "habits.html", label: "Habits", icon: "habits" },
  { id: "insights", href: "insights.html", label: "Insights", icon: "insights" },
];

function sidebar(active) {
  return `
    <aside class="sidebar" aria-label="Primary">
      <div class="brand">
        <div class="brand-mark">${icons.logo}</div>
        <span>MeHub</span>
      </div>
      <button class="btn-capture" type="button">
        <span>+ Quick capture</span>
        <span class="plus-box" aria-hidden="true">${icons.plus}</span>
      </button>
      <div class="nav-section-label">Workspace</div>
      <nav class="nav">
        ${nav
          .map(
            (n) => `
          <a href="${n.href}" class="${n.id === active ? "active" : ""}">${icons[n.icon]}<span>${n.label}</span>${
              n.badge ? `<span class="badge">${n.badge}</span>` : ""
            }</a>`
          )
          .join("")}
      </nav>
      <div class="sidebar-footer">
        <div class="motto">
          <div class="spark">${icons.spark}</div>
          <div>Small steps, every day. Make time for what matters.</div>
        </div>
        <div class="sidebar-settings">
          <span>mehub.local · connected</span>
          <a href="settings.html" aria-label="Settings">${icons.settings}</a>
        </div>
      </div>
    </aside>`;
}

function bottomNav(active) {
  const items = [
    { id: "today", href: "today-phone.html", label: "Today", icon: "today" },
    { id: "goals", href: "goals.html", label: "Goals", icon: "goals" },
    { id: "tasks", href: "tasks.html", label: "Tasks", icon: "tasks" },
    { id: "habits", href: "habits.html", label: "Habits", icon: "habits" },
    { id: "insights", href: "insights.html", label: "Insights", icon: "insights" },
  ];
  return `
    <nav class="bottom-nav" aria-label="Phone">
      ${items
        .map(
          (n) => `
        <a href="${n.href}" class="${n.id === active ? "active" : ""}">${icons[n.icon]}<span>${n.label}</span></a>`
        )
        .join("")}
    </nav>`;
}

function page({ title, active, body, phone = false, crumb = null, bottom = null, phoneTop = true }) {
  const crumbHtml = crumb
    ? `<div class="crumb">${crumb}</div>`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} · MeHub</title>
  <link rel="stylesheet" href="assets/app.css" />
</head>
<body>
  <div class="app${phone ? " phone" : ""}">
    ${phone ? "" : sidebar(active)}
    <div class="main">
      ${
        phone && phoneTop
          ? `<div class="phone-top"><div class="brand-mini">MeHub</div><div class="actions"><button class="btn btn-icon-sm" type="button" aria-label="Quick capture">${icons.plus}</button><a class="btn btn-icon-sm" href="settings.html" aria-label="Settings">${icons.settings}</a></div></div>`
          : ""
      }
      <main class="content">
        ${crumbHtml}
        ${body}
      </main>
      ${phone ? bottomNav(bottom || active) : ""}
    </div>
  </div>
</body>
</html>
`;
}

function playBtn() {
  return `<a class="btn-icon-sm" href="focus.html" aria-label="Start focus">${icons.play}</a>`;
}

function moreBtn() {
  return `<button class="btn-icon-sm" type="button" aria-label="More">${icons.more}</button>`;
}

/** 15-week habit heatmap (15 cols × 7 rows); done/missed only; last cell = today. */
function habitHeatmap(seed, doneToday = true) {
  const patterns = {
    read: [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    exercise: [1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0],
    nosocial: [0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
  };
  const bits = [...(patterns[seed] || patterns.read)].slice(-105);
  bits[bits.length - 1] = doneToday ? 1 : 0;
  return bits
    .map((v, i) => {
      const today = i === bits.length - 1 ? " today" : "";
      const on = v ? " on" : "";
      return `<div class="cell${on}${today}"></div>`;
    })
    .join("");
}

function meta(project, color, date) {
  return `<span class="meta-line"><span class="dot-swatch" style="background:${color}"></span>${project}<span class="sep">·</span>${date}</span>`;
}

const C = { career: "var(--area-career)", indie: "var(--area-indie)", health: "var(--area-health)" };

const pages = {};

pages["today.html"] = page({
  title: "Today",
  active: "today",
  crumb: "Today / Wed, Dec 24",
  body: `
    <div class="page-head">
      <div>
        <h1>Today</h1>
        <p class="lede">Clear the plan. Keep the streak.</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav" aria-label="Change date">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Wed, Dec 24</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
      </div>
    </div>

    <div class="summary-cards">
      <div class="summary-card">
        <div class="label">Task progress</div>
        <div class="value">2 / 5</div>
        <div class="progress thin"><span style="width:40%"></span></div>
        <div class="hint">3 remaining</div>
      </div>
      <div class="summary-card">
        <div class="label">Focus time</div>
        <div class="value">1h 10m</div>
        <div class="hint">2 sessions</div>
      </div>
      <div class="summary-card">
        <div class="label">Habits</div>
        <div class="value">2 / 3</div>
        <div class="progress thin"><span style="width:67%"></span></div>
        <div class="hint">67% complete</div>
      </div>
    </div>

    <div class="today-grid">
      <div class="stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Today’s tasks <span class="count-pill">5</span></h2>
            <div class="segmented" role="tablist">
              <button type="button" class="active">All</button>
              <button type="button">Open</button>
              <button type="button">Done</button>
            </div>
          </div>
          <div class="list">
            <div class="list-row">
              <button class="check" type="button" aria-label="Complete"></button>
              <div class="row-body">
                <div class="row-title">Define MVP requirements</div>
                <div class="row-sub">${meta("Build Indie MVP", C.indie, "Today")}<span class="badge badge-high">High</span></div>
              </div>
              <div class="row-actions">${playBtn()}${moreBtn()}</div>
            </div>
            <div class="list-row">
              <button class="check" type="button" aria-label="Complete"></button>
              <div class="row-body">
                <div class="row-title">Outline promotion narrative</div>
                <div class="row-sub">${meta("Ship promotion packet", C.career, "Planned")}</div>
              </div>
              <div class="row-actions">${playBtn()}${moreBtn()}</div>
            </div>
            <div class="list-row">
              <button class="check" type="button" aria-label="Complete"></button>
              <div class="row-body">
                <div class="row-title">Draft system design notes</div>
                <div class="row-sub">${meta("Master System Design", C.career, "Today")}</div>
              </div>
              <div class="row-actions">${playBtn()}${moreBtn()}</div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Review weekly learning goals</div>
                <div class="row-sub">${meta("Master System Design", C.career, "Today")}</div>
              </div>
              <div class="row-actions">${moreBtn()}</div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Capture idea for Sunday vlog</div>
                <div class="row-sub">${meta("Sunday vlog series", C.indie, "Today")}</div>
              </div>
              <div class="row-actions">${moreBtn()}</div>
            </div>
          </div>

          <div class="section-label"><span>Overdue</span></div>
          <div class="list">
            <div class="list-row">
              <button class="check" type="button" aria-label="Complete"></button>
              <div class="row-body">
                <div class="row-title">Book gym session</div>
                <div class="row-sub">${meta("Base building", C.health, "Dec 22")}<span class="badge badge-overdue">Overdue</span></div>
              </div>
              <div class="row-actions">${playBtn()}${moreBtn()}</div>
            </div>
          </div>
          <button class="link-add" type="button">${icons.plus} Add a task</button>
        </section>

        <section class="panel reflect-card">
          <div>
            <h2 class="panel-title">Daily reflection</h2>
            <p>Take a moment to review your day.</p>
          </div>
          <a class="btn btn-outline btn-sm" href="review.html">${icons.pencil} Reflect</a>
        </section>
      </div>

      <aside class="stack">
        <section class="focus-card">
          <div class="focus-label">Focus session</div>
          <div class="focus-task">Define MVP requirements</div>
          <div class="focus-time">25:00</div>
          <div class="focus-actions">
            <a class="btn-focus" href="focus.html">Start focus</a>
            <button class="focus-select" type="button">25 min ${icons.chevDown}</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Daily habits</h2>
            <a class="link-quiet" href="habits.html">All →</a>
          </div>
          <div class="habit-row">
            <div class="habit-icon">${icons.book}</div>
            <div class="row-body">
              <div class="row-title">Read 20 minutes</div>
              <div class="row-sub">3 day streak</div>
            </div>
            <div class="check done">${icons.check}</div>
          </div>
          <div class="habit-row">
            <div class="habit-icon health">${icons.heart}</div>
            <div class="row-body">
              <div class="row-title">Exercise</div>
              <div class="row-sub">0 day streak</div>
            </div>
            <button class="check" type="button" aria-label="Check Exercise"></button>
          </div>
          <div class="habit-row">
            <div class="habit-icon indie">${icons.phone}</div>
            <div class="row-body">
              <div class="row-title">No social media before work</div>
              <div class="row-sub">5 day streak</div>
            </div>
            <div class="check done">${icons.check}</div>
          </div>
          <button class="link-add" type="button">${icons.plus} Add a habit</button>
        </section>
      </aside>
    </div>
  `,
});

pages["goals.html"] = page({
  title: "Goals",
  active: "goals",
  crumb: "Goals / Active",
  body: `
    <div class="page-head">
      <div>
        <h1>Goals</h1>
        <p class="lede">Keep your long-term direction connected to the work you do.</p>
      </div>
      <div class="page-head-actions">
        <div class="segmented">
          <button type="button" class="active">Active</button>
          <button type="button">History</button>
        </div>
        <button class="btn btn-primary" type="button">${icons.plus} New goal</button>
      </div>
    </div>

    <div class="goals-grid">
      <article class="goal-card">
        <div class="goal-card-top">
          <span class="chip chip-career"><span class="swatch"></span>Career</span>
          <button class="btn-icon-sm" type="button" aria-label="Goal menu">${icons.more}</button>
        </div>
        <div>
          <h2>Become a Staff Engineer</h2>
          <div class="goal-meta">Active · Target Mar 30</div>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Master System Design</div><div class="frac">4/6</div></div>
          <div class="progress"><span style="width:67%"></span></div>
          <div class="pct-label">67% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Ship promotion packet</div><div class="frac">0/3</div></div>
          <div class="progress"><span style="width:0%"></span></div>
          <div class="pct-label">0% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <button class="link-add" type="button">${icons.plus} Add project</button>
      </article>

      <article class="goal-card">
        <div class="goal-card-top">
          <span class="chip chip-indie"><span class="swatch"></span>Indie</span>
          <button class="btn-icon-sm" type="button" aria-label="Goal menu">${icons.more}</button>
        </div>
        <div>
          <h2>Launch my first indie app</h2>
          <div class="goal-meta">Active · Target Feb 15</div>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Build Indie MVP</div><div class="frac">2/5</div></div>
          <div class="progress"><span style="width:40%"></span></div>
          <div class="pct-label">40% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Sunday vlog series</div><div class="frac">1/4</div></div>
          <div class="progress"><span style="width:25%"></span></div>
          <div class="pct-label">25% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <button class="link-add" type="button">${icons.plus} Add project</button>
      </article>

      <article class="goal-card">
        <div class="goal-card-top">
          <span class="chip chip-health"><span class="swatch"></span>Health</span>
          <button class="btn-icon-sm" type="button" aria-label="Goal menu">${icons.more}</button>
        </div>
        <div>
          <h2>Run a half marathon</h2>
          <div class="goal-meta">Active · Target Apr 12</div>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Base building</div><div class="frac">3/4</div></div>
          <div class="progress"><span style="width:75%"></span></div>
          <div class="pct-label">75% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <div class="project-block">
          <div class="ptitle-row"><div class="ptitle">Race prep</div><div class="frac">0/2</div></div>
          <div class="progress"><span style="width:0%"></span></div>
          <div class="pct-label">0% of tasks complete</div>
          <button class="link-add" type="button">${icons.plus} Add task</button>
        </div>
        <button class="link-add" type="button">${icons.plus} Add project</button>
      </article>
    </div>
  `,
});

pages["tasks.html"] = page({
  title: "Tasks",
  active: "tasks",
  crumb: "Tasks / All lists",
  body: `
    <div class="page-head">
      <div>
        <h1>Tasks</h1>
        <p class="lede">Capture, organize and act on everything that needs doing.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" type="button">${icons.plus} New task</button>
      </div>
    </div>

    <div class="filters">
      <div class="search">
        ${icons.search}
        <input type="search" placeholder="Search tasks" aria-label="Search tasks" />
      </div>
      <button class="select" type="button">All ${icons.chevDown}</button>
    </div>

    <div class="filters" style="margin-top:-4px">
      <div class="tabs" role="tablist">
        <button class="tab" type="button">Inbox · 2</button>
        <button class="tab active" type="button">Open · 7</button>
        <button class="tab" type="button">Scheduled</button>
        <button class="tab" type="button">Completed</button>
        <button class="tab" type="button">Archived</button>
      </div>
    </div>

    <section class="panel">
      <div class="list">
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Define MVP requirements</div>
            <div class="row-sub">${meta("Build Indie MVP", C.indie, "Today")}<span class="badge badge-high">High</span></div>
          </div>
          <div class="row-actions">${playBtn()}${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Book gym session</div>
            <div class="row-sub">${meta("Base building", C.health, "Dec 22")}<span class="badge badge-overdue">Overdue</span></div>
          </div>
          <div class="row-actions">${playBtn()}${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Capture idea for Sunday vlog</div>
            <div class="row-sub"><span class="meta-line"><span class="dot-swatch" style="background:var(--text-muted)"></span>Inbox</span></div>
          </div>
          <div class="row-actions">${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Outline promotion narrative</div>
            <div class="row-sub">${meta("Ship promotion packet", C.career, "Planned")}</div>
          </div>
          <div class="row-actions">${playBtn()}${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Draft system design notes</div>
            <div class="row-sub">${meta("Master System Design", C.career, "Today")}</div>
          </div>
          <div class="row-actions">${playBtn()}${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Clarify deployment notes</div>
            <div class="row-sub"><span class="meta-line"><span class="dot-swatch" style="background:var(--text-muted)"></span>Inbox</span></div>
          </div>
          <div class="row-actions">${moreBtn()}</div>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Schedule long run route</div>
            <div class="row-sub">${meta("Race prep", C.health, "Jan 4")}</div>
          </div>
          <div class="row-actions">${moreBtn()}</div>
        </div>
      </div>
    </section>
  `,
});

pages["habits.html"] = page({
  title: "Habits",
  active: "habits",
  crumb: "Habits / Daily",
  body: `
    <div class="page-head">
      <div>
        <h1>Habits</h1>
        <p class="lede">Small actions become a remarkable record of consistency.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" type="button">${icons.plus} New habit</button>
      </div>
    </div>

    <div class="habits-grid">
      <article class="habit-card">
        <div class="habit-card-top">
          <div class="habit-icon">${icons.book}</div>
          <div class="titles">
            <h2>Read 20 minutes</h2>
            <div class="row-sub"><span class="chip chip-career"><span class="swatch"></span>Career</span><span>Daily</span></div>
          </div>
          <div class="habit-card-actions">
            <div class="habit-check done" aria-label="Done today">${icons.check}</div>
            <button class="btn-icon-sm" type="button" aria-label="Habit menu">${icons.more}</button>
          </div>
        </div>
        <div class="heatmap-label">Last 15 weeks</div>
        <div class="habit-heat" aria-label="Read 20 minutes heatmap">${habitHeatmap("read", true)}</div>
        <div class="habit-stats">
          <div>
            <div class="stat-value">3 days</div>
            <div class="stat-label">Current streak</div>
          </div>
          <div>
            <div class="stat-value">73%</div>
            <div class="stat-label">30-day completion</div>
          </div>
        </div>
      </article>

      <article class="habit-card">
        <div class="habit-card-top">
          <div class="habit-icon health">${icons.heart}</div>
          <div class="titles">
            <h2>Exercise</h2>
            <div class="row-sub"><span class="chip chip-health"><span class="swatch"></span>Health</span><span>Daily</span></div>
          </div>
          <div class="habit-card-actions">
            <button class="habit-check" type="button" aria-label="Check today"></button>
            <button class="btn-icon-sm" type="button" aria-label="Habit menu">${icons.more}</button>
          </div>
        </div>
        <div class="heatmap-label">Last 15 weeks</div>
        <div class="habit-heat" aria-label="Exercise heatmap">${habitHeatmap("exercise", false)}</div>
        <div class="habit-stats">
          <div>
            <div class="stat-value">0 days</div>
            <div class="stat-label">Current streak</div>
          </div>
          <div>
            <div class="stat-value">63%</div>
            <div class="stat-label">30-day completion</div>
          </div>
        </div>
      </article>

      <article class="habit-card">
        <div class="habit-card-top">
          <div class="habit-icon indie">${icons.phone}</div>
          <div class="titles">
            <h2>No social media before work</h2>
            <div class="row-sub"><span class="chip chip-indie"><span class="swatch"></span>Indie</span><span>Daily</span></div>
          </div>
          <div class="habit-card-actions">
            <div class="habit-check done" aria-label="Done today">${icons.check}</div>
            <button class="btn-icon-sm" type="button" aria-label="Habit menu">${icons.more}</button>
          </div>
        </div>
        <div class="heatmap-label">Last 15 weeks</div>
        <div class="habit-heat" aria-label="No social media heatmap">${habitHeatmap("nosocial", true)}</div>
        <div class="habit-stats">
          <div>
            <div class="stat-value">5 days</div>
            <div class="stat-label">Current streak</div>
          </div>
          <div>
            <div class="stat-value">53%</div>
            <div class="stat-label">30-day completion</div>
          </div>
        </div>
      </article>
    </div>
  `,
});

pages["insights.html"] = page({
  title: "Insights",
  active: "insights",
  crumb: "Insights / Last 7 days",
  body: `
    <div class="page-head">
      <div>
        <h1>Insights</h1>
        <p class="lede">See how your daily effort compounds.</p>
      </div>
      <div class="page-head-actions">
        <div class="segmented">
          <button type="button">Today</button>
          <button type="button" class="active">7 days</button>
          <button type="button">30 days</button>
        </div>
      </div>
    </div>

    <div class="insights-main">
      <div class="metric-grid cols-4">
        <div class="metric">
          <div class="metric-icon">${icons.clock}</div>
          <div class="label">Total focus</div>
          <div class="value">8h 0m</div>
          <div class="hint">14 recorded sessions</div>
        </div>
        <div class="metric">
          <div class="metric-icon">${icons.target}</div>
          <div class="label">Average focus</div>
          <div class="value">34m</div>
          <div class="hint">Per recorded session</div>
        </div>
        <div class="metric">
          <div class="metric-icon">${icons.clock}</div>
          <div class="label">Longest session</div>
          <div class="value">45m</div>
          <div class="hint">Tue · system design notes</div>
        </div>
        <div class="metric">
          <div class="metric-icon">${icons.check}</div>
          <div class="label">Tasks completed</div>
          <div class="value">9</div>
          <div class="hint">Plan rate 71%</div>
          <div class="spark" aria-hidden="true" title="Completion trend">
            <span style="height:35%"></span><span style="height:55%"></span><span style="height:40%"></span><span style="height:30%"></span><span style="height:70%"></span><span style="height:65%"></span><span class="on" style="height:80%"></span>
          </div>
        </div>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Focus time by day</h2>
          <span class="panel-meta">Minutes</span>
        </div>
        <div class="bars" aria-hidden="true">
          ${[
            ["Thu", 65, 54],
            ["Fri", 90, 75],
            ["Sat", 40, 33],
            ["Sun", 55, 46],
            ["Mon", 90, 75],
            ["Tue", 70, 58],
            ["Wed", 70, 58],
          ]
            .map(
              ([d, label, h], i) => `
            <div class="bar-col">
              <div class="val">${label}m</div>
              <div class="bar${i === 6 ? " peak" : ""}" style="height:${h}%"></div>
              <div class="day">${d}</div>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <div class="insights-bottom">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Time by area</h2>
            <div class="segmented">
              <button type="button" class="active">Area</button>
              <button type="button">Project</button>
            </div>
          </div>
          <div class="area-row">
            <div class="progress-meta"><span class="chip chip-career"><span class="swatch"></span>Career</span><span class="pct">5h 15m</span></div>
            <div class="progress area-career"><span style="width:66%"></span></div>
          </div>
          <div class="area-row">
            <div class="progress-meta"><span class="chip chip-indie"><span class="swatch"></span>Indie</span><span class="pct">2h 45m</span></div>
            <div class="progress area-indie"><span style="width:34%"></span></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Habit consistency</h2>
            <span class="panel-meta">61%</span>
          </div>
          <div class="consistency-row">
            <div class="top"><span>Read 20 minutes</span><span>73% · 3-day streak</span></div>
            <div class="progress"><span style="width:73%"></span></div>
          </div>
          <div class="consistency-row">
            <div class="top"><span>Exercise</span><span>63% · 0-day streak</span></div>
            <div class="progress"><span style="width:63%"></span></div>
          </div>
          <div class="consistency-row">
            <div class="top"><span>No social media before work</span><span>53% · 5-day streak</span></div>
            <div class="progress"><span style="width:53%"></span></div>
          </div>
          <p class="muted" style="font-size:var(--fs-sm);margin:8px 0 0">Individual habits: last 30 completed days.</p>
        </section>
      </div>
    </div>
  `,
});

pages["focus.html"] = page({
  title: "Focus",
  active: "today",
  crumb: "Focus / Session",
  body: `
    <div class="page-head">
      <div>
        <h1>Focus</h1>
        <p class="lede">One session at a time. History stays with the day.</p>
      </div>
      <div class="page-head-actions">
        <a class="btn btn-ghost btn-sm" href="today.html">← Today</a>
      </div>
    </div>

    <div class="focus-layout">
      <section class="focus-card timer-hero">
        <div class="focus-label">In progress</div>
        <div class="focus-time">18:42</div>
        <div class="focus-task">
          Define MVP requirements
          <span class="sub">Build Indie MVP · Indie</span>
        </div>
        <div class="timer-controls">
          <button class="btn-focus" type="button">End early</button>
          <button class="btn btn-ghost" type="button">Discard</button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Today’s sessions</h2>
          <span class="panel-meta">1h 10m</span>
        </div>
        <div class="list">
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Review weekly learning goals</div>
              <div class="row-sub">Completed · 25m · 09:14</div>
            </div>
          </div>
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Draft system design notes</div>
              <div class="row-sub">Ended early · 45m · 11:02</div>
            </div>
          </div>
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Define MVP requirements</div>
              <div class="row-sub" style="color:var(--green-mid)">In progress · started 16:12</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
});

pages["review.html"] = page({
  title: "Daily review",
  active: "today",
  crumb: "Review / Wed, Dec 24",
  body: `
    <div class="page-head">
      <div>
        <h1>Review</h1>
        <p class="lede">Close the day with a short reflection.</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Wed, Dec 24</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
        <a class="btn btn-ghost btn-sm" href="today.html">← Today</a>
      </div>
    </div>

    <div class="summary-cards">
      <div class="summary-card">
        <div class="label">Plan</div>
        <div class="value">2 / 5</div>
        <div class="hint">Tasks done today</div>
      </div>
      <div class="summary-card">
        <div class="label">Focus</div>
        <div class="value">1h 10m</div>
        <div class="hint">2 sessions</div>
      </div>
      <div class="summary-card">
        <div class="label">Habits</div>
        <div class="value">2 / 3</div>
        <div class="hint">Checked in</div>
      </div>
    </div>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Reflection</h2></div>
        <div class="field">
          <label>Energy</label>
          <div class="energy">
            <button type="button">1</button>
            <button type="button">2</button>
            <button type="button">3</button>
            <button type="button" class="active">4</button>
            <button type="button">5</button>
          </div>
        </div>
        <div class="field">
          <label for="well">What went well</label>
          <textarea class="textarea" id="well">Protected a morning reading block and locked MVP scope for the indie build.</textarea>
        </div>
        <div class="field">
          <label for="improve">Improve tomorrow</label>
          <textarea class="textarea" id="improve">Get the gym session on the calendar before lunch. Keep social media closed until deep work starts.</textarea>
        </div>
        <button class="btn btn-primary" type="button">Save</button>
      </section>

      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Activity</h2></div>
        <div class="section-label"><span>Completed</span></div>
        <div class="list">
          <div class="list-row"><div class="row-body"><div class="row-title">Review weekly learning goals</div><div class="row-sub">09:40</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Capture idea for Sunday vlog</div><div class="row-sub">14:10</div></div></div>
        </div>
        <div class="section-label" style="margin-top:var(--space-3)"><span>Still open</span></div>
        <div class="list">
          <div class="list-row"><div class="row-body"><div class="row-title">Define MVP requirements</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Outline promotion narrative</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Draft system design notes</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Book gym session</div><div class="row-sub"><span class="badge badge-overdue">Overdue</span></div></div></div>
        </div>
      </section>
    </div>
  `,
});

pages["settings.html"] = page({
  title: "Settings",
  active: "today",
  crumb: "Settings",
  body: `
    <div class="page-head">
      <div>
        <h1>Settings</h1>
        <p class="lede">Server connection, notifications, and data export.</p>
      </div>
      <div class="page-head-actions">
        <a class="btn btn-ghost btn-sm" href="today.html">← Today</a>
      </div>
    </div>
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Server</h2></div>
        <div class="list">
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">mehub.local:8787</div>
              <div class="row-sub mono">Reachable on this network</div>
            </div>
            <span class="status-chip">Connected</span>
          </div>
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Focus notifications</div>
              <div class="row-sub">Alert when a session ends</div>
            </div>
            <button class="btn btn-outline btn-sm" type="button">Enable</button>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Export</h2></div>
        <p class="secondary" style="font-size:var(--fs-md);margin-bottom:var(--space-4)">Download a JSON file of all your data.</p>
        <button class="btn btn-primary" type="button">Export data</button>
      </section>
    </div>
  `,
});

pages["today-phone.html"] = page({
  title: "Today (phone)",
  active: "today",
  phone: true,
  bottom: "today",
  body: `
    <div class="page-head" style="margin-bottom:10px">
      <div>
        <h1>Today</h1>
        <p class="lede">2/5 · 1h 10m · 2/3</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Dec 24</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
      </div>
    </div>

    <div class="stack" style="gap:10px">
      <section class="focus-card" style="min-height:148px;padding:16px">
        <div class="focus-label">Focus session</div>
        <div class="focus-task">Define MVP requirements</div>
        <div class="focus-time" style="font-size:2rem;margin-top:12px">25:00</div>
        <div class="focus-actions" style="padding-top:12px">
          <a class="btn-focus" href="focus-phone.html">Start focus</a>
          <button class="focus-select" type="button">25 min</button>
        </div>
      </section>

      <section class="panel" style="padding:14px">
        <div class="panel-head" style="margin-bottom:8px">
          <h2 class="panel-title">Tasks <span class="count-pill">5</span></h2>
        </div>
        <div class="list">
          <div class="list-row" style="padding:8px 2px">
            <button class="check" type="button"></button>
            <div class="row-body">
              <div class="row-title">Define MVP requirements</div>
              <div class="row-sub">${meta("Build Indie MVP", C.indie, "Today")}<span class="badge badge-high">High</span></div>
            </div>
          </div>
          <div class="list-row" style="padding:8px 2px">
            <button class="check" type="button"></button>
            <div class="row-body">
              <div class="row-title">Outline promotion narrative</div>
              <div class="row-sub">${meta("Ship promotion packet", C.career, "Planned")}</div>
            </div>
          </div>
          <div class="list-row" style="padding:8px 2px">
            <button class="check" type="button"></button>
            <div class="row-body">
              <div class="row-title">Draft system design notes</div>
              <div class="row-sub">${meta("Master System Design", C.career, "Today")}</div>
            </div>
          </div>
          <div class="list-row" style="padding:8px 2px">
            <div class="check done">${icons.check}</div>
            <div class="row-body">
              <div class="row-title done">Review weekly learning goals</div>
              <div class="row-sub">${meta("Master System Design", C.career, "Today")}</div>
            </div>
          </div>
          <div class="list-row" style="padding:8px 2px">
            <div class="check done">${icons.check}</div>
            <div class="row-body">
              <div class="row-title done">Capture idea for Sunday vlog</div>
              <div class="row-sub">${meta("Sunday vlog series", C.indie, "Today")}</div>
            </div>
          </div>
        </div>
        <div class="section-label"><span>Overdue</span></div>
        <div class="list">
          <div class="list-row" style="padding:8px 2px">
            <button class="check" type="button"></button>
            <div class="row-body">
              <div class="row-title">Book gym session</div>
              <div class="row-sub">${meta("Base building", C.health, "Dec 22")}<span class="badge badge-overdue">Overdue</span></div>
            </div>
          </div>
        </div>
        <button class="link-add" type="button">Show more</button>
      </section>

      <section class="panel" style="padding:14px">
        <div class="panel-head" style="margin-bottom:6px"><h2 class="panel-title">Habits</h2><span class="panel-meta">2/3</span></div>
        <div class="list">
          <div class="list-row" style="padding:8px 2px"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Read 20 minutes</div></div></div>
          <div class="list-row" style="padding:8px 2px"><button class="check" type="button"></button><div class="row-body"><div class="row-title">Exercise</div></div></div>
          <div class="list-row" style="padding:8px 2px"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">No social before work</div></div></div>
        </div>
      </section>

      <section class="panel reflect-card" style="padding:14px">
        <div>
          <h2 class="panel-title">Daily reflection</h2>
          <p>Close the day.</p>
        </div>
        <a class="btn btn-outline btn-sm" href="review.html">Reflect</a>
      </section>
    </div>
  `,
});

pages["focus-phone.html"] = page({
  title: "Focus (phone)",
  active: "today",
  phone: true,
  bottom: "today",
  body: `
    <div class="page-head">
      <div>
        <h1>Focus</h1>
        <p class="lede">In progress</p>
      </div>
      <div class="page-head-actions">
        <a class="btn btn-ghost btn-sm" href="today-phone.html">← Today</a>
      </div>
    </div>
    <section class="focus-card timer-hero" style="min-height:320px">
      <div class="focus-label">Build Indie MVP</div>
      <div class="focus-time" style="font-size:3rem">18:42</div>
      <div class="focus-task">
        Define MVP requirements
        <span class="sub">of 25:00</span>
      </div>
      <div class="timer-controls">
        <button class="btn-focus" type="button">End early</button>
        <button class="btn btn-ghost" type="button">Discard</button>
      </div>
    </section>
    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2 class="panel-title">Today</h2><span class="panel-meta">1h 10m</span></div>
      <div class="list">
        <div class="list-row"><div class="row-body"><div class="row-title">Review weekly learning goals</div><div class="row-sub">25m</div></div></div>
        <div class="list-row"><div class="row-body"><div class="row-title">Draft system design notes</div><div class="row-sub">45m</div></div></div>
      </div>
    </section>
  `,
});

pages["index.html"] = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>MeHub phase 1 mockups</title>
  <link rel="stylesheet" href="assets/app.css" />
  <style>
    .index { max-width: 720px; margin: 0 auto; padding: 48px 24px; }
    .index h1 { font-size: 1.75rem; letter-spacing: -0.03em; margin-bottom: 8px; color: var(--green); }
    .index p { color: var(--text-secondary); margin-bottom: 24px; }
    .index ul { display: grid; gap: 8px; list-style: none; padding: 0; margin: 0; }
    .index a { display: flex; justify-content: space-between; padding: 14px 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: var(--text); font-weight: 600; }
    .index a:hover { border-color: var(--green-mid); background: var(--green-softer); }
    .index a span { color: var(--text-muted); font-weight: 500; font-size: 13px; }
  </style>
</head>
<body>
  <div class="index">
    <h1>MeHub · phase 1 mockups</h1>
    <p>Soft Sage product screens. Sample day: Wed Dec 24. Screenshots in <code>screenshots/</code>.</p>
    <ul>
      <li><a href="today.html">Today <span>desktop</span></a></li>
      <li><a href="goals.html">Goals <span>desktop</span></a></li>
      <li><a href="tasks.html">Tasks <span>desktop</span></a></li>
      <li><a href="habits.html">Habits <span>desktop</span></a></li>
      <li><a href="insights.html">Insights <span>desktop</span></a></li>
      <li><a href="focus.html">Focus <span>desktop · secondary</span></a></li>
      <li><a href="review.html">Review <span>desktop · secondary</span></a></li>
      <li><a href="settings.html">Settings <span>desktop · secondary</span></a></li>
      <li><a href="today-phone.html">Today <span>phone</span></a></li>
      <li><a href="focus-phone.html">Focus <span>phone</span></a></li>
    </ul>
  </div>
</body>
</html>
`;

for (const [name, html] of Object.entries(pages)) {
  writeFileSync(join(root, name), html);
  console.log("wrote", name);
}

mkdirSync(join(root, "screenshots"), { recursive: true });
console.log("done", Object.keys(pages).length, "pages");
