/** Branded local calendar date YYYY-MM-DD */
export type LocalDate = string & { readonly __brand: "LocalDate" };

/** UTC instant as ISO-8601 string */
export type UtcInstant = string & { readonly __brand: "UtcInstant" };

export type EntityId = string & { readonly __brand: "EntityId" };

export type GoalStatus = "active" | "achieved" | "paused" | "archived";
export type ProjectStatus = "active" | "completed" | "paused" | "archived";
export type TaskStatus = "open" | "completed" | "archived";
export type TaskPriority = "none" | "low" | "medium" | "high";
export type FocusSessionStatus = "active" | "completed" | "endedEarly" | "discarded";
export type MetricDirection = "higher" | "lower" | "neutral";

export interface Area {
  id: EntityId;
  name: string;
  color: string | null;
  icon: string | null;
  archivedAt: UtcInstant | null;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface Goal {
  id: EntityId;
  title: string;
  description: string | null;
  areaId: EntityId | null;
  targetDate: LocalDate | null;
  status: GoalStatus;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface Project {
  id: EntityId;
  title: string;
  description: string | null;
  areaId: EntityId | null;
  goalId: EntityId | null;
  dueDate: LocalDate | null;
  status: ProjectStatus;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface Task {
  id: EntityId;
  title: string;
  description: string | null;
  projectId: EntityId | null;
  priority: TaskPriority;
  dueDate: LocalDate | null;
  status: TaskStatus;
  completedAt: UtcInstant | null;
  completedLocalDate: LocalDate | null;
  completedTimeZoneId: string | null;
  archivedAt: UtcInstant | null;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface Habit {
  id: EntityId;
  title: string;
  areaId: EntityId | null;
  startDate: LocalDate;
  archivedAt: UtcInstant | null;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface HabitLog {
  id: EntityId;
  habitId: EntityId;
  localDate: LocalDate;
  completedAt: UtcInstant;
}

export interface FocusSession {
  id: EntityId;
  taskId: EntityId | null;
  projectId: EntityId | null;
  areaId: EntityId | null;
  startedAt: UtcInstant;
  startedLocalDate: LocalDate;
  startedTimeZoneId: string;
  expectedEndAt: UtcInstant;
  endedAt: UtcInstant | null;
  targetDurationSeconds: number;
  actualDurationSeconds: number | null;
  status: FocusSessionStatus;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface DayRecord {
  id: EntityId;
  localDate: LocalDate;
  energyRating: number | null;
  wentWell: string | null;
  improveTomorrow: string | null;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface DailyPlanItem {
  id: EntityId;
  dayRecordId: EntityId;
  taskId: EntityId;
  manuallyAdded: boolean;
  automaticallyIncluded: boolean;
  sortOrder: number;
  completedOnDateAt: UtcInstant | null;
  createdAt: UtcInstant;
  updatedAt: UtcInstant;
}

export interface ActivityLog {
  id: EntityId;
  occurredAt: UtcInstant;
  actor: string;
  command: string;
  entityType: string;
  entityId: EntityId | null;
  payload: unknown;
  idempotencyKey: string | null;
}

export interface MetricCatalogEntry {
  key: string;
  description: string;
  unit: string;
  aggregation: string;
  direction: MetricDirection;
}

export type DomainErrorCode =
  | "not_found"
  | "validation"
  | "conflict"
  | "invariant";

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}
