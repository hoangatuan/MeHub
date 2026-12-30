import { describe, expect, it } from "vitest";
import { asLocalDate, newId, nowUtc } from "./ids.js";
import {
  averageFocusSeconds,
  currentHabitStreak,
  dailyPlanCompletionRate,
  habitCompletionRate,
  longestFocusSeconds,
  projectProgress,
  totalFocusSeconds,
} from "./metrics.js";
import type { DailyPlanItem, FocusSession, Habit, HabitLog, Task } from "./types.js";

function task(partial: Partial<Task> & Pick<Task, "status">): Task {
  const now = nowUtc();
  return {
    id: newId(),
    title: "t",
    description: null,
    projectId: null,
    priority: "none",
    dueDate: null,
    completedAt: null,
    completedLocalDate: null,
    completedTimeZoneId: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

function session(partial: Partial<FocusSession> & Pick<FocusSession, "status" | "actualDurationSeconds">): FocusSession {
  const now = nowUtc();
  return {
    id: newId(),
    taskId: null,
    projectId: null,
    areaId: null,
    startedAt: now,
    startedLocalDate: asLocalDate("2025-12-24"),
    startedTimeZoneId: "UTC",
    expectedEndAt: now,
    endedAt: now,
    targetDurationSeconds: 1500,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

describe("projectProgress", () => {
  it("returns null ratio when no tasks", () => {
    expect(projectProgress([]).ratio).toBeNull();
  });

  it("counts completed non-archived", () => {
    const p = projectProgress([
      task({ status: "completed" }),
      task({ status: "open" }),
      task({ status: "archived" }),
    ]);
    expect(p).toEqual({ completed: 1, total: 2, ratio: 0.5 });
  });
});

describe("focus metrics", () => {
  it("matches PRD 25+45 example", () => {
    const sessions = [
      session({ status: "completed", actualDurationSeconds: 25 * 60 }),
      session({ status: "completed", actualDurationSeconds: 45 * 60 }),
      session({ status: "discarded", actualDurationSeconds: null }),
    ];
    expect(totalFocusSeconds(sessions)).toBe(70 * 60);
    expect(averageFocusSeconds(sessions)).toBe(35 * 60);
    expect(longestFocusSeconds(sessions)).toBe(45 * 60);
  });
});

describe("dailyPlanCompletionRate", () => {
  it("is 75% for 3 of 4", () => {
    const now = nowUtc();
    const items = [1, 2, 3, 4].map((i) => ({
      id: newId(),
      dayRecordId: newId(),
      taskId: newId(),
      manuallyAdded: true,
      automaticallyIncluded: false,
      sortOrder: i,
      completedOnDateAt: i <= 3 ? now : null,
      createdAt: now,
      updatedAt: now,
    })) as DailyPlanItem[];
    expect(dailyPlanCompletionRate(items)).toBe(0.75);
  });

  it("returns null for empty", () => {
    expect(dailyPlanCompletionRate([])).toBeNull();
  });
});

describe("habitCompletionRate and streak", () => {
  const habit: Habit = {
    id: newId(),
    title: "Read",
    areaId: null,
    startDate: asLocalDate("2025-12-01"),
    archivedAt: null,
    createdAt: nowUtc(),
    updatedAt: nowUtc(),
  };

  it("is 70% for 7 of 10 ended days", () => {
    const today = asLocalDate("2025-12-11");
    const from = asLocalDate("2025-12-01");
    const to = asLocalDate("2025-12-10");
    const logs: HabitLog[] = [];
    for (let i = 1; i <= 7; i++) {
      logs.push({
        id: newId(),
        habitId: habit.id,
        localDate: asLocalDate(`2025-12-0${i}`),
        completedAt: nowUtc(),
      });
    }
    expect(habitCompletionRate(habit, logs, from, to, today, null)).toBe(0.7);
  });

  it("does not break streak when today unchecked", () => {
    const today = asLocalDate("2025-12-24");
    const logs: HabitLog[] = [
      { id: newId(), habitId: habit.id, localDate: asLocalDate("2025-12-22"), completedAt: nowUtc() },
      { id: newId(), habitId: habit.id, localDate: asLocalDate("2025-12-23"), completedAt: nowUtc() },
    ];
    expect(currentHabitStreak(habit, logs, today, null)).toBe(2);
  });

  it("includes today when checked", () => {
    const today = asLocalDate("2025-12-24");
    const logs: HabitLog[] = [
      { id: newId(), habitId: habit.id, localDate: asLocalDate("2025-12-23"), completedAt: nowUtc() },
      { id: newId(), habitId: habit.id, localDate: today, completedAt: nowUtc() },
    ];
    expect(currentHabitStreak(habit, logs, today, null)).toBe(2);
  });
});
