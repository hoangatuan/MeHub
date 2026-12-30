import { assembleExport, type ExportBundle } from "./export.js";
import {
  assertCanStart,
  buildSession,
  discardSession,
  endEarly,
  reconcileExpired,
  remainingSeconds,
} from "./focus.js";
import { archiveInstantToLocalDate, assertHabitCheckAllowed, eligibleHabitsForDate } from "./habits.js";
import {
  addDays,
  asLocalDate,
  newId,
  nowUtc,
  trimRequired,
} from "./ids.js";
import { DEFAULT_METRIC_CATALOG } from "./metric-catalog.js";
import {
  aggregateHabitConsistency,
  averageFocusSeconds,
  currentHabitStreak,
  dailyPlanCompletionRate,
  focusSessionCount,
  habitCompletionRate,
  isValidFocusSession,
  longestFocusSeconds,
  longestFocusSession,
  projectProgress,
  tasksCompletedInRange,
  timeByKey,
  todayHabitCompletion,
  totalFocusSeconds,
} from "./metrics.js";
import type { ChangeEvent, UnitOfWork } from "./repos.js";
import { computePlanSync, dueTodayTasks, overdueTasks } from "./today.js";
import type {
  Area,
  DailyPlanItem,
  DayRecord,
  EntityId,
  FocusSession,
  Goal,
  GoalStatus,
  Habit,
  HabitLog,
  LocalDate,
  Project,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
  UtcInstant,
} from "./types.js";
import { DomainError } from "./types.js";

export type ClientContext = {
  localDate: LocalDate;
  timeZoneId: string;
  actor?: string;
  now?: UtcInstant;
};

type Listener = (event: ChangeEvent) => void;

function requireName(title: string, field = "title"): string {
  try {
    return trimRequired(title, field);
  } catch {
    throw new DomainError("validation", `${field} must be non-blank`);
  }
}

export function createApp(uow: UnitOfWork) {
  const listeners = new Set<Listener>();

  function emit(command: string, entityType?: string, entityId?: string) {
    const event: ChangeEvent = {
      at: nowUtc(),
      command,
      entityType,
      entityId,
    };
    for (const l of listeners) l(event);
  }

  function logActivity(
    command: string,
    entityType: string,
    entityId: EntityId | null,
    payload: unknown,
    actor: string,
  ) {
    uow.activityLog.insert({
      id: newId(),
      occurredAt: nowUtc(),
      actor,
      command,
      entityType,
      entityId,
      payload,
      idempotencyKey: null,
    });
  }

  function ensureMetricCatalog() {
    if (uow.metricCatalog.list().length === 0) {
      uow.metricCatalog.seedDefaults(DEFAULT_METRIC_CATALOG);
    }
  }

  function getOrCreateDay(localDate: LocalDate, now: UtcInstant): DayRecord {
    const existing = uow.dayRecords.getByDate(localDate);
    if (existing) return existing;
    const day: DayRecord = {
      id: newId(),
      localDate,
      energyRating: null,
      wentWell: null,
      improveTomorrow: null,
      createdAt: now,
      updatedAt: now,
    };
    uow.dayRecords.insert(day);
    return day;
  }

  function reconcileActive(now: UtcInstant): FocusSession | null {
    const active = uow.focusSessions.getActive();
    if (!active) return null;
    if (active.status !== "active") return null;
    const next = reconcileExpired(active, now);
    if (next !== active && next.status !== "active") {
      uow.focusSessions.update(next);
      logActivity("focus.reconcile", "FocusSession", next.id, { status: next.status }, "local");
      return null;
    }
    return next;
  }

  function syncTodayPlan(ctx: ClientContext) {
    const now = ctx.now ?? nowUtc();
    const day = getOrCreateDay(ctx.localDate, now);
    const items = uow.dailyPlanItems.listByDay(day.id);
    const openTasks = uow.tasks.listOpen();
    const sync = computePlanSync({
      localDate: ctx.localDate,
      isCurrentDay: true,
      openTasks,
      items,
    });

    let sortBase = items.reduce((m, i) => Math.max(m, i.sortOrder), -1) + 1;
    for (const taskId of sync.toAddAuto) {
      const existing = uow.dailyPlanItems.getByDayAndTask(day.id, taskId as EntityId);
      if (existing) {
        if (!existing.automaticallyIncluded) {
          uow.dailyPlanItems.update({
            ...existing,
            automaticallyIncluded: true,
            updatedAt: now,
          });
        }
      } else {
        uow.dailyPlanItems.insert({
          id: newId(),
          dayRecordId: day.id,
          taskId: taskId as EntityId,
          manuallyAdded: false,
          automaticallyIncluded: true,
          sortOrder: sortBase++,
          completedOnDateAt: null,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    for (const { taskId, remove } of sync.toClearAuto) {
      const existing = uow.dailyPlanItems.getByDayAndTask(day.id, taskId as EntityId);
      if (!existing) continue;
      if (remove) {
        uow.dailyPlanItems.delete(existing.id);
      } else {
        uow.dailyPlanItems.update({
          ...existing,
          automaticallyIncluded: false,
          updatedAt: now,
        });
      }
    }
  }

  function effectiveAreaId(project: Project | null, goal: Goal | null): EntityId | null {
    if (project?.areaId) return project.areaId;
    if (goal?.areaId) return goal.areaId;
    return null;
  }

  function touchPlanCompletion(task: Task, completed: boolean, ctx: ClientContext, now: UtcInstant) {
    const day = uow.dayRecords.getByDate(ctx.localDate);
    if (!day) return;
    const item = uow.dailyPlanItems.getByDayAndTask(day.id, task.id);
    if (!item) return;
    uow.dailyPlanItems.update({
      ...item,
      completedOnDateAt: completed ? now : null,
      updatedAt: now,
    });
  }

  ensureMetricCatalog();

  const app = {
    subscribe(listener: Listener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    // ——— Areas ———
    createArea(input: { name: string; color?: string | null; icon?: string | null }, ctx: ClientContext): Area {
      return uow.transaction(() => {
        const now = ctx.now ?? nowUtc();
        const area: Area = {
          id: newId(),
          name: requireName(input.name, "name"),
          color: input.color ?? null,
          icon: input.icon ?? null,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        uow.areas.insert(area);
        logActivity("area.create", "Area", area.id, { name: area.name }, ctx.actor ?? "local");
        emit("area.create", "Area", area.id);
        return area;
      });
    },

    updateArea(
      id: EntityId,
      patch: { name?: string; color?: string | null; icon?: string | null },
      ctx: ClientContext,
    ): Area {
      return uow.transaction(() => {
        const area = uow.areas.get(id);
        if (!area) throw new DomainError("not_found", "Area not found");
        const now = ctx.now ?? nowUtc();
        const next: Area = {
          ...area,
          name: patch.name !== undefined ? requireName(patch.name, "name") : area.name,
          color: patch.color !== undefined ? patch.color : area.color,
          icon: patch.icon !== undefined ? patch.icon : area.icon,
          updatedAt: now,
        };
        uow.areas.update(next);
        logActivity("area.update", "Area", id, patch, ctx.actor ?? "local");
        emit("area.update", "Area", id);
        return next;
      });
    },

    archiveArea(id: EntityId, ctx: ClientContext): Area {
      return uow.transaction(() => {
        const area = uow.areas.get(id);
        if (!area) throw new DomainError("not_found", "Area not found");
        const now = ctx.now ?? nowUtc();
        const next = { ...area, archivedAt: now, updatedAt: now };
        uow.areas.update(next);
        logActivity("area.archive", "Area", id, {}, ctx.actor ?? "local");
        emit("area.archive", "Area", id);
        return next;
      });
    },

    restoreArea(id: EntityId, ctx: ClientContext): Area {
      return uow.transaction(() => {
        const area = uow.areas.get(id);
        if (!area) throw new DomainError("not_found", "Area not found");
        const now = ctx.now ?? nowUtc();
        const next = { ...area, archivedAt: null, updatedAt: now };
        uow.areas.update(next);
        logActivity("area.restore", "Area", id, {}, ctx.actor ?? "local");
        emit("area.restore", "Area", id);
        return next;
      });
    },

    listAreas(): Area[] {
      return uow.areas.list();
    },

    // ——— Goals ———
    createGoal(
      input: {
        title: string;
        description?: string | null;
        areaId?: EntityId | null;
        targetDate?: LocalDate | null;
      },
      ctx: ClientContext,
    ): Goal {
      return uow.transaction(() => {
        if (input.areaId && !uow.areas.get(input.areaId)) {
          throw new DomainError("validation", "Area does not exist");
        }
        const now = ctx.now ?? nowUtc();
        const goal: Goal = {
          id: newId(),
          title: requireName(input.title),
          description: input.description ?? null,
          areaId: input.areaId ?? null,
          targetDate: input.targetDate ?? null,
          status: "active",
          createdAt: now,
          updatedAt: now,
        };
        uow.goals.insert(goal);
        logActivity("goal.create", "Goal", goal.id, { title: goal.title }, ctx.actor ?? "local");
        emit("goal.create", "Goal", goal.id);
        return goal;
      });
    },

    updateGoal(
      id: EntityId,
      patch: {
        title?: string;
        description?: string | null;
        areaId?: EntityId | null;
        targetDate?: LocalDate | null;
        status?: GoalStatus;
      },
      ctx: ClientContext,
    ): Goal {
      return uow.transaction(() => {
        const goal = uow.goals.get(id);
        if (!goal) throw new DomainError("not_found", "Goal not found");
        if (patch.areaId && !uow.areas.get(patch.areaId)) {
          throw new DomainError("validation", "Area does not exist");
        }
        const now = ctx.now ?? nowUtc();
        const next: Goal = {
          ...goal,
          title: patch.title !== undefined ? requireName(patch.title) : goal.title,
          description: patch.description !== undefined ? patch.description : goal.description,
          areaId: patch.areaId !== undefined ? patch.areaId : goal.areaId,
          targetDate: patch.targetDate !== undefined ? patch.targetDate : goal.targetDate,
          status: patch.status ?? goal.status,
          updatedAt: now,
        };
        uow.goals.update(next);
        logActivity("goal.update", "Goal", id, patch, ctx.actor ?? "local");
        emit("goal.update", "Goal", id);
        return next;
      });
    },

    listGoals(): Goal[] {
      return uow.goals.list();
    },

    getGoalView(id: EntityId) {
      const goal = uow.goals.get(id);
      if (!goal) throw new DomainError("not_found", "Goal not found");
      const projects = uow.projects.listByGoal(id).map((p) => {
        const tasks = uow.tasks.listByProject(p.id);
        return { project: p, progress: projectProgress(tasks) };
      });
      return { goal, projects };
    },

    listGoalsView() {
      return uow.goals.list().map((goal) => {
        const projects = uow.projects.listByGoal(goal.id).map((p) => {
          const tasks = uow.tasks.listByProject(p.id);
          return { project: p, progress: projectProgress(tasks) };
        });
        return { goal, projects };
      });
    },

    // ——— Projects ———
    createProject(
      input: {
        title: string;
        description?: string | null;
        areaId?: EntityId | null;
        goalId?: EntityId | null;
        dueDate?: LocalDate | null;
      },
      ctx: ClientContext,
    ): Project {
      return uow.transaction(() => {
        if (input.areaId && !uow.areas.get(input.areaId)) {
          throw new DomainError("validation", "Area does not exist");
        }
        if (input.goalId && !uow.goals.get(input.goalId)) {
          throw new DomainError("validation", "Goal does not exist");
        }
        const now = ctx.now ?? nowUtc();
        const project: Project = {
          id: newId(),
          title: requireName(input.title),
          description: input.description ?? null,
          areaId: input.areaId ?? null,
          goalId: input.goalId ?? null,
          dueDate: input.dueDate ?? null,
          status: "active",
          createdAt: now,
          updatedAt: now,
        };
        uow.projects.insert(project);
        logActivity("project.create", "Project", project.id, { title: project.title }, ctx.actor ?? "local");
        emit("project.create", "Project", project.id);
        return project;
      });
    },

    updateProject(
      id: EntityId,
      patch: {
        title?: string;
        description?: string | null;
        areaId?: EntityId | null;
        goalId?: EntityId | null;
        dueDate?: LocalDate | null;
        status?: ProjectStatus;
      },
      ctx: ClientContext,
    ): Project {
      return uow.transaction(() => {
        const project = uow.projects.get(id);
        if (!project) throw new DomainError("not_found", "Project not found");
        const now = ctx.now ?? nowUtc();
        const next: Project = {
          ...project,
          title: patch.title !== undefined ? requireName(patch.title) : project.title,
          description: patch.description !== undefined ? patch.description : project.description,
          areaId: patch.areaId !== undefined ? patch.areaId : project.areaId,
          goalId: patch.goalId !== undefined ? patch.goalId : project.goalId,
          dueDate: patch.dueDate !== undefined ? patch.dueDate : project.dueDate,
          status: patch.status ?? project.status,
          updatedAt: now,
        };
        uow.projects.update(next);
        logActivity("project.update", "Project", id, patch, ctx.actor ?? "local");
        emit("project.update", "Project", id);
        return next;
      });
    },

    listProjects(): Project[] {
      return uow.projects.list();
    },

    // ——— Tasks ———
    createTask(
      input: {
        title: string;
        description?: string | null;
        projectId?: EntityId | null;
        priority?: TaskPriority;
        dueDate?: LocalDate | null;
      },
      ctx: ClientContext,
    ): Task {
      return uow.transaction(() => {
        if (input.projectId && !uow.projects.get(input.projectId)) {
          throw new DomainError("validation", "Project does not exist");
        }
        const now = ctx.now ?? nowUtc();
        const task: Task = {
          id: newId(),
          title: requireName(input.title),
          description: input.description ?? null,
          projectId: input.projectId ?? null,
          priority: input.priority ?? "none",
          dueDate: input.dueDate ?? null,
          status: "open",
          completedAt: null,
          completedLocalDate: null,
          completedTimeZoneId: null,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        uow.tasks.insert(task);
        syncTodayPlan(ctx);
        logActivity("task.create", "Task", task.id, { title: task.title }, ctx.actor ?? "local");
        emit("task.create", "Task", task.id);
        return task;
      });
    },

    updateTask(
      id: EntityId,
      patch: {
        title?: string;
        description?: string | null;
        projectId?: EntityId | null;
        priority?: TaskPriority;
        dueDate?: LocalDate | null;
        status?: TaskStatus;
      },
      ctx: ClientContext,
    ): Task {
      return uow.transaction(() => {
        const task = uow.tasks.get(id);
        if (!task) throw new DomainError("not_found", "Task not found");
        if (patch.projectId && !uow.projects.get(patch.projectId)) {
          throw new DomainError("validation", "Project does not exist");
        }
        const now = ctx.now ?? nowUtc();
        let next: Task = {
          ...task,
          title: patch.title !== undefined ? requireName(patch.title) : task.title,
          description: patch.description !== undefined ? patch.description : task.description,
          projectId: patch.projectId !== undefined ? patch.projectId : task.projectId,
          priority: patch.priority ?? task.priority,
          dueDate: patch.dueDate !== undefined ? patch.dueDate : task.dueDate,
          status: patch.status ?? task.status,
          updatedAt: now,
        };

        if (patch.status === "completed" && task.status !== "completed") {
          next = {
            ...next,
            status: "completed",
            completedAt: now,
            completedLocalDate: ctx.localDate,
            completedTimeZoneId: ctx.timeZoneId,
          };
          touchPlanCompletion(next, true, ctx, now);
        } else if (patch.status === "open" && task.status === "completed") {
          next = {
            ...next,
            status: "open",
            completedAt: null,
            completedLocalDate: null,
            completedTimeZoneId: null,
          };
          touchPlanCompletion(next, false, ctx, now);
        } else if (patch.status === "archived") {
          next = { ...next, status: "archived", archivedAt: now };
        } else if (patch.status === "open" && task.status === "archived") {
          next = {
            ...next,
            status: task.completedAt ? "completed" : "open",
            archivedAt: null,
          };
        }

        uow.tasks.update(next);
        syncTodayPlan(ctx);
        logActivity("task.update", "Task", id, patch, ctx.actor ?? "local");
        emit("task.update", "Task", id);
        return next;
      });
    },

    completeTask(id: EntityId, ctx: ClientContext): Task {
      return app.updateTask(id, { status: "completed" }, ctx);
    },

    reopenTask(id: EntityId, ctx: ClientContext): Task {
      return app.updateTask(id, { status: "open" }, ctx);
    },

    archiveTask(id: EntityId, ctx: ClientContext): Task {
      return app.updateTask(id, { status: "archived" }, ctx);
    },

    restoreTask(id: EntityId, ctx: ClientContext): Task {
      return app.updateTask(id, { status: "open" }, ctx);
    },

    listTasks(filter?: "inbox" | "open" | "scheduled" | "completed" | "archived"): Task[] {
      const all = uow.tasks.list();
      switch (filter) {
        case "inbox":
          return all.filter((t) => t.status === "open" && t.projectId == null);
        case "open":
          return all.filter((t) => t.status === "open");
        case "scheduled":
          return all.filter((t) => t.status === "open" && t.dueDate != null);
        case "completed":
          return all.filter((t) => t.status === "completed");
        case "archived":
          return all.filter((t) => t.status === "archived");
        default:
          return all;
      }
    },

    listTasksView(filter?: "inbox" | "open" | "scheduled" | "completed" | "archived") {
      const projects = new Map(uow.projects.list().map((p) => [p.id, p]));
      const goals = new Map(uow.goals.list().map((g) => [g.id, g]));
      const areas = new Map(uow.areas.list().map((a) => [a.id, a]));
      return app.listTasks(filter).map((task) => {
        const project = task.projectId ? projects.get(task.projectId) ?? null : null;
        const goal = project?.goalId ? goals.get(project.goalId) ?? null : null;
        const areaId = effectiveAreaId(project, goal);
        const area = areaId ? areas.get(areaId) ?? null : null;
        return {
          ...task,
          display: {
            projectTitle: project?.title ?? null,
            projectId: project?.id ?? null,
            areaName: area?.name ?? null,
            areaColor: area?.color ?? null,
          },
        };
      });
    },

    openTaskCount(): number {
      return uow.tasks.listOpen().length;
    },

    // ——— Today / plan ———
    getToday(ctx: ClientContext, date?: LocalDate) {
      return uow.transaction(() => {
        const localDate = date ?? ctx.localDate;
        const isCurrent = localDate === ctx.localDate;
        const now = ctx.now ?? nowUtc();
        reconcileActive(now);

        if (isCurrent) {
          getOrCreateDay(localDate, now);
          syncTodayPlan({ ...ctx, localDate });
        }

        const day = uow.dayRecords.getByDate(localDate);
        let items = day ? uow.dailyPlanItems.listByDay(day.id) : [];
        const tasks = uow.tasks.list();
        const taskById = new Map(tasks.map((t) => [t.id, t]));
        const projects = new Map(uow.projects.list().map((p) => [p.id, p]));
        const goals = new Map(uow.goals.list().map((g) => [g.id, g]));
        const areas = new Map(uow.areas.list().map((a) => [a.id, a]));

        if (isCurrent) {
          for (const item of items) {
            const task = taskById.get(item.taskId);
            if (task?.completedLocalDate === localDate && !item.completedOnDateAt) {
              const repaired = { ...item, completedOnDateAt: task.completedAt ?? now, updatedAt: now };
              uow.dailyPlanItems.update(repaired);
            }
          }
          items = day ? uow.dailyPlanItems.listByDay(day.id) : [];
        }

        const displayFor = (task: Task) => {
          const project = task.projectId ? projects.get(task.projectId) ?? null : null;
          const goal = project?.goalId ? goals.get(project.goalId) ?? null : null;
          const areaId = effectiveAreaId(project, goal);
          const area = areaId ? areas.get(areaId) ?? null : null;
          return {
            projectTitle: project?.title ?? null,
            projectId: project?.id ?? null,
            areaName: area?.name ?? null,
            areaColor: area?.color ?? null,
          };
        };

        const plan = items
          .map((item) => {
            const task = taskById.get(item.taskId);
            if (!task) return null;
            return {
              item,
              task,
              display: displayFor(task),
              badges: {
                due: task.dueDate === localDate,
                planned: item.manuallyAdded,
              },
            };
          })
          .filter(Boolean)
          .sort((a, b) => a!.item.sortOrder - b!.item.sortOrder);

        const overdue = isCurrent
          ? overdueTasks(tasks, localDate).map((task) => ({ ...task, display: displayFor(task) }))
          : [];
        const focusSessions = uow.focusSessions.listByLocalDate(localDate).filter(
          (s) => s.status === "completed" || s.status === "endedEarly",
        );
        const focusSeconds = totalFocusSeconds(focusSessions);

        const archiveMap = new Map(
          uow.habits.list().map((h) => [h.id, archiveInstantToLocalDate(h.archivedAt, ctx.timeZoneId)]),
        );
        const habits = eligibleHabitsForDate(uow.habits.list(), localDate, ctx.localDate, archiveMap);
        const logs = uow.habitLogs.listByDate(localDate);
        const habitStats = todayHabitCompletion(habits, logs);

        const planCompleted = items.filter((i) => i.completedOnDateAt != null).length;

        return {
          localDate,
          day,
          plan,
          overdue,
          summary: {
            planCompleted,
            planTotal: items.length,
            focusSeconds,
            focusSessions: focusSessions.length,
            habitsCompleted: habitStats.completed,
            habitsTotal: habitStats.total,
          },
          habits: habits.map((h) => {
            const archiveDate = archiveMap.get(h.id) ?? null;
            const habitLogs = uow.habitLogs.listByHabit(h.id);
            const area = h.areaId ? areas.get(h.areaId) ?? null : null;
            return {
              habit: h,
              completed: logs.some((l) => l.habitId === h.id),
              streak: currentHabitStreak(h, habitLogs, ctx.localDate, archiveDate),
              areaName: area?.name ?? null,
              areaColor: area?.color ?? null,
            };
          }),
          activeFocus: (() => {
            const active = uow.focusSessions.getActive();
            if (!active) return null;
            return {
              session: active,
              remainingSeconds: remainingSeconds(active, now),
            };
          })(),
          focusHistory: uow.focusSessions.listByLocalDate(localDate),
        };
      });
    },

    addTaskToPlan(taskId: EntityId, ctx: ClientContext): DailyPlanItem {
      return uow.transaction(() => {
        const task = uow.tasks.get(taskId);
        if (!task) throw new DomainError("not_found", "Task not found");
        const now = ctx.now ?? nowUtc();
        const day = getOrCreateDay(ctx.localDate, now);
        const existing = uow.dailyPlanItems.getByDayAndTask(day.id, taskId);
        if (existing) {
          const next = {
            ...existing,
            manuallyAdded: true,
            updatedAt: now,
          };
          uow.dailyPlanItems.update(next);
          logActivity("plan.add", "DailyPlanItem", next.id, { taskId }, ctx.actor ?? "local");
          emit("plan.add", "DailyPlanItem", next.id);
          return next;
        }
        const items = uow.dailyPlanItems.listByDay(day.id);
        const sortOrder = items.reduce((m, i) => Math.max(m, i.sortOrder), -1) + 1;
        const auto = task.status === "open" && task.dueDate === ctx.localDate;
        const item: DailyPlanItem = {
          id: newId(),
          dayRecordId: day.id,
          taskId,
          manuallyAdded: true,
          automaticallyIncluded: auto,
          sortOrder,
          completedOnDateAt:
            task.completedLocalDate === ctx.localDate ? (task.completedAt ?? now) : null,
          createdAt: now,
          updatedAt: now,
        };
        uow.dailyPlanItems.insert(item);
        logActivity("plan.add", "DailyPlanItem", item.id, { taskId }, ctx.actor ?? "local");
        emit("plan.add", "DailyPlanItem", item.id);
        return item;
      });
    },

    removeTaskFromPlan(taskId: EntityId, ctx: ClientContext): void {
      uow.transaction(() => {
        const day = uow.dayRecords.getByDate(ctx.localDate);
        if (!day) return;
        const item = uow.dailyPlanItems.getByDayAndTask(day.id, taskId);
        if (!item) return;
        const now = ctx.now ?? nowUtc();
        const stillDue =
          (() => {
            const task = uow.tasks.get(taskId);
            return task?.status === "open" && task.dueDate === ctx.localDate;
          })();
        if (stillDue || item.completedOnDateAt) {
          uow.dailyPlanItems.update({
            ...item,
            manuallyAdded: false,
            automaticallyIncluded: stillDue ? true : item.automaticallyIncluded,
            updatedAt: now,
          });
        } else {
          uow.dailyPlanItems.delete(item.id);
        }
        logActivity("plan.remove", "DailyPlanItem", item.id, { taskId }, ctx.actor ?? "local");
        emit("plan.remove", "DailyPlanItem", item.id);
      });
    },

    reorderPlan(taskIds: EntityId[], ctx: ClientContext): void {
      uow.transaction(() => {
        const day = getOrCreateDay(ctx.localDate, ctx.now ?? nowUtc());
        const now = ctx.now ?? nowUtc();
        taskIds.forEach((taskId, index) => {
          const item = uow.dailyPlanItems.getByDayAndTask(day.id, taskId);
          if (item) {
            uow.dailyPlanItems.update({ ...item, sortOrder: index, updatedAt: now });
          }
        });
        emit("plan.reorder", "DayRecord", day.id);
      });
    },

    // ——— Focus ———
    startFocus(
      input: {
        targetDurationSeconds: number;
        taskId?: EntityId | null;
        projectId?: EntityId | null;
      },
      ctx: ClientContext,
    ): FocusSession {
      return uow.transaction(() => {
        const now = ctx.now ?? nowUtc();
        reconcileActive(now);
        assertCanStart(uow.focusSessions.getActive());

        let projectId = input.projectId ?? null;
        let areaId: EntityId | null = null;
        if (input.taskId) {
          const task = uow.tasks.get(input.taskId);
          if (!task) throw new DomainError("not_found", "Task not found");
          projectId = task.projectId ?? projectId;
        }
        if (projectId) {
          const project = uow.projects.get(projectId);
          const goal = project?.goalId ? uow.goals.get(project.goalId) : null;
          areaId = effectiveAreaId(project ?? null, goal ?? null);
        }

        const session = buildSession({
          id: newId(),
          taskId: input.taskId ?? null,
          projectId,
          areaId,
          startedAt: now,
          startedLocalDate: ctx.localDate,
          startedTimeZoneId: ctx.timeZoneId,
          targetDurationSeconds: input.targetDurationSeconds,
          now,
        });
        uow.focusSessions.insert(session);
        getOrCreateDay(ctx.localDate, now);
        logActivity("focus.start", "FocusSession", session.id, {
          targetDurationSeconds: session.targetDurationSeconds,
        }, ctx.actor ?? "local");
        emit("focus.start", "FocusSession", session.id);
        return session;
      });
    },

    endFocusEarly(ctx: ClientContext): FocusSession {
      return uow.transaction(() => {
        const now = ctx.now ?? nowUtc();
        const active = reconcileActive(now) ?? uow.focusSessions.getActive();
        if (!active || active.status !== "active") {
          // may have just reconciled to completed
          const latest = uow.focusSessions.getActive();
          if (!latest) {
            const sessions = uow.focusSessions.listByLocalDate(ctx.localDate);
            const last = sessions[0];
            if (last && last.status === "completed") return last;
            throw new DomainError("not_found", "No active focus session");
          }
        }
        const current = uow.focusSessions.getActive();
        if (!current || current.status !== "active") {
          throw new DomainError("not_found", "No active focus session");
        }
        const next = endEarly(current, now);
        uow.focusSessions.update(next);
        logActivity("focus.endEarly", "FocusSession", next.id, {
          actualDurationSeconds: next.actualDurationSeconds,
        }, ctx.actor ?? "local");
        emit("focus.endEarly", "FocusSession", next.id);
        return next;
      });
    },

    discardFocus(ctx: ClientContext): FocusSession {
      return uow.transaction(() => {
        const now = ctx.now ?? nowUtc();
        reconcileActive(now);
        const active = uow.focusSessions.getActive();
        if (!active || active.status !== "active") {
          throw new DomainError("not_found", "No active focus session");
        }
        const next = discardSession(active, now);
        uow.focusSessions.update(next);
        logActivity("focus.discard", "FocusSession", next.id, {}, ctx.actor ?? "local");
        emit("focus.discard", "FocusSession", next.id);
        return next;
      });
    },

    getActiveFocus(ctx: ClientContext) {
      const now = ctx.now ?? nowUtc();
      return uow.transaction(() => {
        reconcileActive(now);
        const active = uow.focusSessions.getActive();
        if (!active) return null;
        return { session: active, remainingSeconds: remainingSeconds(active, now) };
      });
    },

    // ——— Habits ———
    createHabit(
      input: { title: string; areaId?: EntityId | null; startDate?: LocalDate },
      ctx: ClientContext,
    ): Habit {
      return uow.transaction(() => {
        if (input.areaId && !uow.areas.get(input.areaId)) {
          throw new DomainError("validation", "Area does not exist");
        }
        const now = ctx.now ?? nowUtc();
        const habit: Habit = {
          id: newId(),
          title: requireName(input.title),
          areaId: input.areaId ?? null,
          startDate: input.startDate ?? ctx.localDate,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        uow.habits.insert(habit);
        logActivity("habit.create", "Habit", habit.id, { title: habit.title }, ctx.actor ?? "local");
        emit("habit.create", "Habit", habit.id);
        return habit;
      });
    },

    updateHabit(
      id: EntityId,
      patch: { title?: string; areaId?: EntityId | null; startDate?: LocalDate },
      ctx: ClientContext,
    ): Habit {
      return uow.transaction(() => {
        const habit = uow.habits.get(id);
        if (!habit) throw new DomainError("not_found", "Habit not found");
        const now = ctx.now ?? nowUtc();
        const next: Habit = {
          ...habit,
          title: patch.title !== undefined ? requireName(patch.title) : habit.title,
          areaId: patch.areaId !== undefined ? patch.areaId : habit.areaId,
          startDate: patch.startDate ?? habit.startDate,
          updatedAt: now,
        };
        uow.habits.update(next);
        logActivity("habit.update", "Habit", id, patch, ctx.actor ?? "local");
        emit("habit.update", "Habit", id);
        return next;
      });
    },

    archiveHabit(id: EntityId, ctx: ClientContext): Habit {
      return uow.transaction(() => {
        const habit = uow.habits.get(id);
        if (!habit) throw new DomainError("not_found", "Habit not found");
        const now = ctx.now ?? nowUtc();
        const next = { ...habit, archivedAt: now, updatedAt: now };
        uow.habits.update(next);
        logActivity("habit.archive", "Habit", id, {}, ctx.actor ?? "local");
        emit("habit.archive", "Habit", id);
        return next;
      });
    },

    restoreHabit(id: EntityId, ctx: ClientContext): Habit {
      return uow.transaction(() => {
        const habit = uow.habits.get(id);
        if (!habit) throw new DomainError("not_found", "Habit not found");
        const now = ctx.now ?? nowUtc();
        const next = { ...habit, archivedAt: null, updatedAt: now };
        uow.habits.update(next);
        logActivity("habit.restore", "Habit", id, {}, ctx.actor ?? "local");
        emit("habit.restore", "Habit", id);
        return next;
      });
    },

    checkHabit(habitId: EntityId, localDate: LocalDate, ctx: ClientContext): HabitLog {
      return uow.transaction(() => {
        const habit = uow.habits.get(habitId);
        if (!habit) throw new DomainError("not_found", "Habit not found");
        const archiveDate = archiveInstantToLocalDate(habit.archivedAt, ctx.timeZoneId);
        assertHabitCheckAllowed(habit, localDate, ctx.localDate, archiveDate);
        const existing = uow.habitLogs.get(habitId, localDate);
        if (existing) return existing;
        const now = ctx.now ?? nowUtc();
        getOrCreateDay(localDate, now);
        const log: HabitLog = {
          id: newId(),
          habitId,
          localDate,
          completedAt: now,
        };
        uow.habitLogs.insert(log);
        logActivity("habit.check", "HabitLog", log.id, { habitId, localDate }, ctx.actor ?? "local");
        emit("habit.check", "HabitLog", log.id);
        return log;
      });
    },

    uncheckHabit(habitId: EntityId, localDate: LocalDate, ctx: ClientContext): void {
      uow.transaction(() => {
        const habit = uow.habits.get(habitId);
        if (!habit) throw new DomainError("not_found", "Habit not found");
        const archiveDate = archiveInstantToLocalDate(habit.archivedAt, ctx.timeZoneId);
        assertHabitCheckAllowed(habit, localDate, ctx.localDate, archiveDate);
        uow.habitLogs.delete(habitId, localDate);
        logActivity("habit.uncheck", "HabitLog", habitId, { localDate }, ctx.actor ?? "local");
        emit("habit.uncheck", "Habit", habitId);
      });
    },

    listHabitsView(ctx: ClientContext) {
      const habits = uow.habits.list();
      const from = addDays(ctx.localDate, -30);
      return habits.map((habit) => {
        const archiveDate = archiveInstantToLocalDate(habit.archivedAt, ctx.timeZoneId);
        const logs = uow.habitLogs.listByHabit(habit.id);
        const rate = habitCompletionRate(habit, logs, from, ctx.localDate, ctx.localDate, archiveDate);
        const streak = currentHabitStreak(habit, logs, ctx.localDate, archiveDate);
        const heatmapFrom = addDays(ctx.localDate, -15 * 7 + 1);
        const heatmapDates: LocalDate[] = [];
        let d = heatmapFrom;
        while (d <= ctx.localDate) {
          heatmapDates.push(d);
          d = addDays(d, 1);
        }
        const completed = new Set(logs.map((l) => l.localDate));
        const area = habit.areaId ? uow.areas.get(habit.areaId) : null;
        return {
          habit,
          streak,
          rate30d: rate,
          heatmap: heatmapDates.map((date) => ({
            date,
            completed: completed.has(date),
            eligible: date >= habit.startDate && (!archiveDate || date < archiveDate),
          })),
          completedToday: completed.has(ctx.localDate),
          areaName: area?.name ?? null,
          areaColor: area?.color ?? null,
        };
      });
    },

    // ——— Review ———
    saveReflection(
      input: {
        localDate?: LocalDate;
        energyRating?: number | null;
        wentWell?: string | null;
        improveTomorrow?: string | null;
      },
      ctx: ClientContext,
    ): DayRecord {
      return uow.transaction(() => {
        const localDate = input.localDate ?? ctx.localDate;
        const now = ctx.now ?? nowUtc();
        if (input.energyRating != null && (input.energyRating < 1 || input.energyRating > 5)) {
          throw new DomainError("validation", "Energy rating must be 1–5");
        }
        const day = getOrCreateDay(localDate, now);
        const next: DayRecord = {
          ...day,
          energyRating: input.energyRating !== undefined ? input.energyRating : day.energyRating,
          wentWell: input.wentWell !== undefined ? input.wentWell : day.wentWell,
          improveTomorrow:
            input.improveTomorrow !== undefined ? input.improveTomorrow : day.improveTomorrow,
          updatedAt: now,
        };
        uow.dayRecords.update(next);
        logActivity("review.save", "DayRecord", next.id, { localDate }, ctx.actor ?? "local");
        emit("review.save", "DayRecord", next.id);
        return next;
      });
    },

    getReview(localDate: LocalDate, ctx: ClientContext) {
      return app.getToday(ctx, localDate);
    },

    // ——— Insights ———
    getInsights(range: "today" | "7d" | "30d", ctx: ClientContext) {
      const to = ctx.localDate;
      const from =
        range === "today" ? to : range === "7d" ? addDays(to, -6) : addDays(to, -29);

      const sessions = uow.focusSessions.listInRange(from, to);
      const tasks = uow.tasks.list();
      const taskById = new Map(tasks.map((t) => [t.id, t]));
      const planItems: DailyPlanItem[] = [];
      const planTrend: Array<{ date: LocalDate; rate: number | null }> = [];
      for (let d = from; d <= to; d = addDays(d, 1)) {
        const dayItems = uow.dailyPlanItems.listByDate(d).map((item) => {
          const task = taskById.get(item.taskId);
          const done = item.completedOnDateAt != null || task?.completedLocalDate === d;
          return { ...item, completedOnDateAt: done ? (item.completedOnDateAt ?? task?.completedAt ?? null) : null };
        });
        planItems.push(...dayItems);
        planTrend.push({ date: d, rate: dailyPlanCompletionRate(dayItems) });
      }

      const areas = new Map(uow.areas.list().map((a) => [a.id, a]));
      const projects = new Map(uow.projects.list().map((p) => [p.id, p]));

      const byDay = new Map<string, number>();
      for (const s of sessions) {
        if (s.status !== "completed" && s.status !== "endedEarly") continue;
        if (!(s.actualDurationSeconds && s.actualDurationSeconds > 0)) continue;
        byDay.set(
          s.startedLocalDate,
          (byDay.get(s.startedLocalDate) ?? 0) + s.actualDurationSeconds,
        );
      }

      const byArea = timeByKey(sessions, (s) => (s.areaId as string) ?? "unassigned");
      const byProject = timeByKey(sessions, (s) => (s.projectId as string) ?? "unassigned");

      const habits = uow.habits.list();
      const logs = uow.habitLogs.listInRange(from, to);
      const archiveMap = new Map(
        habits.map((h) => [h.id, archiveInstantToLocalDate(h.archivedAt, ctx.timeZoneId)]),
      );

      return {
        range,
        from,
        to,
        focus: {
          totalSeconds: totalFocusSeconds(sessions),
          sessionCount: focusSessionCount(sessions),
          averageSeconds: averageFocusSeconds(sessions),
          longestSeconds: longestFocusSeconds(sessions),
          longest: (() => {
            const session = longestFocusSession(sessions.filter(isValidFocusSession));
            if (!session) return null;
            const task = session.taskId ? uow.tasks.get(session.taskId) : null;
            return {
              seconds: session.actualDurationSeconds ?? 0,
              localDate: session.startedLocalDate,
              taskTitle: task?.title ?? null,
            };
          })(),
          byDay: (() => {
            const days: Array<{ date: LocalDate; seconds: number }> = [];
            for (let d = from; d <= to; d = addDays(d, 1)) {
              days.push({ date: d, seconds: byDay.get(d) ?? 0 });
            }
            return days;
          })(),
          byArea: [...byArea.entries()].map(([id, seconds]) => ({
            id,
            name: id === "unassigned" ? "Unassigned" : areas.get(id as EntityId)?.name ?? id,
            color: id === "unassigned" ? null : areas.get(id as EntityId)?.color ?? null,
            seconds,
          })),
          byProject: [...byProject.entries()].map(([id, seconds]) => ({
            id,
            name: id === "unassigned" ? "Unassigned" : projects.get(id as EntityId)?.title ?? id,
            seconds,
          })),
        },
        tasks: {
          completed: tasksCompletedInRange(tasks, from, to),
          planCompletionRate: dailyPlanCompletionRate(planItems),
          planTrend,
        },
        habits: {
          consistency: aggregateHabitConsistency(habits, logs, from, to, ctx.localDate, archiveMap),
          perHabit: habits.map((h) => {
            const habitLogs = uow.habitLogs.listByHabit(h.id);
            return {
              habit: h,
              rate: habitCompletionRate(
                h,
                habitLogs,
                addDays(ctx.localDate, -30),
                ctx.localDate,
                ctx.localDate,
                archiveMap.get(h.id) ?? null,
              ),
              streak: currentHabitStreak(h, habitLogs, ctx.localDate, archiveMap.get(h.id) ?? null),
            };
          }),
        },
      };
    },

    // ——— Export ———
    exportAll(): ExportBundle {
      const areas = uow.areas.list();
      const goals = uow.goals.list();
      const projects = uow.projects.list();
      const tasks = uow.tasks.list();
      const habits = uow.habits.list();
      const habitLogs = habits.flatMap((h) => uow.habitLogs.listByHabit(h.id));
      // Focus: gather via date range wide enough — list all by scanning habit of days from earliest
      const focusSessions = uow.focusSessions.listInRange(
        asLocalDate("1970-01-01"),
        asLocalDate("2100-01-01"),
      );
      const dayRecords = uow.dayRecords.list();
      const dailyPlanItems = dayRecords.flatMap((day) => uow.dailyPlanItems.listByDay(day.id));
      return assembleExport({
        areas,
        goals,
        projects,
        tasks,
        habits,
        habitLogs,
        focusSessions,
        dayRecords,
        dailyPlanItems,
      });
    },

    dueTodayTasks,
    overdueTasks: (ctx: ClientContext) => overdueTasks(uow.tasks.list(), ctx.localDate),
  };

  return app;
}

export type App = ReturnType<typeof createApp>;
