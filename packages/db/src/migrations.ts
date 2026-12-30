export const MIGRATIONS: Array<{ version: number; sql: string }> = [
  {
    version: 1,
    sql: `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE areas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  area_id TEXT REFERENCES areas(id),
  target_date TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  area_id TEXT REFERENCES areas(id),
  goal_id TEXT REFERENCES goals(id),
  due_date TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  project_id TEXT REFERENCES projects(id),
  priority TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL,
  completed_at TEXT,
  completed_local_date TEXT,
  completed_time_zone_id TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX tasks_status_idx ON tasks(status);
CREATE INDEX tasks_due_date_idx ON tasks(due_date);
CREATE INDEX tasks_project_id_idx ON tasks(project_id);

CREATE TABLE habits (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  area_id TEXT REFERENCES areas(id),
  start_date TEXT NOT NULL,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE habit_logs (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habits(id),
  local_date TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  UNIQUE (habit_id, local_date)
);

CREATE INDEX habit_logs_date_idx ON habit_logs(local_date);

CREATE TABLE focus_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id),
  project_id TEXT REFERENCES projects(id),
  area_id TEXT REFERENCES areas(id),
  started_at TEXT NOT NULL,
  started_local_date TEXT NOT NULL,
  started_time_zone_id TEXT NOT NULL,
  expected_end_at TEXT NOT NULL,
  ended_at TEXT,
  target_duration_seconds INTEGER NOT NULL,
  actual_duration_seconds INTEGER,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX focus_sessions_status_idx ON focus_sessions(status);
CREATE INDEX focus_sessions_started_local_date_idx ON focus_sessions(started_local_date);

CREATE TABLE day_records (
  id TEXT PRIMARY KEY,
  local_date TEXT NOT NULL UNIQUE,
  energy_rating INTEGER,
  went_well TEXT,
  improve_tomorrow TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE daily_plan_items (
  id TEXT PRIMARY KEY,
  day_record_id TEXT NOT NULL REFERENCES day_records(id),
  task_id TEXT NOT NULL REFERENCES tasks(id),
  manually_added INTEGER NOT NULL DEFAULT 0,
  automatically_included INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL,
  completed_on_date_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (day_record_id, task_id)
);

CREATE INDEX daily_plan_items_day_idx ON daily_plan_items(day_record_id);

CREATE TABLE activity_log (
  id TEXT PRIMARY KEY,
  occurred_at TEXT NOT NULL,
  actor TEXT NOT NULL,
  command TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  payload TEXT NOT NULL,
  idempotency_key TEXT
);

CREATE INDEX activity_log_occurred_at_idx ON activity_log(occurred_at);

CREATE TABLE metric_catalog (
  key TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  unit TEXT NOT NULL,
  aggregation TEXT NOT NULL,
  direction TEXT NOT NULL
);
`,
  },
];
