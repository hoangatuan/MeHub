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
  UtcInstant,
} from "./types.js";

export interface AreaRepo {
  list(): Area[];
  get(id: EntityId): Area | null;
  insert(area: Area): void;
  update(area: Area): void;
}

export interface GoalRepo {
  list(): Goal[];
  get(id: EntityId): Goal | null;
  insert(goal: Goal): void;
  update(goal: Goal): void;
}

export interface ProjectRepo {
  list(): Project[];
  get(id: EntityId): Project | null;
  listByGoal(goalId: EntityId): Project[];
  insert(project: Project): void;
  update(project: Project): void;
}

export interface TaskRepo {
  list(): Task[];
  get(id: EntityId): Task | null;
  listByProject(projectId: EntityId): Task[];
  listOpen(): Task[];
  insert(task: Task): void;
  update(task: Task): void;
}

export interface HabitRepo {
  list(): Habit[];
  get(id: EntityId): Habit | null;
  insert(habit: Habit): void;
  update(habit: Habit): void;
}

export interface HabitLogRepo {
  listByHabit(habitId: EntityId): HabitLog[];
  listByDate(localDate: LocalDate): HabitLog[];
  listInRange(from: LocalDate, to: LocalDate): HabitLog[];
  get(habitId: EntityId, localDate: LocalDate): HabitLog | null;
  insert(log: HabitLog): void;
  delete(habitId: EntityId, localDate: LocalDate): void;
}

export interface FocusSessionRepo {
  getActive(): FocusSession | null;
  get(id: EntityId): FocusSession | null;
  listByLocalDate(localDate: LocalDate): FocusSession[];
  listInRange(from: LocalDate, to: LocalDate): FocusSession[];
  insert(session: FocusSession): void;
  update(session: FocusSession): void;
}

export interface DayRecordRepo {
  list(): DayRecord[];
  getByDate(localDate: LocalDate): DayRecord | null;
  get(id: EntityId): DayRecord | null;
  insert(day: DayRecord): void;
  update(day: DayRecord): void;
}

export interface DailyPlanItemRepo {
  listByDay(dayRecordId: EntityId): DailyPlanItem[];
  listByDate(localDate: LocalDate): DailyPlanItem[];
  getByDayAndTask(dayRecordId: EntityId, taskId: EntityId): DailyPlanItem | null;
  insert(item: DailyPlanItem): void;
  update(item: DailyPlanItem): void;
  delete(id: EntityId): void;
}

export interface ActivityLogRepo {
  insert(log: ActivityLog): void;
  listRecent(limit: number): ActivityLog[];
}

export interface MetricCatalogRepo {
  list(): MetricCatalogEntry[];
  seedDefaults(entries: MetricCatalogEntry[]): void;
}

export interface UnitOfWork {
  areas: AreaRepo;
  goals: GoalRepo;
  projects: ProjectRepo;
  tasks: TaskRepo;
  habits: HabitRepo;
  habitLogs: HabitLogRepo;
  focusSessions: FocusSessionRepo;
  dayRecords: DayRecordRepo;
  dailyPlanItems: DailyPlanItemRepo;
  activityLog: ActivityLogRepo;
  metricCatalog: MetricCatalogRepo;
  /** Run fn in a single transaction. Nested calls share the outer transaction. */
  transaction<T>(fn: () => T): T;
}

export type ChangeEvent = {
  at: UtcInstant;
  command: string;
  entityType?: string;
  entityId?: string;
};
