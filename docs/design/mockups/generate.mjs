#!/usr/bin/env node
/**
 * Generates static MeHub phase-1 mockup HTML from shared shell + page bodies.
 * Rerun: node docs/design/mockups/generate.mjs
 *
 * Sample day: Wed Dec 17, 2025. Keep counts/colors/times aligned across screens.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

const icons = {
  today: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  tasks: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  goals: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>`,
  habits: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/></svg>`,
  focus: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>`,
  insights: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>`,
  more: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  leaf: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path d="M5 19c2-6 8-10 14-12"/></svg>`,
  chevL: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevR: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>`,
  grip: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01"/></svg>`,
  review: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
};

const nav = [
  { id: "today", href: "today.html", label: "Today", icon: "today" },
  { id: "tasks", href: "tasks.html", label: "Tasks", icon: "tasks" },
  { id: "goals", href: "goals.html", label: "Goals", icon: "goals" },
  { id: "habits", href: "habits.html", label: "Habits", icon: "habits" },
  { id: "focus", href: "focus.html", label: "Focus", icon: "focus" },
  { id: "insights", href: "insights.html", label: "Insights", icon: "insights" },
  { id: "review", href: "review.html", label: "Review", icon: "review" },
];

function sidebar(active) {
  return `
    <aside class="sidebar" aria-label="Primary">
      <div class="brand">
        <div class="brand-mark">${icons.leaf}</div>
        <span>MeHub</span>
      </div>
      <nav class="nav">
        ${nav
          .map(
            (n) => `
          <a href="${n.href}" class="${n.id === active ? "active" : ""}">${icons[n.icon]}<span>${n.label}</span></a>`
          )
          .join("")}
        <div class="nav-section-label">App</div>
        <a href="settings.html" class="${active === "settings" ? "active" : ""}">${icons.settings}<span>Settings</span></a>
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-meta">mehub.local · connected</div>
      </div>
    </aside>`;
}

function timerChip() {
  return `<a class="timer-chip" href="focus.html" title="Open focus timer"><span class="pulse" aria-hidden="true"></span>${icons.focus}<span>18:42</span></a>`;
}

function topbar({
  greeting = "Good evening",
  sub = "Wed · Dec 17",
  quickOpen = false,
  showTimer = true,
} = {}) {
  return `
    <header class="topbar">
      <div class="greeting">${icons.moon}<span>${greeting}</span><span class="sub">${sub}</span></div>
      <div class="topbar-actions">
        ${showTimer ? timerChip() : ""}
        <div class="quick-add-wrap${quickOpen ? " open" : ""}">
          <button class="btn btn-primary" type="button">${icons.plus} Quick Add</button>
          <div class="quick-add-menu" role="menu">
            <button type="button">${icons.tasks} New task</button>
            <button type="button">${icons.habits} New habit</button>
            <button type="button">${icons.goals} New goal</button>
            <button type="button">${icons.focus} Start focus</button>
          </div>
        </div>
      </div>
    </header>`;
}

function bottomNav(active) {
  const items = [
    { id: "today", href: "today-phone.html", label: "Today", icon: "today" },
    { id: "tasks", href: "tasks.html", label: "Tasks", icon: "tasks" },
    { id: "goals", href: "goals.html", label: "Goals", icon: "goals" },
    { id: "habits", href: "habits.html", label: "Habits", icon: "habits" },
    { id: "more", href: "insights.html", label: "More", icon: "more" },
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

function page({ title, active, body, phone = false, topbarOpts = {}, bottom = null }) {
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
      ${topbar(topbarOpts)}
      <main class="content">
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
  return `<a class="btn btn-ghost btn-sm" href="focus.html">${icons.play} Focus</a>`;
}

/** Dec 2025 calendar heatmap: 5 weeks × 7 days, Mon-first, today = Wed Dec 17 */
function calendarHeatmap() {
  // Levels for Dec 1 (Mon) … Dec 17 (Wed) and blank future cells through Dec 28 week end
  // Week rows: Dec 1–7, 8–14, 15–21, 22–28, 29–31+pad
  const levels = [
    // week of Dec 1 (Mon)
    2, 3, 4, 3, 2, 1, 2,
    // Dec 8
    3, 4, 4, 2, 3, 1, 2,
    // Dec 15–17 then future
    4, 3, 4, 0, 0, 0, 0,
    // Dec 22–28 future
    0, 0, 0, 0, 0, 0, 0,
    // Dec 29–31 + pad
    0, 0, 0, -1, -1, -1, -1,
  ];
  const dow = ["", "M", "T", "W", "T", "F", "S", "S"];
  const weeks = ["", "1", "8", "15", "22", "29"];
  let cells = dow.map((d) => `<div class="dow">${d}</div>`).join("");
  for (let w = 0; w < 5; w++) {
    cells += `<div class="wk">${weeks[w + 1]}</div>`;
    for (let d = 0; d < 7; d++) {
      const i = w * 7 + d;
      const l = levels[i];
      if (l < 0) cells += `<div class="heat" style="visibility:hidden"></div>`;
      else if (i > 16) cells += `<div class="heat future" title="Upcoming"></div>`;
      else cells += `<div class="heat${l ? ` l${l}` : ""}" title="Dec ${i + 1}"></div>`;
    }
  }
  return `
    <div class="cal-heat" aria-label="December habit activity">${cells}</div>
    <div class="heat-legend">
      <span>Less</span>
      <div class="heat"></div><div class="heat l1"></div><div class="heat l2"></div><div class="heat l3"></div><div class="heat l4"></div>
      <span>More</span>
    </div>`;
}

const pages = {};

pages["today.html"] = page({
  title: "Today",
  active: "today",
  topbarOpts: { greeting: "Good evening", sub: "Wed · Dec 17" },
  body: `
    <div class="page-head">
      <div>
        <h1>Today</h1>
        <p class="lede">Clear the plan. Keep the streak.</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav" aria-label="Change date">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Wed, Dec 17</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
        <a class="btn btn-ghost btn-sm" href="review.html">Review</a>
      </div>
    </div>

    <div class="summary-line">
      <span><strong>3 / 5</strong> plan done</span>
      <span class="sep" aria-hidden="true"></span>
      <span><strong>1h 10m</strong> focused</span>
      <span class="sep" aria-hidden="true"></span>
      <span><strong>3 / 4</strong> habits</span>
    </div>

    <div class="today-layout">
      <div class="stack">
        <section class="overdue-banner">
          <div class="banner-head"><span>Overdue</span><span>1</span></div>
          <div class="list-row">
            <button class="check" type="button" aria-label="Complete"></button>
            <span class="dot dot-high" title="High"></span>
            <div class="row-body">
              <div class="row-title">Rewrite auth error paths</div>
              <div class="row-sub"><span class="badge badge-overdue">Dec 15</span><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
            </div>
            <div class="row-actions">
              <button class="btn btn-ghost btn-sm" type="button">Plan</button>
              <button class="btn btn-ghost btn-sm" type="button">Reschedule</button>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Plan</h2>
            <button class="btn btn-ghost btn-sm" type="button">${icons.plus} Add task</button>
          </div>

          <div class="section-label"><span>Due today</span></div>
          <div class="list">
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <span class="dot dot-high"></span>
              <div class="row-body">
                <div class="row-title done">Ship schema migrations</div>
                <div class="row-sub"><span class="badge badge-due">Due today</span><span class="badge badge-planned">Planned</span><span class="chip chip-career"><span class="swatch"></span>MeHub phase 1</span></div>
              </div>
            </div>
            <div class="list-row">
              <button class="check" type="button" aria-label="Complete"></button>
              <span class="dot dot-medium"></span>
              <div class="row-body">
                <div class="row-title">Draft API contracts for Today</div>
                <div class="row-sub"><span class="badge badge-due">Due today</span><span class="chip chip-career"><span class="swatch"></span>MeHub phase 1</span></div>
              </div>
              <div class="row-actions">${playBtn()}</div>
            </div>
          </div>

          <div class="section-label" style="margin-top: var(--space-3)"><span>Planned</span></div>
          <div class="list">
            <div class="list-row planned">
              <span class="drag-handle" aria-hidden="true">${icons.grip}</span>
              <div class="check done">${icons.check}</div>
              <span class="dot dot-medium"></span>
              <div class="row-body">
                <div class="row-title done">Outline system design notes</div>
                <div class="row-sub"><span class="badge badge-planned">Planned</span><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
              </div>
            </div>
            <div class="list-row planned">
              <span class="drag-handle" aria-hidden="true">${icons.grip}</span>
              <button class="check" type="button" aria-label="Complete"></button>
              <span class="dot dot-low"></span>
              <div class="row-body">
                <div class="row-title">Book physio follow-up</div>
                <div class="row-sub"><span class="badge badge-planned">Planned</span><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
              </div>
              <div class="row-actions">${playBtn()}</div>
            </div>
            <div class="list-row planned">
              <span class="drag-handle" aria-hidden="true">${icons.grip}</span>
              <div class="check done">${icons.check}</div>
              <span class="dot dot-medium"></span>
              <div class="row-body">
                <div class="row-title done">Review export JSON shape</div>
                <div class="row-sub"><span class="badge badge-planned">Planned</span><span class="chip chip-career"><span class="swatch"></span>MeHub phase 1</span></div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside class="stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Habits</h2>
            <a class="link-quiet" href="habits.html">All →</a>
          </div>
          <div class="list">
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Deep work block</div>
                <div class="row-sub"><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
              </div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Read 20 minutes</div>
                <div class="row-sub"><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
              </div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Stretch</div>
                <div class="row-sub"><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
              </div>
            </div>
            <div class="list-row">
              <button class="check" type="button" aria-label="Check Plan tomorrow"></button>
              <div class="row-body">
                <div class="row-title">Plan tomorrow</div>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>
  `,
});

pages["tasks.html"] = page({
  title: "Tasks",
  active: "tasks",
  body: `
    <div class="page-head">
      <div>
        <h1>Tasks</h1>
        <p class="lede">Capture fast. Organize when you’re ready.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" type="button">${icons.plus} New task</button>
      </div>
    </div>

    <div class="filters">
      <div class="tabs" role="tablist">
        <button class="tab active" type="button">Inbox · 4</button>
        <button class="tab" type="button">Open</button>
        <button class="tab" type="button">Scheduled</button>
        <button class="tab" type="button">Completed</button>
        <button class="tab" type="button">Archived</button>
      </div>
    </div>

    <div class="compose">
      <div class="compose-row">
        <input class="input" type="text" value="Capture: clarify deployment notes" aria-label="Task title" />
        <button class="btn btn-accent" type="button">Save</button>
        <button class="btn btn-ghost" type="button">Cancel</button>
      </div>
      <p class="muted" style="margin-top: 8px; font-size: var(--fs-sm)">Project, deadline, and priority stay hidden until you need them.</p>
    </div>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">Inbox</h2>
        <span class="panel-meta">No project yet</span>
      </div>
      <div class="list">
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <span class="dot dot-high"></span>
          <div class="row-body">
            <div class="row-title">Capture: clarify deployment notes</div>
            <div class="row-sub"><span class="muted">Just now</span></div>
          </div>
          <button class="btn btn-ghost btn-sm" type="button">Assign</button>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <span class="dot dot-medium"></span>
          <div class="row-body">
            <div class="row-title">Ask Maya about SQLite backup path</div>
            <div class="row-sub"><span class="muted">No deadline</span></div>
          </div>
          <button class="btn btn-ghost btn-sm" type="button">Assign</button>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <span class="dot dot-low"></span>
          <div class="row-body">
            <div class="row-title">Buy resistance bands</div>
          </div>
          <button class="btn btn-ghost btn-sm" type="button">Assign</button>
        </div>
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <div class="row-body">
            <div class="row-title">Email landlord about package room</div>
          </div>
          <button class="btn btn-ghost btn-sm" type="button">Assign</button>
        </div>
      </div>
    </section>
  `,
});

pages["goals.html"] = page({
  title: "Goals & projects",
  active: "goals",
  body: `
    <div class="page-head">
      <div>
        <h1>Goals</h1>
        <p class="lede">Outcomes and the projects that move them.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-ghost" type="button">${icons.plus} Area</button>
        <button class="btn btn-ghost" type="button">${icons.plus} Goal</button>
        <button class="btn btn-primary" type="button">${icons.plus} Project</button>
      </div>
    </div>

    <div class="filters">
      <div class="tabs">
        <button class="tab active" type="button">Active</button>
        <button class="tab" type="button">Paused</button>
        <button class="tab" type="button">History</button>
      </div>
    </div>

    <div class="split">
      <section class="panel side-list">
        <div class="panel-head"><h2 class="panel-title">Goals</h2></div>
        <div class="group-label"><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
        <div class="item active">
          <div class="t">Ship personal OS v1</div>
          <div class="s">Target Dec 31 · 2 projects</div>
        </div>
        <div class="group-label"><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
        <div class="item">
          <div class="t">Run a half marathon</div>
          <div class="s">Target Mar 15 · 1 project</div>
        </div>
        <div class="group-label"><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
        <div class="item">
          <div class="t">Read 24 books this year</div>
          <div class="s">11 finished · 1 project</div>
        </div>
        <div class="group-label">No area</div>
        <div class="item">
          <div class="t">Organize home office</div>
          <div class="s">No projects yet</div>
        </div>
      </section>

      <div class="stack">
        <section class="panel">
          <div class="detail-head">
            <div>
              <h2>Ship personal OS v1</h2>
              <p class="secondary" style="margin-top:6px;font-size:var(--fs-md)">Active · Dec 31 · <span class="chip chip-career"><span class="swatch"></span>Career</span></p>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">Mark achieved</button>
          </div>
          <p class="secondary" style="font-size:var(--fs-md);margin-bottom:var(--space-4)">A reliable daily loop for goals, focus, and review.</p>

          <div class="section-label"><span>Projects</span></div>
          <div class="goal-card">
            <div class="progress-meta">
              <div class="title">MeHub phase 1</div>
              <div class="pct">8 / 12 · 67%</div>
            </div>
            <div class="progress"><span style="width:67%"></span></div>
            <div class="row-sub" style="margin-top:8px"><span class="muted">Due Dec 31</span></div>
          </div>
          <div class="goal-card">
            <div class="progress-meta">
              <div class="title">Home server deploy</div>
              <div class="pct">2 / 5 · 40%</div>
            </div>
            <div class="progress"><span style="width:40%"></span></div>
            <div class="row-sub" style="margin-top:8px"><span class="muted">Due Jan 12</span></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">MeHub phase 1</h2>
            <button class="btn btn-ghost btn-sm" type="button">${icons.plus} Task</button>
          </div>
          <div class="list">
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body"><div class="row-title done">Ship schema migrations</div></div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body"><div class="row-title done">Review export JSON shape</div></div>
            </div>
            <div class="list-row">
              <button class="check" type="button"></button>
              <div class="row-body"><div class="row-title">Draft API contracts for Today</div></div>
              ${playBtn()}
            </div>
            <div class="list-row">
              <button class="check" type="button"></button>
              <div class="row-body"><div class="row-title">Wire habit log uniqueness</div></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
});

pages["focus.html"] = page({
  title: "Focus",
  active: "focus",
  topbarOpts: { showTimer: false },
  body: `
    <div class="page-head">
      <div>
        <h1>Focus</h1>
        <p class="lede">One session at a time.</p>
      </div>
    </div>

    <div class="two-col">
      <section class="panel timer-hero">
        <div class="ring" aria-hidden="true">
          <svg viewBox="0 0 220 220">
            <defs>
              <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#14b8a6"/>
              </linearGradient>
            </defs>
            <circle class="track" cx="110" cy="110" r="100"/>
            <circle class="fill" cx="110" cy="110" r="100"/>
          </svg>
          <div class="ring-center">
            <div class="time">18:42</div>
            <div class="label">of 25:00</div>
          </div>
        </div>
        <div class="timer-task">
          Draft API contracts for Today
          <span class="sub">MeHub phase 1 · Career</span>
        </div>
        <div class="timer-controls">
          <button class="btn btn-accent" type="button">End early</button>
          <button class="btn btn-ghost" type="button">Discard</button>
        </div>
      </section>

      <div class="stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Today</h2>
            <span class="panel-meta">1h 10m</span>
          </div>
          <div class="list">
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">Ship schema migrations</div>
                <div class="row-sub">Completed · 25m · 09:14</div>
              </div>
            </div>
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">Outline system design notes</div>
                <div class="row-sub">Ended early · 45m · 11:02</div>
              </div>
            </div>
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">Draft API contracts for Today</div>
                <div class="row-sub" style="color:var(--teal)">In progress · started 16:12</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
});

pages["habits.html"] = page({
  title: "Habits",
  active: "habits",
  body: `
    <div class="page-head">
      <div>
        <h1>Habits</h1>
        <p class="lede">Daily check-ins and consistency over time.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" type="button">${icons.plus} Habit</button>
      </div>
    </div>

    <div class="habit-detail-grid">
      <div class="stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Today · Dec 17</h2>
            <span class="panel-meta">3 / 4</span>
          </div>
          <div class="list">
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Deep work block</div>
                <div class="row-sub"><span class="chip chip-career"><span class="swatch"></span>Career</span><span>12-day streak · 86%</span></div>
              </div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Read 20 minutes</div>
                <div class="row-sub"><span class="chip chip-learning"><span class="swatch"></span>Learning</span><span>7-day streak · 79%</span></div>
              </div>
            </div>
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body">
                <div class="row-title done">Stretch</div>
                <div class="row-sub"><span class="chip chip-health"><span class="swatch"></span>Health</span><span>4-day streak · 71%</span></div>
              </div>
            </div>
            <div class="list-row">
              <button class="check" type="button"></button>
              <div class="row-body">
                <div class="row-title">Plan tomorrow</div>
                <div class="row-sub"><span class="muted">3-day streak · 64%</span></div>
              </div>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Deep work block</h2>
            <span class="panel-meta">This week</span>
          </div>
          <div class="mini-week" aria-label="Past week check-ins">
            <div class="mini-day"><span class="d">Th</span><div class="mark on"></div></div>
            <div class="mini-day"><span class="d">Fr</span><div class="mark on"></div></div>
            <div class="mini-day"><span class="d">Sa</span><div class="mark miss"></div></div>
            <div class="mini-day"><span class="d">Su</span><div class="mark on"></div></div>
            <div class="mini-day"><span class="d">Mo</span><div class="mark on"></div></div>
            <div class="mini-day"><span class="d">Tu</span><div class="mark on"></div></div>
            <div class="mini-day today"><span class="d">We</span><div class="mark on"></div></div>
          </div>
          <p class="muted" style="margin-top:var(--space-3);font-size:var(--fs-sm)">Past days can be checked or cleared.</p>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">December</h2>
          <span class="panel-meta">All habits</span>
        </div>
        ${calendarHeatmap()}
      </section>
    </div>
  `,
});

pages["review.html"] = page({
  title: "Daily review",
  active: "review",
  body: `
    <div class="page-head">
      <div>
        <h1>Review</h1>
        <p class="lede">Close the day with a short reflection.</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Wed, Dec 17</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
      </div>
    </div>

    <div class="summary-line">
      <span><strong>3 / 5</strong> plan done</span>
      <span class="sep" aria-hidden="true"></span>
      <span><strong>1h 10m</strong> focused</span>
      <span class="sep" aria-hidden="true"></span>
      <span><strong>3 / 4</strong> habits</span>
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
          <textarea class="textarea" id="well">Cleared the migration blockers before lunch. Deep work block held.</textarea>
        </div>
        <div class="field">
          <label for="improve">Improve tomorrow</label>
          <textarea class="textarea" id="improve">Protect a second focus block after standup. Finish Plan tomorrow earlier.</textarea>
        </div>
        <button class="btn btn-accent" type="button">Save</button>
      </section>

      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Activity</h2></div>
        <div class="section-label"><span>Completed</span></div>
        <div class="list">
          <div class="list-row"><div class="row-body"><div class="row-title">Ship schema migrations</div><div class="row-sub">09:40</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Outline system design notes</div><div class="row-sub">11:25</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Review export JSON shape</div><div class="row-sub">14:10</div></div></div>
        </div>
        <div class="section-label" style="margin-top:var(--space-3)"><span>Still open</span></div>
        <div class="list">
          <div class="list-row"><div class="row-body"><div class="row-title">Draft API contracts for Today</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Book physio follow-up</div></div></div>
        </div>
      </section>
    </div>
  `,
});

pages["insights.html"] = page({
  title: "Insights",
  active: "insights",
  body: `
    <div class="page-head">
      <div>
        <h1>Insights</h1>
        <p class="lede">How the last week went.</p>
      </div>
      <div class="page-head-actions">
        <div class="tabs">
          <button class="tab" type="button">Today</button>
          <button class="tab active" type="button">Last 7 days</button>
          <button class="tab" type="button">Last 30 days</button>
        </div>
      </div>
    </div>

    <div class="metric-grid" style="margin-bottom:var(--space-4)">
      <div class="metric">
        <div class="label">Focus time</div>
        <div class="value">8h 40m</div>
        <div class="hint">19 sessions · avg 27m</div>
      </div>
      <div class="metric">
        <div class="label">Longest session</div>
        <div class="value">45m</div>
        <div class="hint">Tue · system design notes</div>
      </div>
      <div class="metric">
        <div class="label">Tasks completed</div>
        <div class="value">24</div>
        <div class="hint">Plan rate 71%</div>
        <div class="spark" aria-hidden="true" title="Completion trend">
          <span style="height:35%"></span><span style="height:55%"></span><span style="height:40%"></span><span style="height:30%"></span><span style="height:70%"></span><span style="height:65%"></span><span class="on" style="height:80%"></span>
        </div>
      </div>
      <div class="metric">
        <div class="label">Habit consistency</div>
        <div class="value">78%</div>
        <div class="hint">Across 4 habits</div>
      </div>
    </div>

    <div class="insights-grid" style="margin-bottom:var(--space-4)">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Focus by day</h2>
          <span class="panel-meta">Hours</span>
        </div>
        <div class="bars" aria-hidden="true">
          ${[
            ["Th", 40, "1.0"],
            ["Fr", 55, "1.4"],
            ["Sa", 25, "0.6"],
            ["Su", 15, "0.4"],
            ["Mo", 70, "1.8"],
            ["Tu", 60, "1.5"],
            ["We", 85, "2.1"],
          ]
            .map(
              ([d, h, label], i) => `
            <div class="bar-col">
              <div class="val">${label}</div>
              <div class="bar${i === 6 ? " peak" : ""}" style="height:${h}%"></div>
              <div class="day">${d}</div>
            </div>`
            )
            .join("")}
        </div>
        <div class="chart-scale"><span>0h</span><span>1h</span><span>2h+</span></div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Time by</h2>
          <div class="tabs">
            <button class="tab active" type="button">Area</button>
            <button class="tab" type="button">Project</button>
          </div>
        </div>
        <div class="goal-card">
          <div class="progress-meta"><div class="title"><span class="chip chip-career"><span class="swatch"></span>Career</span></div><div class="pct">5h 20m</div></div>
          <div class="progress"><span style="width:62%"></span></div>
        </div>
        <div class="goal-card">
          <div class="progress-meta"><div class="title"><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div><div class="pct">2h 10m</div></div>
          <div class="progress"><span style="width:25%"></span></div>
        </div>
        <div class="goal-card">
          <div class="progress-meta"><div class="title"><span class="chip chip-health"><span class="swatch"></span>Health</span></div><div class="pct">40m</div></div>
          <div class="progress"><span style="width:8%"></span></div>
        </div>
        <div class="goal-card">
          <div class="progress-meta"><div class="title muted">Unassigned</div><div class="pct">30m</div></div>
          <div class="progress"><span style="width:5%;background:var(--border-strong)"></span></div>
        </div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">Habits</h2>
        <span class="panel-meta">Consistency & streaks</span>
      </div>
      <div class="list">
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">Deep work block</div>
            <div class="row-sub"><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
          </div>
          <span class="panel-meta">86% · 12-day streak</span>
        </div>
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">Read 20 minutes</div>
            <div class="row-sub"><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
          </div>
          <span class="panel-meta">79% · 7-day streak</span>
        </div>
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">Stretch</div>
            <div class="row-sub"><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
          </div>
          <span class="panel-meta">71% · 4-day streak</span>
        </div>
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">Plan tomorrow</div>
          </div>
          <span class="panel-meta">64% · 3-day streak</span>
        </div>
      </div>
    </section>
  `,
});

pages["settings.html"] = page({
  title: "Settings",
  active: "settings",
  body: `
    <div class="page-head">
      <div>
        <h1>Settings</h1>
        <p class="lede">Server connection and data export.</p>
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
            <span class="chip" style="color:var(--teal);border-color:rgba(20,184,166,.35)">Connected</span>
          </div>
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Focus notifications</div>
              <div class="row-sub">Alert when a session ends</div>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">Enable</button>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Export</h2></div>
        <p class="secondary" style="font-size:var(--fs-md);margin-bottom:var(--space-4)">Download a JSON file of all your data.</p>
        <button class="btn btn-accent" type="button">Export data</button>
      </section>
    </div>
  `,
});

pages["today-phone.html"] = page({
  title: "Today (phone)",
  active: "today",
  phone: true,
  bottom: "today",
  topbarOpts: { greeting: "Today", sub: "Dec 17" },
  body: `
    <div class="page-head">
      <div>
        <h1>Today</h1>
        <p class="lede">3 / 5 plan · 1h 10m · 3 / 4 habits</p>
      </div>
      <div class="page-head-actions">
        <div class="date-nav">
          <button class="btn btn-icon-sm" type="button" aria-label="Previous day">${icons.chevL}</button>
          <span class="date-label">Dec 17</span>
          <button class="btn btn-icon-sm" type="button" aria-label="Next day">${icons.chevR}</button>
        </div>
      </div>
    </div>

    <section class="overdue-banner" style="margin-bottom:var(--space-3)">
      <div class="banner-head"><span>Overdue</span><span>1</span></div>
      <div class="list-row">
        <button class="check" type="button"></button>
        <span class="dot dot-high"></span>
        <div class="row-body">
          <div class="row-title">Rewrite auth error paths</div>
          <div class="row-sub"><span class="badge badge-overdue">Dec 15</span></div>
        </div>
      </div>
    </section>

    <section class="panel" style="margin-bottom:var(--space-3)">
      <div class="panel-head"><h2 class="panel-title">Plan</h2></div>
      <div class="list">
        <div class="list-row">
          <div class="check done">${icons.check}</div>
          <span class="dot dot-high"></span>
          <div class="row-body">
            <div class="row-title done">Ship schema migrations</div>
            <div class="row-sub"><span class="badge badge-due">Due</span><span class="badge badge-planned">Planned</span></div>
          </div>
        </div>
        <div class="list-row">
          <button class="check" type="button"></button>
          <span class="dot dot-medium"></span>
          <div class="row-body">
            <div class="row-title">Draft API contracts for Today</div>
            <div class="row-sub"><span class="badge badge-due">Due</span></div>
          </div>
          ${playBtn()}
        </div>
        <div class="list-row planned">
          <span class="drag-handle">${icons.grip}</span>
          <button class="check" type="button"></button>
          <span class="dot dot-low"></span>
          <div class="row-body">
            <div class="row-title">Book physio follow-up</div>
            <div class="row-sub"><span class="badge badge-planned">Planned</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h2 class="panel-title">Habits</h2><span class="panel-meta">3/4</span></div>
      <div class="list">
        <div class="list-row"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Deep work block</div></div></div>
        <div class="list-row"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Read 20 minutes</div></div></div>
        <div class="list-row"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Stretch</div></div></div>
        <div class="list-row"><button class="check" type="button"></button><div class="row-body"><div class="row-title">Plan tomorrow</div></div></div>
      </div>
    </section>
  `,
});

pages["focus-phone.html"] = page({
  title: "Focus (phone)",
  active: "focus",
  phone: true,
  bottom: "more",
  topbarOpts: { greeting: "Focus", sub: "In progress", showTimer: false },
  body: `
    <section class="panel timer-hero" style="padding: var(--space-6) var(--space-3)">
      <div class="ring" style="width:180px;height:180px" aria-hidden="true">
        <svg viewBox="0 0 220 220">
          <defs>
            <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6366f1"/>
              <stop offset="100%" stop-color="#14b8a6"/>
            </linearGradient>
          </defs>
          <circle class="track" cx="110" cy="110" r="100"/>
          <circle class="fill" cx="110" cy="110" r="100"/>
        </svg>
        <div class="ring-center">
          <div class="time" style="font-size:2.25rem">18:42</div>
          <div class="label">of 25:00</div>
        </div>
      </div>
      <div class="timer-task">
        Draft API contracts for Today
        <span class="sub">MeHub phase 1 · Career</span>
      </div>
      <div class="timer-controls">
        <button class="btn btn-accent" type="button">End early</button>
        <button class="btn btn-ghost" type="button">Discard</button>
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
    .index h1 { font-size: 1.75rem; letter-spacing: -0.03em; margin-bottom: 8px; }
    .index p { color: var(--text-secondary); margin-bottom: 24px; }
    .index ul { display: grid; gap: 8px; }
    .index a { display: flex; justify-content: space-between; padding: 14px 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: var(--text); font-weight: 500; }
    .index a:hover { border-color: var(--teal); }
    .index a span { color: var(--text-muted); font-weight: 400; font-size: 13px; }
  </style>
</head>
<body>
  <div class="index">
    <h1>MeHub · phase 1 mockups</h1>
    <p>Dark Pro product screens. Sample day: Wed Dec 17. Screenshots in <code>screenshots/</code>.</p>
    <ul>
      <li><a href="today.html">Today <span>desktop</span></a></li>
      <li><a href="tasks.html">Tasks <span>desktop</span></a></li>
      <li><a href="goals.html">Goals <span>desktop</span></a></li>
      <li><a href="focus.html">Focus <span>desktop</span></a></li>
      <li><a href="habits.html">Habits <span>desktop</span></a></li>
      <li><a href="review.html">Review <span>desktop</span></a></li>
      <li><a href="insights.html">Insights <span>desktop</span></a></li>
      <li><a href="settings.html">Settings <span>desktop</span></a></li>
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
