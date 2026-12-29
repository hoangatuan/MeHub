#!/usr/bin/env node
/**
 * Generates static MeHub phase-1 mockup HTML from shared shell + page bodies.
 * Rerun: node docs/design/mockups/generate.mjs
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
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/></svg>`,
  more: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  leaf: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path d="M5 19c2-6 8-10 14-12"/></svg>`,
};

const nav = [
  { id: "today", href: "today.html", label: "Today", icon: "today" },
  { id: "tasks", href: "tasks.html", label: "Tasks", icon: "tasks" },
  { id: "goals", href: "goals.html", label: "Goals", icon: "goals" },
  { id: "habits", href: "habits.html", label: "Habits", icon: "habits" },
  { id: "focus", href: "focus.html", label: "Focus", icon: "focus" },
  { id: "insights", href: "insights.html", label: "Insights", icon: "insights" },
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
        <div class="nav-section-label">System</div>
        <a href="settings.html" class="${active === "settings" ? "active" : ""}">${icons.settings}<span>Settings</span></a>
        <a href="review.html" class="${active === "review" ? "active" : ""}">${icons.moon}<span>Daily review</span></a>
      </nav>
      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="avatar" aria-hidden="true">SC</div>
          <div class="meta">
            <div class="name">Sam Chen</div>
            <div class="plan">Local · single user</div>
          </div>
        </div>
      </div>
    </aside>`;
}

function topbar({ greeting = "Good evening", sub = "Wed · Dec 17", quickOpen = false } = {}) {
  return `
    <header class="topbar">
      <div class="greeting">${icons.moon}<span>${greeting}</span><span class="sub">${sub}</span></div>
      <div class="topbar-actions">
        <button class="icon-btn" type="button" aria-label="Search">${icons.search}</button>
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

const pages = {};

pages["today.html"] = page({
  title: "Today",
  active: "today",
  topbarOpts: { greeting: "Good evening", sub: "Wed · Dec 17" },
  body: `
    <div class="page-head">
      <div>
        <h1>Today</h1>
        <p class="lede">Execute the plan. Charts live in Insights.</p>
      </div>
      <div class="page-head-actions">
        <a class="btn btn-ghost btn-sm" href="review.html">Review day</a>
        <a class="btn btn-accent btn-sm" href="focus.html">${icons.play} Focus</a>
      </div>
    </div>

    <div class="stat-row" style="margin-bottom: var(--space-4)">
      <div class="stat">
        <div class="label">Plan</div>
        <div class="value">3 / 5</div>
        <div class="hint">tasks done</div>
      </div>
      <div class="stat">
        <div class="label">Focus</div>
        <div class="value">1h 10m</div>
        <div class="hint">2 sessions</div>
      </div>
      <div class="stat">
        <div class="label">Habits</div>
        <div class="value">3 / 4</div>
        <div class="hint">checked in</div>
      </div>
    </div>

    <div class="grid-today">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Overdue</h2>
          <span class="panel-meta">1 open</span>
        </div>
        <div class="list">
          <div class="list-row">
            <button class="check" type="button" aria-label="Complete"></button>
            <span class="dot dot-high" title="High"></span>
            <div class="row-body">
              <div class="row-title">Rewrite auth error paths</div>
              <div class="row-sub"><span class="badge badge-overdue">Overdue · Dec 15</span><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">Plan today</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Habits</h2>
          <a class="link-quiet" href="habits.html">All habits →</a>
        </div>
        <div class="list">
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <div class="row-body"><div class="row-title done">Deep work block</div></div>
            <span class="kbd">⌘1</span>
          </div>
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <div class="row-body"><div class="row-title done">Read 20 minutes</div></div>
            <span class="kbd">⌘2</span>
          </div>
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <div class="row-body"><div class="row-title done">Stretch</div></div>
            <span class="kbd">⌘3</span>
          </div>
          <div class="list-row">
            <button class="check" type="button" aria-label="Check Plan tomorrow"></button>
            <div class="row-body"><div class="row-title">Plan tomorrow</div></div>
            <span class="kbd">⌘4</span>
          </div>
        </div>
      </section>

      <section class="panel span-2">
        <div class="panel-head">
          <h2 class="panel-title">Focus list</h2>
          <button class="btn btn-ghost btn-sm" type="button">${icons.plus} Add to plan</button>
        </div>
        <div class="section-label"><span>Due today</span><span>auto</span></div>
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
            <a class="btn btn-ghost btn-sm" href="focus.html">Start</a>
          </div>
        </div>
        <div class="section-label" style="margin-top: var(--space-3)"><span>Planned</span><span>manual · due+planned deduped above</span></div>
        <div class="list">
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <span class="dot dot-medium"></span>
            <div class="row-body">
              <div class="row-title done">Outline system design notes</div>
              <div class="row-sub"><span class="badge badge-planned">Planned</span><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
            </div>
          </div>
          <div class="list-row">
            <button class="check" type="button" aria-label="Complete"></button>
            <span class="dot dot-low"></span>
            <div class="row-body">
              <div class="row-title">Book physio follow-up</div>
              <div class="row-sub"><span class="badge badge-planned">Planned</span><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
            </div>
          </div>
        </div>
      </section>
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
        <p class="lede">Inbox first. Capture with a title; details on demand.</p>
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

    <div class="compose open">
      <div class="compose-row">
        <input class="input" type="text" value="Capture: clarify deployment notes" aria-label="Task title" />
        <button class="btn btn-accent" type="button">Save</button>
        <button class="btn btn-ghost" type="button">Cancel</button>
      </div>
      <p class="muted" style="margin-top: 8px; font-size: var(--fs-sm)">Optional fields stay collapsed until you expand them.</p>
    </div>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">Inbox</h2>
        <span class="panel-meta">Open · no project</span>
      </div>
      <div class="list">
        <div class="list-row">
          <button class="check" type="button" aria-label="Complete"></button>
          <span class="dot dot-high"></span>
          <div class="row-body">
            <div class="row-title">Capture: clarify deployment notes</div>
            <div class="row-sub"><span class="muted">Created just now</span></div>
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
        <h1>Goals & projects</h1>
        <p class="lede">Direction and initiatives. Goal achievement is explicit — not inferred from tasks.</p>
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
        <button class="tab" type="button">Achieved / history</button>
      </div>
    </div>

    <div class="split">
      <section class="panel side-list">
        <div class="panel-head"><h2 class="panel-title">Areas</h2></div>
        <div class="item active">
          <div class="t"><span class="chip chip-career"><span class="swatch"></span>Career</span></div>
          <div class="s">2 goals · 3 projects</div>
        </div>
        <div class="item">
          <div class="t"><span class="chip chip-health"><span class="swatch"></span>Health</span></div>
          <div class="s">1 goal · 1 project</div>
        </div>
        <div class="item">
          <div class="t"><span class="chip chip-learning"><span class="swatch"></span>Learning</span></div>
          <div class="s">1 goal · 2 projects</div>
        </div>
        <div class="item muted" style="margin-top: 8px">
          <div class="t">Archived areas</div>
          <div class="s">Hidden from new assignments</div>
        </div>
      </section>

      <div class="stack">
        <section class="panel">
          <div class="detail-head">
            <div>
              <h2>Ship personal OS v1</h2>
              <p class="secondary" style="margin-top:6px;font-size:var(--fs-md)">Active · target Dec 31 · Career</p>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">Mark achieved</button>
          </div>
          <p class="muted" style="font-size:var(--fs-md);margin-bottom:var(--space-4)">A reliable daily loop for goals, focus, and review. Achievement is marked by you when the outcome is met.</p>

          <div class="section-label"><span>Projects</span><span>progress calculated</span></div>
          <div class="goal-card">
            <div class="progress-meta">
              <div class="title">MeHub phase 1</div>
              <div class="pct">8 / 12 · 67%</div>
            </div>
            <div class="progress"><span style="width:67%"></span></div>
            <div class="row-sub" style="margin-top:8px"><span class="chip chip-career"><span class="swatch"></span>Career</span><span class="muted">Due Dec 31</span></div>
          </div>
          <div class="goal-card">
            <div class="progress-meta">
              <div class="title">Home server deploy</div>
              <div class="pct">2 / 5 · 40%</div>
            </div>
            <div class="progress"><span style="width:40%"></span></div>
          </div>
          <div class="goal-card">
            <div class="progress-meta">
              <div class="title">Empty research spike</div>
              <div class="pct muted">No tasks · no progress</div>
            </div>
            <div class="progress"><span style="width:0%"></span></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Project tasks · MeHub phase 1</h2>
            <button class="btn btn-ghost btn-sm" type="button">${icons.plus} Task</button>
          </div>
          <div class="list">
            <div class="list-row">
              <div class="check done">${icons.check}</div>
              <div class="row-body"><div class="row-title done">Ship schema migrations</div></div>
            </div>
            <div class="list-row">
              <button class="check" type="button"></button>
              <div class="row-body"><div class="row-title">Draft API contracts for Today</div></div>
              <a class="btn btn-ghost btn-sm" href="focus.html">Focus</a>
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
  body: `
    <div class="page-head">
      <div>
        <h1>Focus</h1>
        <p class="lede">One active session. Remaining time comes from server timestamps.</p>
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
        <div class="preset-row">
          <button class="preset active" type="button">25m</button>
          <button class="preset" type="button">30m</button>
          <button class="preset" type="button">45m</button>
          <button class="preset" type="button">Custom</button>
        </div>
        <div class="timer-controls">
          <button class="btn btn-accent" type="button">End early</button>
          <button class="btn btn-ghost" type="button">Discard</button>
        </div>
      </section>

      <div class="stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Today’s sessions</h2>
            <span class="panel-meta">1h 10m recorded</span>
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
                <div class="row-sub">Ended early · 20m · 11:02</div>
              </div>
            </div>
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">Draft API contracts for Today</div>
                <div class="row-sub" style="color:var(--teal)">Active · started 16:12</div>
              </div>
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Start options</h2></div>
          <p class="secondary" style="font-size:var(--fs-md);margin-bottom:var(--space-3)">Link a task, a project, or start unassigned. Only one session at a time.</p>
          <div class="row-gap">
            <button class="btn btn-primary" type="button" style="justify-content:flex-start">From selected task</button>
            <button class="btn btn-ghost" type="button" style="justify-content:flex-start;border:1px solid var(--border)">Unassigned focus</button>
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
        <p class="lede">Daily yes/no check-ins. Today does not break a streak until the day ends.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" type="button">${icons.plus} Habit</button>
      </div>
    </div>

    <div class="two-col">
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
              <div class="row-sub"><span class="chip chip-career"><span class="swatch"></span>Career</span><span>Streak 12</span></div>
            </div>
          </div>
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <div class="row-body">
              <div class="row-title done">Read 20 minutes</div>
              <div class="row-sub"><span class="chip chip-learning"><span class="swatch"></span>Learning</span><span>Streak 7</span></div>
            </div>
          </div>
          <div class="list-row">
            <div class="check done">${icons.check}</div>
            <div class="row-body">
              <div class="row-title done">Stretch</div>
              <div class="row-sub"><span class="chip chip-health"><span class="swatch"></span>Health</span><span>Streak 4</span></div>
            </div>
          </div>
          <div class="list-row">
            <button class="check" type="button"></button>
            <div class="row-body">
              <div class="row-title">Plan tomorrow</div>
              <div class="row-sub"><span class="muted">Not yet · still eligible</span></div>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Consistency · last 14 days</h2>
          <span class="panel-meta">78%</span>
        </div>
        <div class="heatmap" aria-label="Habit heatmap">
          ${Array.from({ length: 56 }, (_, i) => {
            const levels = [0, 1, 2, 3, 4, 2, 3, 4, 1, 0, 3, 4, 4, 2, 3, 4, 1, 2, 4, 3, 2, 4, 4, 3, 1, 0, 2, 4, 3, 4, 2, 3, 4, 4, 1, 2, 3, 4, 2, 4, 3, 4, 4, 2, 1, 3, 4, 4, 2, 3, 4, 1, 2, 3, 4, 3];
            const l = levels[i % levels.length];
            return `<div class="heat${l ? ` l${l}` : ""}" title="Day cell"></div>`;
          }).join("")}
        </div>
        <p class="muted" style="margin-top:var(--space-3);font-size:var(--fs-sm)">Contribution grid aggregates eligible habit-days. Archived habits keep history but stop new obligations.</p>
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
        <h1>Daily review</h1>
        <p class="lede">Reflect on Dec 17. Activity is derived; reflection fields are optional.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-ghost btn-sm" type="button">← Dec 16</button>
        <button class="btn btn-ghost btn-sm" type="button">Dec 18 →</button>
      </div>
    </div>

    <div class="stat-row" style="margin-bottom:var(--space-4)">
      <div class="stat"><div class="label">Plan</div><div class="value">3 / 5</div><div class="hint">completed on plan</div></div>
      <div class="stat"><div class="label">Focus</div><div class="value">1h 10m</div><div class="hint">2 ended sessions</div></div>
      <div class="stat"><div class="label">Habits</div><div class="value">3 / 4</div><div class="hint">eligible today</div></div>
    </div>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Reflection</h2><span class="panel-meta">optional</span></div>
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
          <textarea class="textarea" id="improve">Protect a second focus block after standup. Finish Plan tomorrow habit earlier.</textarea>
        </div>
        <button class="btn btn-accent" type="button">Save reflection</button>
      </section>

      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Recorded activity</h2></div>
        <div class="section-label"><span>Completed on plan</span></div>
        <div class="list">
          <div class="list-row"><div class="row-body"><div class="row-title">Ship schema migrations</div><div class="row-sub">09:40</div></div></div>
          <div class="list-row"><div class="row-body"><div class="row-title">Outline system design notes</div><div class="row-sub">11:25</div></div></div>
        </div>
        <div class="section-label" style="margin-top:var(--space-3)"><span>Still open on plan</span></div>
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
        <p class="lede">Derived from persisted activity. No composite score.</p>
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
        <div class="delta">↑ 12% vs prior 7d</div>
      </div>
      <div class="metric">
        <div class="label">Sessions</div>
        <div class="value">19</div>
        <div class="delta flat">avg 27m</div>
      </div>
      <div class="metric">
        <div class="label">Tasks done</div>
        <div class="value">24</div>
        <div class="delta">plan rate 71%</div>
      </div>
      <div class="metric">
        <div class="label">Habit consistency</div>
        <div class="value">78%</div>
        <div class="delta flat">ended eligible days</div>
      </div>
    </div>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Focus by day</h2>
          <span class="panel-meta">longest 45m</span>
        </div>
        <div class="bars" aria-hidden="true">
          ${[
            ["Th", 40],
            ["Fr", 55],
            ["Sa", 25],
            ["Su", 15],
            ["Mo", 70],
            ["Tu", 60],
            ["We", 85],
          ]
            .map(
              ([d, h], i) => `
            <div class="bar-col">
              <div class="bar${i === 6 ? " peak" : ""}" style="height:${h}%"></div>
              <div class="day">${d}</div>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Time by area</h2></div>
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
  `,
});

pages["settings.html"] = page({
  title: "Settings",
  active: "settings",
  body: `
    <div class="page-head">
      <div>
        <h1>Settings</h1>
        <p class="lede">Local server is the source of truth. Export is portability, not restore.</p>
      </div>
    </div>
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Persistence</h2></div>
        <div class="list">
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Server</div>
              <div class="row-sub mono">http://mehub.local:8787 · reachable</div>
            </div>
            <span class="chip" style="color:var(--teal);border-color:rgba(20,184,166,.35)">Connected</span>
          </div>
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">Notifications</div>
              <div class="row-sub">Browser cues when a focus session ends</div>
            </div>
            <button class="btn btn-ghost btn-sm" type="button">Enable</button>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2 class="panel-title">Export</h2></div>
        <p class="secondary" style="font-size:var(--fs-md);margin-bottom:var(--space-4)">Download a versioned JSON file of all entities, IDs, associations, and day keys.</p>
        <button class="btn btn-accent" type="button">Export data</button>
        <p class="muted" style="margin-top:var(--space-3);font-size:var(--fs-sm)">Import / restore UI is out of scope for phase 1.</p>
      </section>
    </div>
  `,
});

// Phone Today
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
        <p class="lede">3 of 5 plan · 1h 10m focus</p>
      </div>
      <a class="btn btn-accent btn-sm" href="focus.html">Focus</a>
    </div>
    <section class="panel" style="margin-bottom:var(--space-3)">
      <div class="panel-head"><h2 class="panel-title">Overdue</h2></div>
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
      <div class="panel-head"><h2 class="panel-title">Habits</h2><span class="panel-meta">3/4</span></div>
      <div class="list">
        <div class="list-row"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Deep work block</div></div></div>
        <div class="list-row"><div class="check done">${icons.check}</div><div class="row-body"><div class="row-title done">Read 20 minutes</div></div></div>
        <div class="list-row"><button class="check" type="button"></button><div class="row-body"><div class="row-title">Plan tomorrow</div></div></div>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2 class="panel-title">Focus list</h2></div>
      <div class="list">
        <div class="list-row">
          <button class="check" type="button"></button>
          <span class="dot dot-medium"></span>
          <div class="row-body">
            <div class="row-title">Draft API contracts for Today</div>
            <div class="row-sub"><span class="badge badge-due">Due today</span></div>
          </div>
        </div>
        <div class="list-row">
          <button class="check" type="button"></button>
          <span class="dot dot-low"></span>
          <div class="row-body">
            <div class="row-title">Book physio follow-up</div>
            <div class="row-sub"><span class="badge badge-planned">Planned</span></div>
          </div>
        </div>
      </div>
    </section>
  `,
});

pages["focus-phone.html"] = page({
  title: "Focus (phone)",
  active: "focus",
  phone: true,
  bottom: "more",
  topbarOpts: { greeting: "Focus", sub: "18:42 left" },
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
        Draft API contracts
        <span class="sub">MeHub phase 1</span>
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
    <p>Dark Pro static HTML. Sample data is fictional. Screenshots live in <code>screenshots/</code>.</p>
    <ul>
      <li><a href="today.html">Today <span>desktop · execution</span></a></li>
      <li><a href="tasks.html">Tasks / Inbox <span>desktop</span></a></li>
      <li><a href="goals.html">Goals &amp; projects <span>desktop</span></a></li>
      <li><a href="focus.html">Focus timer <span>desktop</span></a></li>
      <li><a href="habits.html">Habits <span>desktop</span></a></li>
      <li><a href="review.html">Daily review <span>desktop</span></a></li>
      <li><a href="insights.html">Insights <span>desktop</span></a></li>
      <li><a href="settings.html">Settings / export <span>desktop</span></a></li>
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
