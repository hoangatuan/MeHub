import type { DailyPlanItem, FocusSession, Habit, HabitLog, LocalDate, Task } from "./types.js";
import { addDays, compareLocalDates, isLocalDateBefore } from "./ids.js";

/** Completed non-archived / total non-archived; null when no tasks. */
export function projectProgress(tasks: Task[]): { completed: number; total: number; ratio: number | null } {
  const nonArchived = tasks.filter((t) => t.status !== "archived");
  const total = nonArchived.length;
  const completed = nonArchived.filter((t) => t.status === "completed").length;
  if (total === 0) return { completed: 0, total: 0, ratio: null };
  return { completed, total, ratio: completed / total };
}

export function isValidFocusSession(session: FocusSession): boolean {
  return (
    (session.status === "completed" || session.status === "endedEarly") &&
    (session.actualDurationSeconds ?? 0) > 0
  );
}

export function totalFocusSeconds(sessions: FocusSession[]): number {
  return sessions.filter(isValidFocusSession).reduce((sum, s) => sum + (s.actualDurationSeconds ?? 0), 0);
}

export function focusSessionCount(sessions: FocusSession[]): number {
  return sessions.filter(isValidFocusSession).length;
}

export function averageFocusSeconds(sessions: FocusSession[]): number | null {
  const count = focusSessionCount(sessions);
  if (count === 0) return null;
  return totalFocusSeconds(sessions) / count;
}

export function longestFocusSession(sessions: FocusSession[]): FocusSession | null {
  const valid = sessions.filter(isValidFocusSession);
  if (valid.length === 0) return null;
  return valid.reduce((best, session) => {
    const duration = session.actualDurationSeconds ?? 0;
    const bestDuration = best.actualDurationSeconds ?? 0;
    if (duration > bestDuration) return session;
    if (duration < bestDuration) return best;
    return session.startedAt >= best.startedAt ? session : best;
  });
}

export function longestFocusSeconds(sessions: FocusSession[]): number | null {
  return longestFocusSession(sessions)?.actualDurationSeconds ?? null;
}

export function tasksCompletedInRange(tasks: Task[], from: LocalDate, to: LocalDate): number {
  const ids = new Set<string>();
  for (const t of tasks) {
    if (!t.completedLocalDate) continue;
    if (compareLocalDates(t.completedLocalDate, from) < 0) continue;
    if (compareLocalDates(t.completedLocalDate, to) > 0) continue;
    ids.add(t.id);
  }
  return ids.size;
}

export function dailyPlanCompletionRate(items: DailyPlanItem[]): number | null {
  if (items.length === 0) return null;
  const completed = items.filter((i) => i.completedOnDateAt != null).length;
  return completed / items.length;
}

export function multiDayPlanCompletionRate(itemsByDay: DailyPlanItem[][]): number | null {
  const all = itemsByDay.flat();
  return dailyPlanCompletionRate(all);
}

/** Eligible calendar days for a habit in [from, to], excluding future relative to today and days after archive. */
export function eligibleHabitDays(
  habit: Habit,
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
  archiveLocalDate: LocalDate | null,
): LocalDate[] {
  const start = compareLocalDates(from, habit.startDate) < 0 ? habit.startDate : from;
  const endCap = archiveLocalDate
    ? (compareLocalDates(to, addDays(archiveLocalDate, -1)) < 0 ? to : addDays(archiveLocalDate, -1))
    : to;
  // For historical rate, use ended days only (exclude today unless today is before range end and we want ended)
  const lastEnded = compareLocalDates(endCap, today) >= 0 ? addDays(today, -1) : endCap;
  if (compareLocalDates(start, lastEnded) > 0) return [];
  const days: LocalDate[] = [];
  let cur = start;
  while (compareLocalDates(cur, lastEnded) <= 0) {
    days.push(cur);
    cur = addDays(cur, 1);
  }
  return days;
}

export function habitCompletionRate(
  habit: Habit,
  logs: HabitLog[],
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
  archiveLocalDate: LocalDate | null,
): number | null {
  const eligible = eligibleHabitDays(habit, from, to, today, archiveLocalDate);
  if (eligible.length === 0) return null;
  const completedDates = new Set(logs.filter((l) => l.habitId === habit.id).map((l) => l.localDate));
  const completed = eligible.filter((d) => completedDates.has(d)).length;
  return completed / eligible.length;
}

export function aggregateHabitConsistency(
  habits: Habit[],
  logs: HabitLog[],
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
  archiveLocalDateByHabit: Map<string, LocalDate | null>,
): number | null {
  let completed = 0;
  let eligible = 0;
  for (const h of habits) {
    const days = eligibleHabitDays(h, from, to, today, archiveLocalDateByHabit.get(h.id) ?? null);
    eligible += days.length;
    const set = new Set(logs.filter((l) => l.habitId === h.id).map((l) => l.localDate));
    completed += days.filter((d) => set.has(d)).length;
  }
  if (eligible === 0) return null;
  return completed / eligible;
}

/**
 * Current streak: consecutive eligible completed days ending today if checked, otherwise yesterday.
 * For archived habits, evaluate as of last eligible day.
 */
export function currentHabitStreak(
  habit: Habit,
  logs: HabitLog[],
  today: LocalDate,
  archiveLocalDate: LocalDate | null,
): number {
  const completed = new Set(logs.filter((l) => l.habitId === habit.id).map((l) => l.localDate));
  let end: LocalDate;
  if (archiveLocalDate) {
    end = addDays(archiveLocalDate, -1);
    if (isLocalDateBefore(end, habit.startDate)) return 0;
  } else if (completed.has(today)) {
    end = today;
  } else {
    end = addDays(today, -1);
  }
  if (isLocalDateBefore(end, habit.startDate)) return 0;
  let streak = 0;
  let cur = end;
  while (compareLocalDates(cur, habit.startDate) >= 0) {
    if (archiveLocalDate && !isLocalDateBefore(cur, archiveLocalDate)) break;
    if (!completed.has(cur)) break;
    streak += 1;
    cur = addDays(cur, -1);
  }
  return streak;
}

export function todayHabitCompletion(
  eligibleHabits: Habit[],
  logsToday: HabitLog[],
): { completed: number; total: number; ratio: number | null } {
  const total = eligibleHabits.length;
  if (total === 0) return { completed: 0, total: 0, ratio: null };
  const set = new Set(logsToday.map((l) => l.habitId));
  const completed = eligibleHabits.filter((h) => set.has(h.id)).length;
  return { completed, total, ratio: completed / total };
}

export function timeByKey(
  sessions: FocusSession[],
  keyFn: (s: FocusSession) => string,
): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) {
    if (!isValidFocusSession(s)) continue;
    const key = keyFn(s);
    map.set(key, (map.get(key) ?? 0) + (s.actualDurationSeconds ?? 0));
  }
  return map;
}
