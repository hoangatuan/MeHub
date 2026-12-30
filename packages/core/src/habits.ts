import { compareLocalDates, isLocalDateAfter, isLocalDateBefore } from "./ids.js";
import type { Habit, LocalDate } from "./types.js";
import { DomainError } from "./types.js";

/** Habit is eligible for check-in on localDate if started, not future, and not archived on/before that date. */
export function isHabitEligible(
  habit: Habit,
  localDate: LocalDate,
  today: LocalDate,
  archiveLocalDate: LocalDate | null,
): boolean {
  if (isLocalDateAfter(localDate, today)) return false;
  if (isLocalDateBefore(localDate, habit.startDate)) return false;
  if (archiveLocalDate && !isLocalDateBefore(localDate, archiveLocalDate)) return false;
  return true;
}

export function assertHabitCheckAllowed(
  habit: Habit,
  localDate: LocalDate,
  today: LocalDate,
  archiveLocalDate: LocalDate | null,
): void {
  if (isLocalDateAfter(localDate, today)) {
    throw new DomainError("validation", "Cannot check in a habit for a future date");
  }
  if (isLocalDateBefore(localDate, habit.startDate)) {
    throw new DomainError("validation", "Cannot check in before the habit start date");
  }
  if (archiveLocalDate && !isLocalDateBefore(localDate, archiveLocalDate)) {
    throw new DomainError("validation", "Cannot check in on or after the habit archive date");
  }
}

export function eligibleHabitsForDate(
  habits: Habit[],
  localDate: LocalDate,
  today: LocalDate,
  archiveLocalDateById: Map<string, LocalDate | null>,
): Habit[] {
  return habits.filter((h) =>
    isHabitEligible(h, localDate, today, archiveLocalDateById.get(h.id) ?? null),
  );
}

/** Convert archivedAt UTC to the local date key in the given zone for eligibility bounds. */
export function archiveInstantToLocalDate(
  archivedAt: string | null,
  timeZoneId: string,
): LocalDate | null {
  if (!archivedAt) return null;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: timeZoneId,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(new Date(archivedAt)) as LocalDate;
}

export function compareLocalDatesExport(a: LocalDate, b: LocalDate): number {
  return compareLocalDates(a, b);
}
