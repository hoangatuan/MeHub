import { compareLocalDates } from "./ids.js";
import type { DailyPlanItem, LocalDate, Task } from "./types.js";

export type PlanSyncAction =
  | { type: "ensure_auto"; taskId: string }
  | { type: "clear_auto"; taskId: string; removeIfOrphan: boolean }
  | { type: "noop" };

/** Open tasks due on the given local date. */
export function dueTodayTasks(tasks: Task[], localDate: LocalDate): Task[] {
  return tasks.filter(
    (t) => t.status === "open" && t.dueDate != null && t.dueDate === localDate,
  );
}

/** Open tasks with dueDate before localDate. */
export function overdueTasks(tasks: Task[], localDate: LocalDate): Task[] {
  return tasks.filter(
    (t) =>
      t.status === "open" &&
      t.dueDate != null &&
      compareLocalDates(t.dueDate, localDate) < 0,
  );
}

/**
 * Compute sync for current-day automatic inclusion.
 * Historical days are never synced this way.
 */
export function computePlanSync(args: {
  localDate: LocalDate;
  isCurrentDay: boolean;
  openTasks: Task[];
  items: DailyPlanItem[];
}): {
  dueTaskIds: Set<string>;
  toAddAuto: string[];
  toClearAuto: Array<{ taskId: string; remove: boolean }>;
} {
  const due = new Set(
    args.isCurrentDay
      ? dueTodayTasks(args.openTasks, args.localDate).map((t) => t.id as string)
      : [],
  );
  const byTask = new Map(args.items.map((i) => [i.taskId as string, i]));
  const toAddAuto: string[] = [];
  const toClearAuto: Array<{ taskId: string; remove: boolean }> = [];

  if (!args.isCurrentDay) {
    return { dueTaskIds: due, toAddAuto, toClearAuto };
  }

  for (const taskId of due) {
    const item = byTask.get(taskId);
    if (!item) {
      toAddAuto.push(taskId);
    } else if (!item.automaticallyIncluded) {
      toAddAuto.push(taskId); // caller sets flag true
    }
  }

  for (const item of args.items) {
    const taskId = item.taskId as string;
    if (item.automaticallyIncluded && !due.has(taskId)) {
      const keep =
        item.manuallyAdded || item.completedOnDateAt != null;
      toClearAuto.push({ taskId, remove: !keep });
    }
  }

  return { dueTaskIds: due, toAddAuto, toClearAuto };
}

/** Deduplicated plan view: one row per task. */
export function dedupePlanTasks<T extends { id: string }>(
  due: T[],
  planned: T[],
): T[] {
  const map = new Map<string, T>();
  for (const t of planned) map.set(t.id, t);
  for (const t of due) map.set(t.id, t);
  return [...map.values()];
}

export function shouldShowBothBadges(
  task: Task,
  item: DailyPlanItem | undefined,
  localDate: LocalDate,
): { due: boolean; planned: boolean } {
  const due = task.status === "open" && task.dueDate === localDate;
  const planned = !!item?.manuallyAdded;
  return { due, planned };
}
