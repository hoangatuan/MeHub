# MeHub phase 1 — product design

Status: design specification for phase 1  
Companion: [PRD](../PRD-phase-1.md) · [Mockups](mockups/) · style reference [Dark Pro](mockups/assets/style-reference-dark-pro.jpg)

Information architecture, navigation, core flows, and per-feature UX for FR-01–FR-10. Does not restate PRD acceptance criteria. Visual direction: **Dark Pro** — dark, compact, professional, indigo + teal. Mockup UI copy is product language only; implementation rules live here and in the PRD.

## Sample screenshots

| Screen | Desktop | Phone |
| --- | --- | --- |
| Today | ![Today](mockups/screenshots/today.png) | ![Today phone](mockups/screenshots/today-phone.png) |
| Tasks / Inbox | ![Tasks](mockups/screenshots/tasks.png) | — |
| Goals & projects | ![Goals](mockups/screenshots/goals.png) | — |
| Focus | ![Focus](mockups/screenshots/focus.png) | ![Focus phone](mockups/screenshots/focus-phone.png) |
| Habits | ![Habits](mockups/screenshots/habits.png) | — |
| Daily review | ![Review](mockups/screenshots/review.png) | — |
| Insights | ![Insights](mockups/screenshots/insights.png) | — |

Open HTML from [mockups/index.html](mockups/index.html). Regenerate with `node docs/design/mockups/generate.mjs`. Capture PNGs with `node docs/design/mockups/screenshot.mjs`.

Sample day across all screens: **Wed Dec 17** — plan 3/5, focus 1h 10m (25m + 45m ended early + active 25m session at 18:42 remaining), habits 3/4. Areas: Career indigo, Health teal, Learning violet.

---

## 1. Information architecture

| Destination | Job | Owns |
| --- | --- | --- |
| **Today** | Execute this local calendar date | Overdue, plan (due + planned), habit check-ins, light day summary |
| **Tasks** | Capture and organize work | Inbox, open / scheduled / completed / archived |
| **Goals** | Direct long-term outcomes | Goal list (by area), detail, projects, project tasks |
| **Habits** | Maintain daily behaviors | Check-ins, per-habit rates/streaks, calendar heatmap, past-day edits |
| **Focus** | Run one timed session | Active timer or start UI; today’s session history |
| **Insights** | Review trends | Range metrics for focus, tasks, habits (no composite score) |
| **Review** | Reflect on a day | Energy + notes; activity for that date |
| **Settings** | Operate the install | Connection, notifications, JSON export |

**Hierarchy (optional parents):** Area → Goal → Project → Task; Habit may link an Area. Entities may exist without parents. Area color is the consistent chip everywhere.

**No top-level home for:** Areas alone, Projects alone, DayRecord (opened via date nav / Review).

---

## 2. Navigation

### Desktop

Sidebar:

1. Today  
2. Tasks  
3. Goals  
4. Habits  
5. Focus  
6. Insights  
7. Review  
8. Settings (under App)

Top bar: greeting + date · **active timer chip** (when a session is running; links to Focus) · **Quick Add**. No search control (out of scope). No user profile (no accounts).

### Phone

Bottom nav (five): Today · Tasks · Goals · Habits · More (Insights, Focus, Review, Settings). Quick Add and timer chip remain in the top bar.

### Global Quick Add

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

1. **Morning plan** — Today → clear overdue → work the Plan → Focus / habits.  
2. **Fast capture** — Quick Add → title → Inbox.  
3. **Deep work** — Start Focus from an open task → one session → history + Insights.  
4. **Habit loop** — Check on Today or Habits; edit past eligible days on Habits.  
5. **Evening close** — Review → optional reflection.  
6. **Lookback** — Insights → 7d / 30d.

---

## 4. Feature UX (FR-01 – FR-10)

### FR-01 Areas

- **Where:** Goal list group headers + chips on goals/projects/habits/insights.  
- **See / do:** Create/edit name, color, optional icon; archive.  
- **Empty / edge:** Goals without an area appear under “No area”. Archived areas hidden from assign pickers; history keeps associations.

### FR-02 Goals

- **Where:** Goals — left **goal list** grouped by area (including no area); right detail.  
- **See / do:** Select a goal; edit; associate projects; **Mark achieved** is an explicit control (never inferred from tasks). Show project progress bars only — no goal completion %.  
- **Empty / edge:** Goal with zero projects is valid (“No projects yet”). Achieved/archived under History.

### FR-03 Projects

- **Where:** Goal detail + project task panel.  
- **See / do:** CRUD/status; due date; tasks; progress = completed non-archived / total non-archived; explicit complete allowed with zero tasks.  
- **Empty / edge:** Zero tasks → omit a fake 0% (UI shows task counts when present). Archived project tasks remain in Tasks/Today until resolved.

### FR-04 Tasks

- **Where:** Tasks · Today plan · Goals project panel · Focus start.  
- **See / do:** Title-only create; inbox = open + unassigned; assign; deadline; priority; complete/reopen/archive; add to plan; start focus. Completing a task does not end an active focus session.  
- **Empty / edge:** Empty inbox → capture CTA.

### FR-05 Today & daily planning

- **Where:** Today (primary); date prev/next for other days; Review for reflection.  
- **Layout:** Light summary line (plan / focus / habits) → compact **Overdue** banner → primary **Plan** (Due today + Planned with drag handles) → secondary **Habits** column.  
- **See / do:** Change date; add to plan; reorder planned items; start Focus on open tasks; check habits. Tasks that are both due and planned appear **once** (both badges). No charts.  
- **Empty / edge:** Empty plan → add CTA. Overdue never auto-reschedules. Incomplete manual items do not roll forward. Past days are historical.

### FR-06 Focus / Pomodoro

- **Where:** Focus page; start from Today/task; top-bar chip while active.  
- **Active session UI:** Timer + task + End early / Discard + today’s history. **Hide** presets and start options while running.  
- **Idle UI (not mocked as primary):** presets 25/30/45 + custom; link task/project or unassigned.  
- **Rules (doc only):** remaining time from persisted timestamps; discard excluded from metrics; one active session.  
- **Empty / edge:** Second start blocked until end/discard.

### FR-07 Habits

- **Where:** Today (today’s set) · Habits (manage + detail).  
- **See / do:** Check/uncheck; per-habit rate + streak on each row; select a habit for past-week day toggles; December **calendar** heatmap (week rows, weekday labels, less→more legend) for aggregate activity.  
- **Empty / edge:** Future days not checkable. Unchecked today does not break streak. Archive keeps history.

### FR-08 Daily review & history

- **Where:** Review in primary nav; also linked from Today.  
- **See / do:** Date nav; optional energy 1–5 + notes; activity list for the day.  
- **Empty / edge:** Activity without reflection still shows. Partial reflection allowed.

### FR-09 Insights

- **Where:** Insights only.  
- **See / do:** Today / 7d / 30d; focus time, session count, average, longest; focus-by-day chart with hour labels; time by **Area | Project** toggle (+ Unassigned); tasks completed + plan rate + **completion trend** spark; per-habit consistency and streaks. No week-over-week delta copy. No composite score.  
- **Empty / edge:** Empty range → unavailable metrics (not fake 0%).

### FR-10 Persistence & export

- **Where:** Settings.  
- **See / do:** Connection state; notification permission; Export data.  
- **Empty / edge:** No import/restore UI.

---

## 5. Design tokens (compact)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#09090b` | App background |
| `--surface` | `#121216` | Panels |
| `--border` | `#2a2a32` | 1px borders |
| `--text` / `--text-secondary` / `--text-muted` | `#fafafa` / `#c4c4cc` / `#9b9ba6` | Hierarchy (muted raised for contrast) |
| `--indigo` / `--teal` | `#818cf8` / `#2dd4bf` | Accents |
| `--radius-xl` | `16px` | Panels |
| Font | Inter (+ system UI fallback) | JetBrains Mono for times |

Full CSS: [mockups/assets/tokens.css](mockups/assets/tokens.css).

---

## 6. Open decisions

1. **Phone More order when a session is active** — Recommend Focus first in More while the timer chip is visible.  
2. **Active focus on phone** — Top-bar chip only vs also a bottom mini-bar; chip-only for phase 1.  
3. **Goal list grouping** — By area (as mocked) vs flat list with area filter chips; revisit if many unscoped goals.  
4. **Idle Focus start layout** — Full-page presets vs modal from Quick Add / task row; not shown while a session runs.

---

## 7. Design principles applied

- **One job per screen** — Today executes; Insights analyzes; Review reflects.  
- **Progressive disclosure** — Quick Add; collapsed optional task fields; detail on selection.  
- **Explicit vs calculated** — Goal achievement explicit; project progress calculated.  
- **Product voice** — UI never exposes implementation jargon; rules stay in this doc and the PRD.
