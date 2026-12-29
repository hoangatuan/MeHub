# MeHub phase 1 — product design

Status: design specification for phase 1  
Companion: [PRD](../PRD-phase-1.md) · [Mockups](mockups/)

Information architecture, navigation, core flows, and per-feature UX for FR-01–FR-10. Does not restate PRD acceptance criteria. Visual direction: **Soft Sage** — light, softly green-tinted surfaces, white cards, forest-green primary. Mockup UI copy is product language only; implementation rules live here and in the PRD.

## Sample screenshots

| Screen | Desktop | Phone |
| --- | --- | --- |
| Today | ![Today](mockups/screenshots/today.png) | ![Today phone](mockups/screenshots/today-phone.png) |
| Goals | ![Goals](mockups/screenshots/goals.png) | — |
| Tasks | ![Tasks](mockups/screenshots/tasks.png) | — |
| Habits | ![Habits](mockups/screenshots/habits.png) | — |
| Insights | ![Insights](mockups/screenshots/insights.png) | — |
| Focus (secondary) | ![Focus](mockups/screenshots/focus.png) | ![Focus phone](mockups/screenshots/focus-phone.png) |
| Review (secondary) | ![Review](mockups/screenshots/review.png) | — |
| Settings (secondary) | ![Settings](mockups/screenshots/settings.png) | — |

Open HTML from [mockups/index.html](mockups/index.html). Regenerate with `node docs/design/mockups/generate.mjs`. Capture PNGs with `node docs/design/mockups/screenshot.mjs`.

Sample day across all screens: **Wed Dec 24** — plan 2/5, focus 1h 10m / 70m (2 sessions), habits 2/3. Areas: Career muted blue, Indie green, Health muted amber. Shared dataset is documented at the top of `mockups/generate.mjs`.

---

## 1. Information architecture

| Destination | Job | Owns |
| --- | --- | --- |
| **Today** | Execute this local calendar date | Summary metrics, overdue, plan, habits check-in, inline focus card, link to reflection |
| **Goals** | Direct long-term outcomes | Goal cards with nested projects and project progress |
| **Tasks** | Capture and organize work | Inbox, open / scheduled / completed / archived |
| **Habits** | Maintain daily behaviors | One card per habit with heatmap, streak, 30-day rate |
| **Insights** | Review trends | Range metrics for focus, tasks, habits (no composite score) |
| **Focus** (secondary) | Run one timed session | Active timer or start UI; today’s session history |
| **Review** (secondary) | Reflect on a day | Energy + notes; activity for that date |
| **Settings** (secondary) | Operate the install | Connection, notifications, JSON export |

**Hierarchy (optional parents):** Area → Goal → Project → Task; Habit may link an Area. Entities may exist without parents. Area color is the consistent chip everywhere.

**No top-level home for:** Areas alone, Projects alone, DayRecord (opened via date nav / Review). No user account or profile chrome (phase 1 has no accounts).

---

## 2. Navigation

### Desktop

Sidebar (primary five):

1. Today  
2. Goals  
3. Tasks (open-count badge)  
4. Habits  
5. Insights  

Also in sidebar: **Quick capture**, motto card, connection status, **Settings** gear.  
**Focus** opens from the Today focus card, Quick capture, or a task play control.  
**Review** opens from Today’s Reflect actions.  
No search control (out of scope). No personal name or avatar.

### Phone

Bottom nav (five): Today · Goals · Tasks · Habits · Insights. Quick capture and Settings stay in the top bar. Focus/Review remain secondary routes.

### Global Quick capture

New task · New habit · New goal · Start focus. Task capture is title-only; optional fields expand on demand. Starting focus while a session is active opens Focus with end/discard.

---

## 3. Core user flows

```mermaid
flowchart LR
  Capture[Capture task] --> Inbox[Inbox]
  Inbox --> Assign[Assign project / deadline]
  Assign --> Plan[Add to Today plan]
  Due[Due today] --> Today[Today]
  Plan --> Today
  Today --> Focus[Focus session]
  Today --> Habit[Habit check-in]
  Today --> Review[Daily review]
  Focus --> Insights
  Habit --> Insights
  Review --> Insights
```

1. **Morning plan** — Today → clear overdue → work the plan → Focus / habits.  
2. **Fast capture** — Quick capture → title → Inbox.  
3. **Deep work** — Start Focus from Today or an open task → one session → history + Insights.  
4. **Habit loop** — Check on Today or Habits; past-day edits from habit detail menus.  
5. **Evening close** — Reflect from Today → optional reflection.  
6. **Lookback** — Insights → Today / 7d / 30d.

---

## 4. Feature UX (FR-01 – FR-10)

### FR-01 Areas

- **Where:** Goal/habit chips + Insights time-by-area.  
- **See / do:** Create/edit name, color, optional icon; archive (secondary menus).  
- **Empty / edge:** Goals without an area appear under “No area” / unscoped. Archived areas hidden from assign pickers; history keeps associations.

### FR-02 Goals

- **Where:** Goals — **card grid**; each goal nests its projects.  
- **See / do:** Create/edit via New goal / card menu; associate projects; **Mark achieved** in the goal menu (never inferred from tasks). Show project progress bars and task fractions only — no goal completion % and no numeric goal targets.  
- **Empty / edge:** Goal with zero projects is valid (“Add project”). Achieved/archived under History.

### FR-03 Projects

- **Where:** Nested blocks inside goal cards + task lists.  
- **See / do:** CRUD/status via menus; due date; tasks; progress = completed non-archived / total non-archived; explicit complete allowed with zero tasks.  
- **Empty / edge:** Zero tasks → show 0/N without a fake %. Archived project tasks remain in Tasks/Today until resolved.

### FR-04 Tasks

- **Where:** Tasks · Today plan · Goals project “Add task” · Focus start.  
- **See / do:** Title-only create; inbox = open + unassigned; list tabs for inbox/open/scheduled/completed/archived; assign; deadline; priority; complete/reopen/archive; add to plan; start focus. Completing a task does not end an active focus session. Secondary actions live in row menus.  
- **Empty / edge:** Empty inbox → capture CTA.

### FR-05 Today & daily planning

- **Where:** Today (primary); date prev/next for other days; Review for reflection.  
- **Layout:** Compact summary cards (plan / focus / habits) → **Today’s tasks** (filters, overdue section) → **Daily reflection** entry → right column **Focus session** card + **Daily habits**. No Goal progress panel and no Focus-this-week chart on Today.  
- **See / do:** Change date; add to plan; reorder planned items (row menu / grips as needed); start Focus on open tasks; check habits. Tasks that are both due and planned appear **once** (both badges).  
- **Empty / edge:** Empty plan → add CTA. Overdue never auto-reschedules. Incomplete manual items do not roll forward. Past days are historical.

### FR-06 Focus / Pomodoro

- **Where:** Inline Focus card on Today; Focus page for active session + history; phone Focus route.  
- **Active session UI:** Timer + task + End early / Discard + today’s history. **Hide** presets and start options while running.  
- **Idle UI:** presets (25/30/45) on the Focus card; link task/project or unassigned.  
- **Rules (doc only):** remaining time from persisted timestamps; discard excluded from metrics; one active session.  
- **Empty / edge:** Second start blocked until end/discard.

### FR-07 Habits

- **Where:** Today (today’s set) · Habits (one card per habit).  
- **See / do:** Check/uncheck; per-habit streak + 30-day rate; **15-week heatmap** on each habit card; past-day edits via habit menu.  
- **Empty / edge:** Future days not checkable. Unchecked today does not break streak. Archive keeps history.

### FR-08 Daily review & history

- **Where:** Opened from Today Reflect; not in primary nav.  
- **See / do:** Date nav; optional energy 1–5 + notes; activity list for the day.  
- **Empty / edge:** Activity without reflection still shows. Partial reflection allowed.

### FR-09 Insights

- **Where:** Insights only (not on Today).  
- **See / do:** Today / 7d / 30d; total focus, session count, average; focus-by-day chart; time by **Area | Project**; tasks completed; habit consistency per habit. No week-over-week delta copy. No composite score.  
- **Empty / edge:** Empty range → unavailable metrics (not fake 0%).

### FR-10 Persistence & export

- **Where:** Settings (sidebar gear).  
- **See / do:** Connection state; notification permission; Export data.  
- **Empty / edge:** No import/restore UI.

---

## 5. Design tokens (Soft Sage)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f4f7f5` | App background |
| `--surface` | `#ffffff` | Cards / sidebar |
| `--border` | `#e2e8e4` | 1px borders |
| `--text` / `--text-secondary` / `--text-muted` | `#15231c` / `#5a6b62` / `#84948b` | Hierarchy |
| `--green` / `--green-soft` | `#1b4332` / `#e8f2ec` | Primary + active states |
| `--radius-lg` | `14px` | Cards |
| Font | Manrope (+ system UI fallback) | IBM Plex Mono for timer digits |

Full CSS: [mockups/assets/tokens.css](mockups/assets/tokens.css).

---

## 6. Open decisions

1. **Phone More vs five-item bottom nav** — Phase 1 uses the same five destinations as desktop; Focus/Review stay secondary.  
2. **Active focus on phone** — Top-bar / Focus route only; no extra bottom mini-bar.  
3. **Goal card density** — Two-column grid as mocked; revisit if many goals.  
4. **Idle Focus start** — Prefer Today Focus card + Quick capture; full Focus page emphasizes active session + history.

---

## 7. Design principles applied

- **One job per screen** — Today executes; Insights analyzes; Review reflects.  
- **Progressive disclosure** — Quick capture; row/goal menus for secondary actions.  
- **Explicit vs calculated** — Goal achievement explicit; project progress calculated.  
- **Product voice** — UI never exposes implementation jargon; rules stay in this doc and the PRD.
