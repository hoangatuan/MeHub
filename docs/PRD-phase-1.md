# MeHub — Phase 1 product requirements

Status: Phase 1 specification  
Platform: Responsive web app (desktop and phone browser)  
Audience: Coding agent and product developer

## 1. Product objective

Build a personal productivity app that connects long-term direction to daily execution and measurable improvement.

Core loop: organize goals and projects → plan today → execute tasks and habits → record focus → reflect → review progress.

The first release is for a single user. Optimize for fast delivery, reliable data, low-friction daily use, and the ability to iterate based on real usage. Do not expand the scope without approval.

### User outcomes

- Understand active goals and progress across projects.
- See what needs to be done today without searching individual projects.
- Work on a specific task using a Pomodoro/focus timer.
- Track habit consistency and historical activity.
- Review daily performance and compare productivity over time.

## 2. Scope

### P0 — Required for phase 1

- Areas, goals, and projects.
- Task capture, organization, deadlines, priorities, completion, and inbox.
- Today: due tasks, overdue tasks, manually planned tasks, habit check-ins, focus entry points.
- Focus timer with persistent sessions and basic session history.
- Daily habits, history, heatmap, and consistency metrics.
- Daily plan history and short reflections.
- Insights for tasks, habits, and focus, including time by project/area.
- Local server persistence and basic data export.

### Out of scope — Do not implement in phase 1

AI, knowledge management, notes beyond entity descriptions and daily reflections, goal milestones, nested tasks, recurring tasks, custom habit schedules, numerical habits, calendar integration, time blocking, widgets, gamification, social/team features, accounts, multi-user access, cloud synchronization, and hosted multi-tenant backends.

A self-hosted Node server with SQLite on the owner's home machine **is in scope**. Clients must be able to reach that server (for example on the LAN or via private remote access such as Tailscale). The server does not need internet access to operate.

### Design note (brief)

Product name: **MeHub**. Visual direction: light Soft Sage — softly green-tinted background, white cards, forest-green primary. **Today** is for execution (summary metrics, plan, habits, inline focus, reflection entry). Charts and trend insights live only in Insights — keep Goal progress charts and Focus-this-week panels off Today. Primary navigation is five items: Today, Goals, Tasks, Habits, Insights; Focus, Review, and Settings are secondary. No user account or profile chrome. Do not treat detailed layouts, navigation chrome, or component specs as phase 1 requirements; keep the product focused on features and behavior. When implementing UI, follow this direction, [DESIGN-phase-1.md](design/DESIGN-phase-1.md), and the project agent design skills.

## 3. Domain terminology

| Entity | Meaning | Example |
| --- | --- | --- |
| Area | Ongoing responsibility or category of life | Career |
| Goal | Desired outcome | Become a Staff Engineer |
| Project | Defined initiative contributing to an outcome | Master System Design |
| Task | A discrete, actionable item | Study vector clocks |
| Habit | A behavior repeated every day | Read for 20 minutes |
| FocusSession | Recorded period of focused work | 25 minutes on vector clocks |
| DayRecord | Record of a calendar day and optional reflection | Today's review |
| DailyPlanItem | Association of a task with a date-specific plan | Study vector clocks today |
| HabitLog | Completion record for one habit on one date | Reading completed today |

Goals, projects, tasks, and habits may be created without assigning a parent. Do not require users to configure their entire hierarchy before using the app.

Goal achievement is not the same as completing project tasks. Project progress is calculated; goal achievement is explicitly controlled by the user.

## 4. Functional requirements

### FR-01 — Areas

- Create, view, edit, and archive areas with a name and optional color/icon.
- See associated goals, projects, and habits.
- Archived areas should not be offered for new assignments by default.
- Archiving must preserve historical data.

Acceptance:

- Creating an area makes it available for assignment immediately.
- Renaming an area updates displayed labels without breaking links.
- Archiving does not remove linked records or historical metrics.

### FR-02 — Goals

- Create, view, edit, archive, and update goal status.
- Required title; optional description, area, and target date.
- Statuses: active, achieved, paused, archived.
- Associate zero or more projects with a goal.
- See active goals, target dates, associated projects, and project progress.
- Mark a goal achieved explicitly; do not infer achievement from task completion.

Acceptance:

- A goal can exist with no projects.
- Completing every associated task does not automatically mark the goal achieved.
- Archived and achieved goals are retrievable from history.

### FR-03 — Projects

- Create, view, edit, archive, and update project status.
- Required title; optional description, goal, area, and due date.
- Statuses: active, completed, paused, archived.
- View and manage all tasks belonging to a project.
- Display completed and total task counts and calculated project progress.
- Allow explicit project completion even when no tasks were created.

Acceptance:

- Creating a task from a project associates the task with that project.
- Completing or reopening a task updates calculated project progress.
- Empty projects display no progress or zero completed tasks, without division by zero.
- Archiving preserves tasks and focus history. Open tasks in an archived project remain available in task lists and Today until resolved.

### FR-04 — Tasks

- Quickly create a task with only a title; all other properties optional.
- View, edit, complete, reopen, archive, and restore tasks.
- Support an optional project, description, calendar-date deadline, and priority (none, low, medium, high).
- Statuses: open, completed, archived.
- Keep a completion timestamp for completed tasks.
- Provide access to inbox (open, unassigned tasks), all open tasks, scheduled tasks, completed tasks, and archived tasks.
- Allow assigning tasks to projects, changing deadlines, and adding tasks to a daily plan.
- Allow starting a focus session from an open task.
- Completing a task must not automatically complete an active focus session.
- No recurrence or subtasks in phase 1.

Acceptance:

- A new task can be saved with only a title and appears in the inbox.
- Assigning a project removes the task from the inbox without changing its deadline.
- Completing a task sets completedAt and its local-date/time-zone metadata; reopening clears them.
- A task due today is automatically included in Today.
- Task changes persist through browser refresh and server restart.

### FR-05 — Today and daily planning

- Today is a derived, date-specific view of tasks, habits, focus activity, and reflection.
- Include open tasks due today and tasks explicitly selected for today's plan, regardless of deadline.
- Show open overdue tasks separately; allow completion, rescheduling, or adding them to the daily plan.
- Allow adding/removing manually planned tasks and changing their order without modifying their deadlines.
- Deduplicate tasks by ID when they are both due today and manually planned.
- Preserve completed items in today's plan so the user can review progress.
- Show today's completed task count, recorded focus duration, and habit completion.
- Provide access to a different calendar date to review its saved plan, task completions, focus sessions, habit logs, and reflection.
- Do not automatically roll incomplete manually planned tasks into the next day's plan. They remain open and can be planned again.
- Do not change an overdue task's deadline automatically.

Daily plan persistence:

- A DayRecord is created lazily when the user opens or records activity for a date.
- On the current day, synchronize open due-today tasks into DailyPlanItem records with an automatic inclusion flag. A manually added item has a manual inclusion flag. Both flags may be true.
- Synchronize when Today loads, when task deadlines/status change, and on local-date rollover while a client session is active.
- If a deadline changes away from today, remove the automatic flag; retain the item if it was explicitly planned or already completed that day.
- Removing a manually planned task clears only its manual flag; a task still due today remains included.
- A completed planned task retains its record for that day.
- Do not fabricate daily plans for past dates on which the user did not open or use the app.
- Past plans are historical; do not retroactively change membership due to subsequent deadline changes.

Acceptance:

- A task due next week can be planned for today without changing its due date.
- A task due today and manually planned appears once.
- A task due yesterday is shown as overdue until completed, archived, or rescheduled.
- Tomorrow starts a new plan while yesterday's recorded plan remains accessible.
- Changing a deadline after a day has ended does not rewrite that day's plan.

### FR-06 — Focus / Pomodoro

- Start a session linked to an optional task or project, or start an unassigned session.
- Presets: 25, 30, and 45 minutes; accept a positive custom duration.
- Permit only one active focus session at a time.
- Show remaining focus time and allow ending the session early.
- Record start, expected end, actual end, target duration, actual duration, association, and status.
- Persist the active session immediately on the server. Restore accurately after tab close, browser refresh, or reconnecting to the server.
- Derive remaining time from persisted timestamps; timer correctness must not depend on an active in-tab countdown alone.
- Browser notification support (where the Notification API is available and permission is granted): schedule or fire a completion cue when a session reaches its target end; cancel or reschedule as the session changes. If permission is denied, unsupported, or the tab is backgrounded in a way that blocks delivery, the timer and persistence still work. Do not require Service Worker push for phase 1.
- At the target end, mark the session completed and cap actual duration at target duration. Reconcile expired sessions on next client load or when the server observes the session past expected end.
- Ended-early sessions record the actual elapsed focus duration and count toward focus time.
- Allow explicit discard of an accidental session; discarded sessions do not contribute to metrics.
- Provide recorded session history by day and task/project.
- Breaks, if offered, are a separate optional countdown and must never count as focus. Pause/resume and interval automation are not required in phase 1.

Acceptance:

- A 25-minute session reopened after 10 minutes has approximately 15 minutes remaining.
- Reopening after the target end produces exactly one completed session.
- Stopping after 10 minutes records approximately 10 minutes, not the original target.
- Starting a new session while one is active requires ending/discarding the active one first.
- Task completion or notification denial does not corrupt the session.

### FR-07 — Habits

- Create, edit, and archive custom daily yes/no habits.
- Required title; optional area; start date defaults to today.
- List eligible habits for the selected date.
- Check or uncheck a habit for today or an eligible historical date.
- Do not permit future check-ins or check-ins before the habit starts or on/after its archive date.
- Use one log per habit per calendar date. The presence of a log means completed; removing it means not completed.
- Provide a contribution-style calendar heatmap, current streak, and completion rate.
- Preserve historical logs when archived; no further daily obligations after archiving.
- Today is not counted as a missed day before the day ends.

Acceptance:

- Checking a habit twice never creates duplicate completions.
- Unchecking removes its completion from the heatmap and derived metrics.
- A missed past day breaks the daily streak.
- An unchecked current day does not break a streak ending yesterday.
- Archiving a habit retains completed-day history.

### FR-08 — Daily review and history

- Maintain one DayRecord per local calendar date.
- Allow an optional energy rating (1–5), what went well, and what to improve tomorrow.
- Save and edit reflections independently of task/habit completion.
- Display recorded activity for a historical day: plan, completed tasks, focus, habits, reflection.
- No manual entry is required for metrics that can be derived from persisted activity.
- Historical plan completion is captured by DailyPlanItem.completedOnDateAt and retained after that date ends; reopening a task on a later date must not erase the previous day's plan completion.

Acceptance:

- A day with no reflection still shows its recorded activity.
- A reflection can be saved with any subset of fields.
- Navigating away and back restores the saved reflection.
- Completing a planned task updates that day's completion status; reopening it on the same day clears that status.

### FR-09 — Insights

- Provide date-range selection: today, last 7 days, last 30 days.
- Show total recorded focus duration, session count, average session duration, longest session, focus duration by day, and time by project/area.
- Show tasks completed, daily plan completion rate, and completion trend.
- Show aggregate and per-habit consistency and streak.
- Show historical day-level data without requiring a reflection.
- Use derived calculations from persisted entities; do not persist a separate analytics database.
- Handle empty ranges and denominators of zero gracefully.
- Do not implement a composite productivity score or AI-generated recommendations.

Acceptance:

- Two recorded focus sessions of 25 and 45 minutes produce 70 minutes total, 35 minutes average, and 45 minutes longest.
- A day with 3 of 4 planned tasks completed has a 75% daily plan completion rate.
- A habit completed on 7 of 10 eligible ended days has a 70% completion rate.
- Changes to eligible logs immediately update metrics.
- Unassigned focus sessions count toward total focus, with an Unassigned category for breakdowns.

### FR-10 — Persistence and export

- Single-user deployment: one self-hosted Node server with SQLite is the source of truth.
- The server must operate without internet access. Clients need network reachability to the server (LAN or private remote access). There is no offline two-way sync of a disconnected client against a divergent local store.
- Persist all user-created data and active focus state on the server.
- Provide a user-initiated export of all entity records as a versioned JSON file, including IDs, associations, timestamps, and day keys.
- Provide user-visible error handling for failed persistence/export; do not silently drop data.
- Import/restore UI is not required for initial release. An export is data portability, not a complete backup-and-restore feature.

Acceptance:

- Data remains intact after a normal server restart and after the client reconnects.
- Export produces a valid JSON file that includes all persisted entity types and their relationships.
- Failure to write data does not present a false success.
- Core workflows work when the server has no outbound internet, as long as the client can reach the server.

## 5. Logical data model

Use stable UUIDs. All mutable entities include id, createdAt, and updatedAt unless specified otherwise. The following describes logical fields, not a mandatory implementation schema.

| Entity | Fields |
| --- | --- |
| Area | name, color?, icon?, archivedAt? |
| Goal | title, description?, areaID?, targetDate?, status |
| Project | title, description?, areaID?, goalID?, dueDate?, status |
| Task | title, description?, projectID?, priority, dueDate?, status, completedAt?, completedLocalDate?, completedTimeZoneID?, archivedAt? |
| Habit | title, areaID?, startDate, archivedAt? |
| HabitLog | habitID, localDate, completedAt |
| FocusSession | taskID?, projectID?, areaID?, startedAt, startedLocalDate, startedTimeZoneID, expectedEndAt, endedAt?, targetDurationSeconds, actualDurationSeconds?, status |
| DayRecord | localDate, energyRating?, wentWell?, improveTomorrow? |
| DailyPlanItem | dayRecordID, taskID, manuallyAdded, automaticallyIncluded, sortOrder, completedOnDateAt? |

Enums:

- GoalStatus: active, achieved, paused, archived
- ProjectStatus: active, completed, paused, archived
- TaskStatus: open, completed, archived
- TaskPriority: none, low, medium, high
- FocusSessionStatus: active, completed, endedEarly, discarded

Relationships:

- Area 1-to-many Goal, Project, Habit.
- Goal 1-to-many Project.
- Project 1-to-many Task.
- Task 1-to-many FocusSession.
- Habit 1-to-many HabitLog (unique habitID + localDate).
- DayRecord 1-to-many DailyPlanItem (unique dayRecordID + taskID).
- Task 1-to-many DailyPlanItem.
- FocusSession may be unassigned; when linked to a task, its project and area at session start are captured independently for historical reporting.

Constraints:

- Only one DayRecord per localDate.
- Only one active FocusSession at any time.
- Titles and names must be non-blank after trimming.
- Valid energy range is 1–5. Focus durations must be positive; recorded duration cannot be negative or exceed target duration in phase 1.
- Optional parent references must refer to existing records. Date-only keys remain stable if the client time zone changes.
- Use archive/restore instead of cascading hard deletion of major entities in phase 1.
- Preserve completion timestamp when archiving completed tasks; archived completed tasks still count as completed historical activity.
- Default new areas/goals/projects/tasks/habits to an active/open/unarchived state.

## 6. Business rules and metric definitions

### Dates and time

- Distinguish calendar-day values (deadline, target date, daily plan, habit day) from absolute timestamps (timer start/end, completion time).
- Use a stable local date key such as YYYY-MM-DD for calendar-day entities; do not represent date-only deadlines as arbitrary midnight UTC timestamps.
- For activity timestamps, capture the local day and time zone at the time of recording (e.g., Task.completedLocalDate and FocusSession.startedLocalDate with time-zone identifier), so travel or later time-zone changes do not shift history.
- Interpret Today using the client's current local calendar date, and refresh when midnight is crossed or the client becomes active again.
- For simplicity, assign the full duration of a focus session to its start day, even if the session crosses midnight; document this reporting convention.
- Capture the project and effective area for a focus session at start so later task reassignments do not rewrite historical time investment.
- For a project's effective area, prefer its explicit area; otherwise inherit its linked goal's area. Tasks inherit their project's effective area.

### Metrics

| Metric | Definition |
| --- | --- |
| Project progress | Completed non-archived tasks / total non-archived tasks; no tasks means no progress value |
| Goal progress | Associated project progress and explicit goal status; no derived achievement percentage |
| Total focus time | Sum actualDurationSeconds of completed and endedEarly sessions, excluding discarded and active sessions |
| Focus session count | Number of completed or endedEarly sessions with positive duration |
| Average focus duration | Total focus time / valid session count |
| Longest focus session | Maximum valid actualDurationSeconds |
| Tasks completed | Count distinct tasks whose stored completion local date falls in the range |
| Daily plan completion rate | Count planned records completed on their plan date / count recorded planned items for that date |
| Multi-day plan completion rate | Sum completed plan items / sum all plan items across date range |
| Habit completion rate (historical) | Completed eligible ended days / eligible ended days in interval |
| Today's habit completion | Completed eligible habits today / total eligible habits today |
| Aggregate habit consistency | Total completed eligible habit-days / total eligible habit-days, using ended days |
| Current habit streak | Consecutive eligible completed days ending today if checked, otherwise yesterday; for archived habits, evaluate as of last eligible day |
| Time by area/project | Sum valid focus durations grouped by session's recorded association |

Empty denominator means unavailable, not a misleading zero percentage. A zero completed count with a positive denominator legitimately means 0%. Distinguish missing from zero in derived metrics.

For phase 1, tasks maintain only their current completion timestamp, not a full completion/reopening event history. Reopening a task can revise aggregate task-completion metrics, while ended-day plan completion snapshots remain intact. Full lifecycle event history is deferred (see activity log in architecture for future agent analysis).

## 7. Implementation constraints

- Inspect the existing repository and its instructions before coding. Follow `ARCHITECTURE.md` and `AGENTS.md`.
- Phase 1 is TypeScript: feature-based React UI, HTTP API, framework-free domain core, SQLite. See `ARCHITECTURE.md` for layers and contracts.
- Do not introduce accounts, multi-user auth, cloud sync, or a separate analytics database for phase 1.
- Timer correctness must not depend on an active background timer in the browser; derive remaining time from persisted timestamps on the server.
- Use transactions for task completion/plan updates and focus-state transitions.
- Keep SQL portable so a later move to Postgres is feasible.
- Visual design beyond the brief design note is not prescribed here. Implement necessary functional interactions; use UI UX Pro Max for design work when building UI.

## 8. Testing and release criteria

Unit tests:

- Today filtering, overdue handling, manual/automatic deduplication, date rollover, and historical plan membership.
- Project progress, task completion/reopening, and explicit goal achievement.
- Timer restoration, early end, expiry reconciliation, single active session, and discarded session exclusion.
- Habit log uniqueness, archival boundaries, streaks, and completion rates.
- Date ranges, local-day handling, cross-midnight focus sessions, historical association stability, and empty metric results.
- Daily plan completion snapshots and same-day reopening behavior.

Persistence/integration tests:

- Create linked area → goal → project → task records; restart the server and verify links.
- Save and restore active focus session across client refresh and server restart.
- Create habit logs and a daily reflection; restart and verify history.
- Archive records without losing retained historical data.
- Export all entities with valid relationships and version metadata.
- Ensure notification denial and a server without internet do not block core workflows when the client can reach the server.

End-to-end release gate:

1. Create a goal, project, and task.
2. Add a deadline and independently plan a task for today.
3. Start and complete/end a focus session from that task.
4. Complete the task and verify project statistics.
5. Create and check in a habit.
6. Save a daily reflection and revisit the recorded day.
7. Confirm Insights matches recorded task, habit, and focus data.
8. Restart the server (and refresh the client) and confirm all data survives.

All P0 requirements must work without the server needing outbound internet. Build and run tests using available project commands; report environment limitations rather than claiming unperformed verification.

## 9. Suggested implementation sequence

1. Model schema, migrations, date utilities, and unit-test scaffolding.
2. Areas, goals, projects, and task CRUD through the domain core and HTTP API.
3. Today queries, daily plan records, and completion tracking.
4. Persistent focus timer and session history.
5. Habit creation, logs, heatmap data, and habit metrics.
6. Daily reflection and historical records.
7. Insights and JSON export.
8. Integrate, test, fix bugs, and prepare a usable local deploy.

Deliver vertical slices that are usable and testable. Do not wait for every module before validating the core loop.

## 10. Product validation

Indicative targets, not hard performance SLAs:

- Capture a task in under 5 seconds.
- Plan the day in under 2 minutes.
- Start focus in one or two interactions.
- Check in a habit in one interaction.
- Finish daily reflection in under one minute.
- Dogfood for seven consecutive days and track which workflows replace existing tools.

## 11. Assumptions and deferred decisions

- This is phase 1 product scope, not a final UI specification.
- Single-user, self-hosted Node + SQLite; responsive web clients.
- Calendar-date deadlines and daily yes/no habits only.
- Basic JSON export is included for portability; automated backup UI, restore, and sync are deferred (see architecture for backup expectations).
- Goal achievement is explicit; advanced goal metrics/milestones are deferred.
- Timer pause/resume, recurring tasks, custom habit frequency, and complete task event history are deferred.
- Future MCP/AI clients go through the same domain core; not in phase 1 delivery.

## 12. Later phases

Ideas discussed earlier that this phase 1 spec intentionally leaves out:

- Money / finance tracking
- Fitness tracking
- Reading lists or reading progress
- Numeric or custom trackers beyond daily yes/no habits
- Numeric goal targets and pace
- Weekly review workflows
- Cross-metric pattern detection
- Year in review
- MCP server and AI-assisted analysis (architecture reserves extension points)

## 13. What changed from the source spec

Adapted from the attached Personal Execution System V1 requirements (`v1-requirements`). Preserved feature scope, entities, business rules, metric definitions, and acceptance criteria. Platform and delivery changes for MeHub:

| Source (V1) | MeHub phase 1 |
| --- | --- |
| iOS / SwiftUI / SwiftData / Swift Charts / TestFlight | Responsive web app; React UI; Node + SQLite; local deploy |
| No backend; local-only device persistence | Self-hosted Node server with SQLite is in scope; server is source of truth |
| Offline = app works without network | Server needs no internet; clients must reach the server; no offline two-way sync |
| Local notifications via UserNotifications | Browser Notification API where available; timer remains correct without notifications |
| Unnamed product; no branding | Product name MeHub; Soft Sage (light green) direction; Insights separate from Today; five-item primary nav |
| Backend listed as out of scope | Accounts, multi-user, and cloud sync remain out; self-hosted single-user backend is in |

## 14. Product references

Workflow inspiration only; implement an original product using the requirements above:

- https://thomasjfrank.com/docs/ultimate-brain/start-using-ultimate-brain-the-simple-way/
- https://thomasjfrank.com/docs/ultimate-brain/full-tour-of-ultimate-brain/
- https://thomasjfrank.com/docs/ultimate-brain/daily-planning/
- https://thomasjfrank.com/docs/ultimate-brain/how-to-add-time-tracking-to-ultimate-brain/
