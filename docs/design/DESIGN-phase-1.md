# MeHub phase 1 — product design

Status: design specification for phase 1  
Companion: [PRD](../PRD-phase-1.md) · [Mockups](mockups/) · style reference [Dark Pro](mockups/assets/style-reference-dark-pro.jpg)

This document defines information architecture, navigation, core flows, and per-feature UX for FR-01–FR-10. It does not restate PRD acceptance criteria. Visual direction: **Dark Pro** — dark, compact, professional, indigo + teal. Charts stay out of Today.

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

Open interactive HTML from [mockups/index.html](mockups/index.html). Regenerate pages with `node docs/design/mockups/generate.mjs`. Capture PNGs with `node docs/design/mockups/screenshot.mjs`.

---

## 1. Information architecture

Primary destinations map to jobs, not entities:

| Destination | Job | Owns |
| --- | --- | --- |
| **Today** | Execute this local calendar day | Due / overdue / planned tasks, habit check-ins, focus entry, day stats |
| **Tasks** | Capture and organize work | Inbox, open / scheduled / completed / archived lists |
| **Goals** | Direct long-term outcomes | Areas, goals, projects, project task lists |
| **Habits** | Maintain daily behaviors | Habit CRUD, check-in, streak, heatmap |
| **Focus** | Run one timed session | Active timer, presets, today’s session history |
| **Insights** | Review trends | Range metrics for focus, tasks, habits (no composite score) |
| **Daily review** | Reflect on a day | Energy + notes; derived activity for that date |
| **Settings** | Operate the install | Connection status, notifications permission, JSON export |

**Hierarchy (optional parents):** Area → Goal → Project → Task; Habit may link an Area. Entities may exist without parents. Area color/icon is the consistent label chip everywhere that area appears.

**What does not get a top-level home:** Areas alone (live under Goals), Projects alone (under Goals), DayRecord (opened from Today / Review / date picker).

---

## 2. Navigation

### Desktop

Left sidebar (always visible ≥900px; icon rail when narrower):

1. Today  
2. Tasks  
3. Goals  
4. Habits  
5. Focus  
6. Insights  
7. System: Settings, Daily review  

Top bar: contextual greeting + date · search affordance · **Quick Add** (global).

Active session: compact timer chip in the top bar (links to Focus) when a session is active — does not replace the Focus page.

### Phone

Bottom nav (five items max):

1. Today  
2. Tasks  
3. Goals  
4. Habits  
5. More → Insights, Focus, Daily review, Settings  

Quick Add remains in the top bar on every phone screen.

### Global Quick Add

Menu: New task · New habit · New goal · Start focus.  
Task capture is title-only by default; optional fields expand on demand. Starting focus while a session is active routes to Focus with an end/discard gate.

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

1. **Morning plan** — Open Today → clear Overdue (complete / reschedule / Plan today) → skim due + planned → optional add from Tasks → start Focus or check habits.  
2. **Fast capture** — Quick Add → task title → Save → appears in Inbox (and Today only if due/planned).  
3. **Deep work** — From Today or project task → Start focus → one session → end early / complete / discard → duration feeds Insights.  
4. **Habit loop** — Today or Habits → toggle check → streak/heatmap update; uncheck removes the log.  
5. **Evening close** — Daily review → optional energy + notes → confirm derived plan/focus/habits → next day starts empty of yesterday’s manual plan.  
6. **Weekly lookback** — Insights → Last 7 / 30 days → focus by day, time by area/project, plan completion, habit consistency.

---

## 4. Feature UX (FR-01 – FR-10)

### FR-01 Areas

- **Where:** Goals left rail + area chips on goals/projects/habits/insights.  
- **See / do:** Create/edit name, color, optional icon; archive; browse linked goals/projects/habits.  
- **Empty / edge:** No areas → Goals still works; chips omit area. Archived areas hidden from assign pickers, visible under “Archived areas”. History metrics keep the archived area’s recorded associations.

### FR-02 Goals

- **Where:** Goals primary list + detail panel.  
- **See / do:** Title required; description, area, target date optional; status active / paused / achieved / archived; associate projects; **Mark achieved** is an explicit action (never auto from task completion). Progress shown as associated **project** bars only — no goal % achievement.  
- **Empty / edge:** Goal with zero projects is valid. Achieved/archived live under History tab.

### FR-03 Projects

- **Where:** Under a goal (or unscoped list in Goals) + task subpanel.  
- **See / do:** CRUD/status; due date; task list; progress = completed non-archived / total non-archived; explicit complete allowed with zero tasks.  
- **Empty / edge:** Zero tasks → “No tasks · no progress” (not 0%). Archived project: tasks remain in Tasks/Today until resolved; focus history preserved.

### FR-04 Tasks

- **Where:** Tasks (lists) · Today (execution) · Goals project panel · Focus start source.  
- **See / do:** Title-only create; inbox = open + unassigned; assign project (leaves inbox); deadline; priority none/low/medium/high; complete/reopen/archive/restore; add to daily plan; start focus. Completing a task does not end an active focus session.  
- **Empty / edge:** Empty inbox shows capture CTA. Completed list keeps `completedAt` metadata. No recurrence/subtasks UI.

### FR-05 Today & daily planning

- **Where:** Today (current day) · Daily review / date navigation (history).  
- **See / do:** Sections — Overdue · Habits · Focus list (Due today + Planned). Stats: plan count, focus duration, habit check-ins — **no charts**. Add/remove/reorder manual plan items without changing deadlines. Deduplicate by task id when both due and planned. Completed plan items stay visible for the day.  
- **Empty / edge:** Empty plan → “Add from Tasks” CTA. Overdue never auto-reschedules. Past days are historical; changing a deadline later does not rewrite them. Incomplete manual items do not roll forward.

### FR-06 Focus / Pomodoro

- **Where:** Focus page · Start from Today/task · optional top-bar chip.  
- **See / do:** Presets 25/30/45 + custom; link task/project or unassigned; remaining time from persisted timestamps; end early; discard (excluded from metrics); history by day. Optional short break countdown never counts as focus.  
- **Empty / edge:** Second start blocked until end/discard. After refresh, remaining time reconciles from server. Notification denial does not break the timer. Expired sessions complete once on next load.

### FR-07 Habits

- **Where:** Today (today’s eligible set) · Habits (manage + heatmap).  
- **See / do:** Daily yes/no; optional area; check/uncheck eligible dates; streak, rate, contribution heatmap.  
- **Empty / edge:** No habits → CTA to create. Future / pre-start / post-archive dates not checkable. Unchecked **today** does not break streak. Archive keeps logs, stops obligations.

### FR-08 Daily review & history

- **Where:** Daily review route; date prev/next from Today.  
- **See / do:** Optional energy 1–5, went well, improve tomorrow; side panel of derived plan/focus/habits for that day.  
- **Empty / edge:** Day with activity but no reflection still shows metrics. Partial reflection allowed. Same-day reopen clears that day’s plan completion; later reopen does not erase prior-day snapshot.

### FR-09 Insights

- **Where:** Insights only (never Today).  
- **See / do:** Ranges today / 7d / 30d; focus totals, session stats, by-day bars, time by project/area (+ Unassigned); tasks completed; plan completion rate; habit consistency/streaks.  
- **Empty / edge:** Empty range → “No recorded activity” with unavailable metrics (not fake 0%). No composite productivity score, no AI copy.

### FR-10 Persistence & export

- **Where:** Settings.  
- **See / do:** Connection state to local server; notification permission; **Export data** → versioned JSON download; visible error if write/export fails.  
- **Empty / edge:** No import/restore UI. Offline client without server reachability shows a blocking connection error on mutating actions.

---

## 5. Design tokens (compact)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#09090b` | App background |
| `--surface` | `#111114` | Panels |
| `--border` | `#27272a` | 1px panel borders |
| `--text` / `--text-secondary` / `--text-muted` | `#fafafa` / `#a1a1aa` / `#71717a` | Hierarchy |
| `--indigo` | `#6366f1` | Primary / high priority / active nav |
| `--teal` | `#14b8a6` | Success, medium priority, CTAs |
| `--radius-xl` | `16px` | Panels |
| Font | Inter | UI; JetBrains Mono for times / kbd |
| Density | 4/8 spacing | Compact professional |

Area samples in mockups: Career indigo · Health teal · Learning violet — user-defined in product.

Full CSS: [mockups/assets/tokens.css](mockups/assets/tokens.css).

**Motion:** 120–180ms hover/focus; ring progress is state, not decoration. Respect `prefers-reduced-motion`.

**Icons:** SVG line icons only (no emoji as chrome). Icon search in UI UX Pro Max returned no matches for this set; Lucide-style strokes are used as the fallback.

---

## 6. Open decisions

1. **Daily review in sidebar vs only from Today** — Mockups expose both a System nav link and a Today “Review day” action. Prefer keeping the System link for phase 1 discoverability; can collapse to Today-only if dogfood shows unused.  
2. **Phone “More” contents order** — Insights first vs Focus first when a session is active. Recommendation: surface Focus at top of More when a session is active.  
3. **Goals default landing** — Area-first rail (as mocked) vs flat goal list with area filters. Area-first matches consistent color coding; revisit if users keep many unscoped goals.  
4. **Active focus chrome** — Top-bar chip only vs also a persistent bottom mini-bar on phone. Chip-only for phase 1 unless missed-session reports appear.  
5. **Search** — Affordance shown; full-text search across entities is not specified in the PRD. Treat as visual placeholder until scoped.

---

## 7. Design principles applied

- **One job per screen** — Today executes; Insights analyzes; Review reflects.  
- **Progressive disclosure** — Quick Add + collapsed optional fields; detail panels on demand.  
- **Explicit vs calculated** — Goal achievement explicit; project progress calculated; empty denominators shown as unavailable.  
- **Dark Pro fidelity** — Deep charcoal surfaces, indigo/teal accents, dense lists, no beige/flat marketing chrome.
