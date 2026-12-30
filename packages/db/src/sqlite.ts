import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type {
  ActivityLog,
  Area,
  DailyPlanItem,
  DayRecord,
  EntityId,
  FocusSession,
  Goal,
  Habit,
  HabitLog,
  LocalDate,
  MetricCatalogEntry,
  Project,
  Task,
  UnitOfWork,
} from "@mehub/core";
import { asEntityId, asLocalDate, asUtcInstant } from "@mehub/core";
import { MIGRATIONS } from "./migrations.js";

type Db = Database.Database;

function bool(n: number): boolean {
  return n === 1;
}

function mapArea(r: Record<string, unknown>): Area {
  return {
    id: asEntityId(String(r.id)),
    name: String(r.name),
    color: (r.color as string | null) ?? null,
    icon: (r.icon as string | null) ?? null,
    archivedAt: r.archived_at ? asUtcInstant(String(r.archived_at)) : null,
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapGoal(r: Record<string, unknown>): Goal {
  return {
    id: asEntityId(String(r.id)),
    title: String(r.title),
    description: (r.description as string | null) ?? null,
    areaId: r.area_id ? asEntityId(String(r.area_id)) : null,
    targetDate: r.target_date ? asLocalDate(String(r.target_date)) : null,
    status: r.status as Goal["status"],
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapProject(r: Record<string, unknown>): Project {
  return {
    id: asEntityId(String(r.id)),
    title: String(r.title),
    description: (r.description as string | null) ?? null,
    areaId: r.area_id ? asEntityId(String(r.area_id)) : null,
    goalId: r.goal_id ? asEntityId(String(r.goal_id)) : null,
    dueDate: r.due_date ? asLocalDate(String(r.due_date)) : null,
    status: r.status as Project["status"],
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapTask(r: Record<string, unknown>): Task {
  return {
    id: asEntityId(String(r.id)),
    title: String(r.title),
    description: (r.description as string | null) ?? null,
    projectId: r.project_id ? asEntityId(String(r.project_id)) : null,
    priority: r.priority as Task["priority"],
    dueDate: r.due_date ? asLocalDate(String(r.due_date)) : null,
    status: r.status as Task["status"],
    completedAt: r.completed_at ? asUtcInstant(String(r.completed_at)) : null,
    completedLocalDate: r.completed_local_date
      ? asLocalDate(String(r.completed_local_date))
      : null,
    completedTimeZoneId: (r.completed_time_zone_id as string | null) ?? null,
    archivedAt: r.archived_at ? asUtcInstant(String(r.archived_at)) : null,
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapHabit(r: Record<string, unknown>): Habit {
  return {
    id: asEntityId(String(r.id)),
    title: String(r.title),
    areaId: r.area_id ? asEntityId(String(r.area_id)) : null,
    startDate: asLocalDate(String(r.start_date)),
    archivedAt: r.archived_at ? asUtcInstant(String(r.archived_at)) : null,
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapHabitLog(r: Record<string, unknown>): HabitLog {
  return {
    id: asEntityId(String(r.id)),
    habitId: asEntityId(String(r.habit_id)),
    localDate: asLocalDate(String(r.local_date)),
    completedAt: asUtcInstant(String(r.completed_at)),
  };
}

function mapFocus(r: Record<string, unknown>): FocusSession {
  return {
    id: asEntityId(String(r.id)),
    taskId: r.task_id ? asEntityId(String(r.task_id)) : null,
    projectId: r.project_id ? asEntityId(String(r.project_id)) : null,
    areaId: r.area_id ? asEntityId(String(r.area_id)) : null,
    startedAt: asUtcInstant(String(r.started_at)),
    startedLocalDate: asLocalDate(String(r.started_local_date)),
    startedTimeZoneId: String(r.started_time_zone_id),
    expectedEndAt: asUtcInstant(String(r.expected_end_at)),
    endedAt: r.ended_at ? asUtcInstant(String(r.ended_at)) : null,
    targetDurationSeconds: Number(r.target_duration_seconds),
    actualDurationSeconds:
      r.actual_duration_seconds == null ? null : Number(r.actual_duration_seconds),
    status: r.status as FocusSession["status"],
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapDay(r: Record<string, unknown>): DayRecord {
  return {
    id: asEntityId(String(r.id)),
    localDate: asLocalDate(String(r.local_date)),
    energyRating: r.energy_rating == null ? null : Number(r.energy_rating),
    wentWell: (r.went_well as string | null) ?? null,
    improveTomorrow: (r.improve_tomorrow as string | null) ?? null,
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

function mapPlan(r: Record<string, unknown>): DailyPlanItem {
  return {
    id: asEntityId(String(r.id)),
    dayRecordId: asEntityId(String(r.day_record_id)),
    taskId: asEntityId(String(r.task_id)),
    manuallyAdded: bool(Number(r.manually_added)),
    automaticallyIncluded: bool(Number(r.automatically_included)),
    sortOrder: Number(r.sort_order),
    completedOnDateAt: r.completed_on_date_at
      ? asUtcInstant(String(r.completed_on_date_at))
      : null,
    createdAt: asUtcInstant(String(r.created_at)),
    updatedAt: asUtcInstant(String(r.updated_at)),
  };
}

export function openDatabase(dbPath: string): Db {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

export function migrate(db: Db): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);
  const applied = new Set(
    db.prepare("SELECT version FROM schema_migrations").all().map((r) => Number((r as { version: number }).version)),
  );
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    const run = db.transaction(() => {
      db.exec(m.sql);
      db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
        m.version,
        new Date().toISOString(),
      );
    });
    run();
  }
}

export function createSqliteUnitOfWork(db: Db): UnitOfWork {
  let depth = 0;

  const uow: UnitOfWork = {
    transaction<T>(fn: () => T): T {
      if (depth > 0) return fn();
      const run = db.transaction(() => {
        depth += 1;
        try {
          return fn();
        } finally {
          depth -= 1;
        }
      });
      return run();
    },

    areas: {
      list: () => db.prepare("SELECT * FROM areas ORDER BY name").all().map((r) => mapArea(r as Record<string, unknown>)),
      get: (id) => {
        const r = db.prepare("SELECT * FROM areas WHERE id = ?").get(id) as Record<string, unknown> | undefined;
        return r ? mapArea(r) : null;
      },
      insert: (a) => {
        db.prepare(
          `INSERT INTO areas (id, name, color, icon, archived_at, created_at, updated_at)
           VALUES (@id, @name, @color, @icon, @archivedAt, @createdAt, @updatedAt)`,
        ).run({
          id: a.id,
          name: a.name,
          color: a.color,
          icon: a.icon,
          archivedAt: a.archivedAt,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
        });
      },
      update: (a) => {
        db.prepare(
          `UPDATE areas SET name=@name, color=@color, icon=@icon, archived_at=@archivedAt, updated_at=@updatedAt WHERE id=@id`,
        ).run({
          id: a.id,
          name: a.name,
          color: a.color,
          icon: a.icon,
          archivedAt: a.archivedAt,
          updatedAt: a.updatedAt,
        });
      },
    },

    goals: {
      list: () => db.prepare("SELECT * FROM goals ORDER BY created_at").all().map((r) => mapGoal(r as Record<string, unknown>)),
      get: (id) => {
        const r = db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as Record<string, unknown> | undefined;
        return r ? mapGoal(r) : null;
      },
      insert: (g) => {
        db.prepare(
          `INSERT INTO goals (id, title, description, area_id, target_date, status, created_at, updated_at)
           VALUES (@id, @title, @description, @areaId, @targetDate, @status, @createdAt, @updatedAt)`,
        ).run(g);
      },
      update: (g) => {
        db.prepare(
          `UPDATE goals SET title=@title, description=@description, area_id=@areaId, target_date=@targetDate,
           status=@status, updated_at=@updatedAt WHERE id=@id`,
        ).run(g);
      },
    },

    projects: {
      list: () =>
        db.prepare("SELECT * FROM projects ORDER BY created_at").all().map((r) => mapProject(r as Record<string, unknown>)),
      get: (id) => {
        const r = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Record<string, unknown> | undefined;
        return r ? mapProject(r) : null;
      },
      listByGoal: (goalId) =>
        db
          .prepare("SELECT * FROM projects WHERE goal_id = ? ORDER BY created_at")
          .all(goalId)
          .map((r) => mapProject(r as Record<string, unknown>)),
      insert: (p) => {
        db.prepare(
          `INSERT INTO projects (id, title, description, area_id, goal_id, due_date, status, created_at, updated_at)
           VALUES (@id, @title, @description, @areaId, @goalId, @dueDate, @status, @createdAt, @updatedAt)`,
        ).run(p);
      },
      update: (p) => {
        db.prepare(
          `UPDATE projects SET title=@title, description=@description, area_id=@areaId, goal_id=@goalId,
           due_date=@dueDate, status=@status, updated_at=@updatedAt WHERE id=@id`,
        ).run(p);
      },
    },

    tasks: {
      list: () =>
        db.prepare("SELECT * FROM tasks ORDER BY created_at DESC").all().map((r) => mapTask(r as Record<string, unknown>)),
      get: (id) => {
        const r = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Record<string, unknown> | undefined;
        return r ? mapTask(r) : null;
      },
      listByProject: (projectId) =>
        db
          .prepare("SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at")
          .all(projectId)
          .map((r) => mapTask(r as Record<string, unknown>)),
      listOpen: () =>
        db
          .prepare("SELECT * FROM tasks WHERE status = 'open' ORDER BY created_at DESC")
          .all()
          .map((r) => mapTask(r as Record<string, unknown>)),
      insert: (t) => {
        db.prepare(
          `INSERT INTO tasks (id, title, description, project_id, priority, due_date, status,
            completed_at, completed_local_date, completed_time_zone_id, archived_at, created_at, updated_at)
           VALUES (@id, @title, @description, @projectId, @priority, @dueDate, @status,
            @completedAt, @completedLocalDate, @completedTimeZoneId, @archivedAt, @createdAt, @updatedAt)`,
        ).run(t);
      },
      update: (t) => {
        db.prepare(
          `UPDATE tasks SET title=@title, description=@description, project_id=@projectId, priority=@priority,
           due_date=@dueDate, status=@status, completed_at=@completedAt, completed_local_date=@completedLocalDate,
           completed_time_zone_id=@completedTimeZoneId, archived_at=@archivedAt, updated_at=@updatedAt WHERE id=@id`,
        ).run(t);
      },
    },

    habits: {
      list: () =>
        db.prepare("SELECT * FROM habits ORDER BY created_at").all().map((r) => mapHabit(r as Record<string, unknown>)),
      get: (id) => {
        const r = db.prepare("SELECT * FROM habits WHERE id = ?").get(id) as Record<string, unknown> | undefined;
        return r ? mapHabit(r) : null;
      },
      insert: (h) => {
        db.prepare(
          `INSERT INTO habits (id, title, area_id, start_date, archived_at, created_at, updated_at)
           VALUES (@id, @title, @areaId, @startDate, @archivedAt, @createdAt, @updatedAt)`,
        ).run(h);
      },
      update: (h) => {
        db.prepare(
          `UPDATE habits SET title=@title, area_id=@areaId, start_date=@startDate, archived_at=@archivedAt, updated_at=@updatedAt WHERE id=@id`,
        ).run(h);
      },
    },

    habitLogs: {
      listByHabit: (habitId) =>
        db
          .prepare("SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY local_date")
          .all(habitId)
          .map((r) => mapHabitLog(r as Record<string, unknown>)),
      listByDate: (localDate) =>
        db
          .prepare("SELECT * FROM habit_logs WHERE local_date = ?")
          .all(localDate)
          .map((r) => mapHabitLog(r as Record<string, unknown>)),
      listInRange: (from, to) =>
        db
          .prepare("SELECT * FROM habit_logs WHERE local_date >= ? AND local_date <= ?")
          .all(from, to)
          .map((r) => mapHabitLog(r as Record<string, unknown>)),
      get: (habitId, localDate) => {
        const r = db
          .prepare("SELECT * FROM habit_logs WHERE habit_id = ? AND local_date = ?")
          .get(habitId, localDate) as Record<string, unknown> | undefined;
        return r ? mapHabitLog(r) : null;
      },
      insert: (log) => {
        db.prepare(
          `INSERT INTO habit_logs (id, habit_id, local_date, completed_at)
           VALUES (@id, @habitId, @localDate, @completedAt)`,
        ).run(log);
      },
      delete: (habitId, localDate) => {
        db.prepare("DELETE FROM habit_logs WHERE habit_id = ? AND local_date = ?").run(habitId, localDate);
      },
    },

    focusSessions: {
      getActive: () => {
        const r = db
          .prepare("SELECT * FROM focus_sessions WHERE status = 'active' LIMIT 1")
          .get() as Record<string, unknown> | undefined;
        return r ? mapFocus(r) : null;
      },
      get: (id) => {
        const r = db.prepare("SELECT * FROM focus_sessions WHERE id = ?").get(id) as
          | Record<string, unknown>
          | undefined;
        return r ? mapFocus(r) : null;
      },
      listByLocalDate: (localDate) =>
        db
          .prepare(
            "SELECT * FROM focus_sessions WHERE started_local_date = ? ORDER BY started_at DESC",
          )
          .all(localDate)
          .map((r) => mapFocus(r as Record<string, unknown>)),
      listInRange: (from, to) =>
        db
          .prepare(
            "SELECT * FROM focus_sessions WHERE started_local_date >= ? AND started_local_date <= ? ORDER BY started_at",
          )
          .all(from, to)
          .map((r) => mapFocus(r as Record<string, unknown>)),
      insert: (s) => {
        db.prepare(
          `INSERT INTO focus_sessions (id, task_id, project_id, area_id, started_at, started_local_date,
            started_time_zone_id, expected_end_at, ended_at, target_duration_seconds, actual_duration_seconds,
            status, created_at, updated_at)
           VALUES (@id, @taskId, @projectId, @areaId, @startedAt, @startedLocalDate, @startedTimeZoneId,
            @expectedEndAt, @endedAt, @targetDurationSeconds, @actualDurationSeconds, @status, @createdAt, @updatedAt)`,
        ).run(s);
      },
      update: (s) => {
        db.prepare(
          `UPDATE focus_sessions SET task_id=@taskId, project_id=@projectId, area_id=@areaId, started_at=@startedAt,
           started_local_date=@startedLocalDate, started_time_zone_id=@startedTimeZoneId, expected_end_at=@expectedEndAt,
           ended_at=@endedAt, target_duration_seconds=@targetDurationSeconds, actual_duration_seconds=@actualDurationSeconds,
           status=@status, updated_at=@updatedAt WHERE id=@id`,
        ).run(s);
      },
    },

    dayRecords: {
      list: () =>
        db
          .prepare("SELECT * FROM day_records ORDER BY local_date")
          .all()
          .map((r) => mapDay(r as Record<string, unknown>)),
      getByDate: (localDate) => {
        const r = db.prepare("SELECT * FROM day_records WHERE local_date = ?").get(localDate) as
          | Record<string, unknown>
          | undefined;
        return r ? mapDay(r) : null;
      },
      get: (id) => {
        const r = db.prepare("SELECT * FROM day_records WHERE id = ?").get(id) as
          | Record<string, unknown>
          | undefined;
        return r ? mapDay(r) : null;
      },
      insert: (d) => {
        db.prepare(
          `INSERT INTO day_records (id, local_date, energy_rating, went_well, improve_tomorrow, created_at, updated_at)
           VALUES (@id, @localDate, @energyRating, @wentWell, @improveTomorrow, @createdAt, @updatedAt)`,
        ).run(d);
      },
      update: (d) => {
        db.prepare(
          `UPDATE day_records SET energy_rating=@energyRating, went_well=@wentWell, improve_tomorrow=@improveTomorrow,
           updated_at=@updatedAt WHERE id=@id`,
        ).run(d);
      },
    },

    dailyPlanItems: {
      listByDay: (dayRecordId) =>
        db
          .prepare("SELECT * FROM daily_plan_items WHERE day_record_id = ? ORDER BY sort_order")
          .all(dayRecordId)
          .map((r) => mapPlan(r as Record<string, unknown>)),
      listByDate: (localDate) =>
        db
          .prepare(
            `SELECT i.* FROM daily_plan_items i
             JOIN day_records d ON d.id = i.day_record_id
             WHERE d.local_date = ?
             ORDER BY i.sort_order`,
          )
          .all(localDate)
          .map((r) => mapPlan(r as Record<string, unknown>)),
      getByDayAndTask: (dayRecordId, taskId) => {
        const r = db
          .prepare("SELECT * FROM daily_plan_items WHERE day_record_id = ? AND task_id = ?")
          .get(dayRecordId, taskId) as Record<string, unknown> | undefined;
        return r ? mapPlan(r) : null;
      },
      insert: (item) => {
        db.prepare(
          `INSERT INTO daily_plan_items (id, day_record_id, task_id, manually_added, automatically_included,
            sort_order, completed_on_date_at, created_at, updated_at)
           VALUES (@id, @dayRecordId, @taskId, @manuallyAdded, @automaticallyIncluded, @sortOrder,
            @completedOnDateAt, @createdAt, @updatedAt)`,
        ).run({
          ...item,
          manuallyAdded: item.manuallyAdded ? 1 : 0,
          automaticallyIncluded: item.automaticallyIncluded ? 1 : 0,
        });
      },
      update: (item) => {
        db.prepare(
          `UPDATE daily_plan_items SET manually_added=@manuallyAdded, automatically_included=@automaticallyIncluded,
           sort_order=@sortOrder, completed_on_date_at=@completedOnDateAt, updated_at=@updatedAt WHERE id=@id`,
        ).run({
          id: item.id,
          manuallyAdded: item.manuallyAdded ? 1 : 0,
          automaticallyIncluded: item.automaticallyIncluded ? 1 : 0,
          sortOrder: item.sortOrder,
          completedOnDateAt: item.completedOnDateAt,
          updatedAt: item.updatedAt,
        });
      },
      delete: (id) => {
        db.prepare("DELETE FROM daily_plan_items WHERE id = ?").run(id);
      },
    },

    activityLog: {
      insert: (log: ActivityLog) => {
        db.prepare(
          `INSERT INTO activity_log (id, occurred_at, actor, command, entity_type, entity_id, payload, idempotency_key)
           VALUES (@id, @occurredAt, @actor, @command, @entityType, @entityId, @payload, @idempotencyKey)`,
        ).run({
          id: log.id,
          occurredAt: log.occurredAt,
          actor: log.actor,
          command: log.command,
          entityType: log.entityType,
          entityId: log.entityId,
          payload: JSON.stringify(log.payload ?? null),
          idempotencyKey: log.idempotencyKey,
        });
      },
      listRecent: (limit) =>
        db
          .prepare("SELECT * FROM activity_log ORDER BY occurred_at DESC LIMIT ?")
          .all(limit)
          .map((r) => {
            const row = r as Record<string, unknown>;
            return {
              id: asEntityId(String(row.id)),
              occurredAt: asUtcInstant(String(row.occurred_at)),
              actor: String(row.actor),
              command: String(row.command),
              entityType: String(row.entity_type),
              entityId: row.entity_id ? asEntityId(String(row.entity_id)) : null,
              payload: JSON.parse(String(row.payload)),
              idempotencyKey: (row.idempotency_key as string | null) ?? null,
            } satisfies ActivityLog;
          }),
    },

    metricCatalog: {
      list: () =>
        db.prepare("SELECT * FROM metric_catalog ORDER BY key").all().map((r) => {
          const row = r as Record<string, unknown>;
          return {
            key: String(row.key),
            description: String(row.description),
            unit: String(row.unit),
            aggregation: String(row.aggregation),
            direction: row.direction as MetricCatalogEntry["direction"],
          };
        }),
      seedDefaults: (entries) => {
        const stmt = db.prepare(
          `INSERT OR IGNORE INTO metric_catalog (key, description, unit, aggregation, direction)
           VALUES (@key, @description, @unit, @aggregation, @direction)`,
        );
        for (const e of entries) stmt.run(e);
      },
    },
  };

  return uow;
}

export function defaultDataDir(home = process.env.HOME ?? process.env.USERPROFILE ?? "."): string {
  return path.join(home, ".mehub");
}

export function resolveDbPath(dataDir = process.env.MEHUB_DATA_DIR ?? defaultDataDir()): string {
  return path.join(dataDir, "mehub.sqlite");
}

// silence unused import lint for EntityId / LocalDate if any
export type { EntityId, LocalDate };
