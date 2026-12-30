import { describe, expect, it } from "vitest";
import { asLocalDate, newId, nowUtc } from "./ids.js";
import { computePlanSync, dedupePlanTasks, dueTodayTasks, overdueTasks } from "./today.js";
import type { DailyPlanItem, Task } from "./types.js";

function task(partial: Partial<Task>): Task {
  const now = nowUtc();
  return {
    id: newId(),
    title: "t",
    description: null,
    projectId: null,
    priority: "none",
    dueDate: null,
    status: "open",
    completedAt: null,
    completedLocalDate: null,
    completedTimeZoneId: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

describe("today filtering", () => {
  const today = asLocalDate("2025-12-24");

  it("includes due today and overdue separately", () => {
    const tasks = [
      task({ dueDate: today }),
      task({ dueDate: asLocalDate("2025-12-20") }),
      task({ dueDate: asLocalDate("2025-12-30") }),
    ];
    expect(dueTodayTasks(tasks, today)).toHaveLength(1);
    expect(overdueTasks(tasks, today)).toHaveLength(1);
  });

  it("dedupes by id", () => {
    const a = task({ id: newId() });
    expect(dedupePlanTasks([a], [a])).toHaveLength(1);
  });

  it("sync adds auto for due tasks and clears when deadline moves", () => {
    const due = task({ dueDate: today });
    const plannedOnly = task({ dueDate: asLocalDate("2025-12-30") });
    const now = nowUtc();
    const items: DailyPlanItem[] = [
      {
        id: newId(),
        dayRecordId: newId(),
        taskId: plannedOnly.id,
        manuallyAdded: true,
        automaticallyIncluded: true,
        sortOrder: 0,
        completedOnDateAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ];
    const sync = computePlanSync({
      localDate: today,
      isCurrentDay: true,
      openTasks: [due, plannedOnly],
      items,
    });
    expect(sync.toAddAuto).toContain(due.id);
    expect(sync.toClearAuto.some((c) => c.taskId === plannedOnly.id && c.remove === false)).toBe(true);
  });

  it("does not sync historical days", () => {
    const sync = computePlanSync({
      localDate: asLocalDate("2025-12-20"),
      isCurrentDay: false,
      openTasks: [task({ dueDate: asLocalDate("2025-12-20") })],
      items: [],
    });
    expect(sync.toAddAuto).toEqual([]);
  });
});
