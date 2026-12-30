# MeHub architecture

Read this before any implementation work. Phase 1 product scope is in [`docs/PRD-phase-1.md`](docs/PRD-phase-1.md). Update this file in the same change whenever architecture, the data model, or contracts change.

## Phase 1 vs later

| In phase 1 | Extension points (later) |
| --- | --- |
| Responsive web client | Native apps, other HTTP clients |
| One Node process + SQLite on a home Mac | Hosted server, Postgres |
| Single user, no accounts | Multi-user / auth (if ever) |
| HTTP API + optional SSE/WebSocket change push | MCP server mapping tools → same commands/queries |
| Derived Insights queries | Richer analytics UX; still no separate analytics DB |
| Activity log + metric catalog shaped for agents | AI analysis over the same data |
| JSON export | Import/restore UI, automated offsite backup |

## System overview

```mermaid
flowchart LR
  subgraph clients [Clients]
    Web[React web UI]
    MCP[Future MCP server]
  end
  subgraph node [Node process]
    HTTP[HTTP / SSE transport]
    Core[Domain core]
    Repos[Repository interfaces]
  end
  DB[(SQLite)]
  Web --> HTTP
  MCP --> Core
  HTTP --> Core
  Core --> Repos
  Repos --> DB
```

All clients go through the domain core. The web UI never embeds business rules beyond presentation. Transport adapters validate and map; they do not own domain decisions. A future MCP server calls the same typed command and query API, not the database.

## Layers

Language: **TypeScript** end to end.

1. **UI (feature-based React)**  
   Feature folders for areas, goals, projects, tasks, today, focus, habits, insights, settings/export. Calls HTTP. No domain invariants here.

2. **Transport (HTTP API)**  
   REST (or equivalent) routes plus push of change notifications to open clients (SSE or WebSocket). Auth for phase 1 can be a shared private-network assumption plus optional simple bearer/token gate for remote access. Transport parses input, calls core, maps errors.

3. **Domain core (framework-free)**  
   One typed, validated **command and query API**. Pure(ish) application services over repository interfaces. Owns business rules from the PRD (Today derivation, focus reconciliation, habit eligibility, metrics). No React, no Express, no SQL strings in this layer.

4. **Persistence**  
   Repository implementations over **SQLite**. Versioned migrations. Portable SQL so Postgres is a later swap behind the same interfaces.

```mermaid
flowchart TB
  UI[Feature UI] --> API[HTTP adapter]
  API --> CQ[Commands and queries]
  CQ --> Dom[Domain services]
  Dom --> RI[Repository interfaces]
  RI --> SQLite[SQLite adapters]
```

## Product flow

Modules (areas, goals, projects, tasks, habits, focus, day records) are written as normalized entities. **Today** is a derived view over those entities for a local calendar date. **Insights** are computed queries over recorded data across modules. Neither Today nor Insights is a separate write model.

```mermaid
flowchart LR
  Modules[Modules write entities] --> Store[(SQLite)]
  Store --> Today[Today queries]
  Store --> Insights[Insights queries]
```

## Data

### Principles

- Normalized relational tables, not one JSON blob for app state.
- Stable **UUIDs** for entity IDs.
- **UTC instants** for absolute timestamps (`createdAt`, `updatedAt`, focus start/end, completions).
- **Local-date keys** (`YYYY-MM-DD`) for deadlines, plan days, habit days, and completion local dates, plus a **time-zone identifier** captured at recording time where the PRD requires it.
- Versioned **migrations** applied on startup.
- Distinguish **missing** from **zero** in metrics and optional fields (NULL vs 0).
- Source of truth is the **server database**. Clients display server state. Edits are commands that mutate the DB; open clients receive change notifications and refetch or apply patches. No offline two-way sync.

### Core tables (logical)

Align field names with the PRD logical model: Area, Goal, Project, Task, Habit, HabitLog, FocusSession, DayRecord, DailyPlanItem.

Leave room (nullable columns or follow-on migrations, not phase 1 UI) for:

- Context tags on activities or entities.
- History of targets and schedules (goals, habits) without rewriting past metric eligibility incorrectly.

### Activity log (same transaction)

Every mutating command appends one or more **activity_log** rows in the **same transaction** as the entity change. Purpose: future agent analysis and auditability without a second database.

Suggested shape:

- `id`, `occurredAt` (UTC), `actor` (phase 1: `local` or credential id), `command` name, `entityType`, `entityId`, `payload` (JSON summary of the change), optional `idempotencyKey`.

Do not use the activity log as the primary read model for Today or Insights. Domain tables remain authoritative for current state.

### Metric catalog and daily metrics

- **metric_catalog**: stable metric key, description, unit, aggregation, direction (higher-is-better / lower / neutral). Seeds align with PRD metric definitions.
- **Daily metrics**: exposed as **derived queries or SQL views** over entity tables (and date keys), not a separately maintained analytics store. Materialized daily rows are optional later if performance requires them; phase 1 should prefer views/queries that stay consistent with live data.

Missing denominators stay unavailable; zero numerators with positive denominators are real zeros.

### Edit propagation

- Renames and archive flags update the entity row; historical focus sessions keep captured project/area at session start.
- Deadline changes affect Today automatic inclusion per PRD rules; past DayRecord / DailyPlanItem membership is not rewritten after the day ends.
- Reopening a task clears current completion fields; ended-day plan completion snapshots remain.

## Deployment

```mermaid
flowchart TB
  Phone[Phone browser] --> TS[Private network e.g. Tailscale]
  Desktop[Desktop browser] --> TS
  TS --> Mac[Node server on home Mac]
  Mac --> File[(SQLite file)]
```

- One Node server process on the owner's home Mac.
- Access from other devices via LAN or private remote access (e.g. Tailscale).
- Server needs no outbound internet to run the app.
- Later: same binary shape on a hosted VPS; swap SQLite adapter for Postgres; keep SQL portable and migrations honest.
- Backups: file-level copy of the SQLite DB (and WAL handling) on a schedule; document restore as copy-back. Export JSON is portability, not the backup strategy.

## Future MCP

Not shipped in phase 1. When added:

- Tools map 1:1 (or thinly) onto **commands and queries**, including read-only analytics queries.
- **No raw DB access** for agents.
- Per-client scoped, **revocable credentials**; actor derived from the credential (feeds activity/audit log).
- **Confirmation** required for destructive actions (hard delete if ever introduced; mass archive).
- **Idempotency keys** on mutating tools, with bounded retention of key → result.
- Audit via activity_log (and credential metadata).

## Security and privacy

- Phase 1 is single-user on a private network. Do not put secrets in the public repo.
- Prefer binding to private interfaces; use Tailscale (or equivalent) rather than exposing the port to the public internet.
- Optional shared access token for HTTP when reachable beyond localhost.
- No third-party analytics SDKs in phase 1.
- Personal data stays on the owner's machine (or later their chosen host).

## Export

User-initiated versioned JSON export of all entity types and relationships (PRD FR-10). Include schema/export version. Import UI deferred.

## Testing

- Domain unit tests without HTTP or UI (Today, focus, habits, metrics).
- Repository/integration tests against SQLite.
- API tests for command/query contracts.
- Thin UI tests for critical flows if cost-effective; E2E release gate from the PRD.

## Proposed folder layout

```text
apps/web/                 # React UI
apps/server/              # HTTP adapter, process entry
packages/core/            # Commands, queries, domain services, types
packages/db/              # Migrations, SQLite adapters, views
packages/api-contract/    # Shared request/response types (optional)
docs/                     # PRD and related docs
ARCHITECTURE.md
AGENTS.md
```

Exact monorepo tooling is chosen at implementation time. Keep the core importable by server and future MCP without pulling in React.

## Phase 1 implementation choices

Resolved for phase 1 (update this section if they change):

| Concern | Choice |
| --- | --- |
| Monorepo | npm workspaces: `packages/core`, `packages/db`, `apps/server`, `apps/web` |
| UI | Vite + React SPA; server serves `apps/web` build in production |
| HTTP | Hono on Node; REST JSON; SSE at `GET /api/events` for change notifications |
| Validation | Zod at the HTTP boundary; domain accepts already-parsed types |
| SQLite | `better-sqlite3`; one writer connection; migrations in `packages/db` |
| Data directory | `MEHUB_DATA_DIR` (default `~/.mehub`); DB file `mehub.sqlite` |
| Bind / port | `MEHUB_HOST` default `0.0.0.0`, `MEHUB_PORT` default `8787` |
| Access token | Optional `MEHUB_ACCESS_TOKEN`; when set, require `Authorization: Bearer …` (or matching query for SSE) |
| Activity log payloads | Opaque JSON summaries per command (not a second read model) |
| Time zone | Client sends IANA zone + local date on mutating commands; server stores what it receives |
| Backup | Document cron / launchd file copy of the SQLite file (WAL checkpoint); no litestream in phase 1 |
| Seed | `npm run seed` optional demo data; default start uses an empty DB |

### Command and query surface

Domain core exports an `App` (or equivalent) built from repository interfaces. HTTP maps 1:1 onto named commands and queries. Mutating commands append `activity_log` in the same SQLite transaction and emit a change event for SSE clients.

Phase 1 list queries used by the UI include display metadata (`projectTitle`, `areaName`, `areaColor`) on tasks and Today rows. Restore commands exist for areas, tasks, and habits (`POST /api/{areas|tasks|habits}/:id/restore`). Insights `byDay` includes every date in the selected range, and plan completion treats a same-day `completedLocalDate` as done when the DailyPlanItem snapshot is missing. Habit 30-day rates use the 30 ended days before the current local date. Insights also returns the longest focus session’s local date and linked task title so the Insights card can label that session.

### Focus session state

Status is a closed set: `active` → `completed` | `endedEarly` | `discarded`. At most one `active` row. Remaining time is always `expectedEndAt - now` from persisted timestamps. Expiry reconciliation runs on read of the active session and before starting a new one.

## Deferred questions

- Postgres adapter and hosted deploy shape.
- How far to normalize activity_log payloads for agent tooling.
- MCP credential model (see Future MCP).
