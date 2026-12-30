import { addSeconds, asUtcInstant, nowUtc, secondsBetween } from "./ids.js";
import type { FocusSession, FocusSessionStatus, LocalDate, UtcInstant } from "./types.js";
import { DomainError } from "./types.js";

export function remainingSeconds(session: FocusSession, now: UtcInstant = nowUtc()): number {
  if (session.status !== "active") return 0;
  return Math.max(0, secondsBetween(now, session.expectedEndAt));
}

export function isExpired(session: FocusSession, now: UtcInstant = nowUtc()): boolean {
  return session.status === "active" && Date.parse(now) >= Date.parse(session.expectedEndAt);
}

/** Cap actual duration at target; mark completed. */
export function reconcileExpired(session: FocusSession, now: UtcInstant = nowUtc()): FocusSession {
  if (!isExpired(session, now)) return session;
  return {
    ...session,
    status: "completed",
    endedAt: session.expectedEndAt,
    actualDurationSeconds: session.targetDurationSeconds,
    updatedAt: now,
  };
}

export function endEarly(session: FocusSession, now: UtcInstant = nowUtc()): FocusSession {
  if (session.status !== "active") {
    throw new DomainError("invariant", "Only an active session can be ended early");
  }
  if (isExpired(session, now)) {
    return reconcileExpired(session, now);
  }
  const actual = Math.min(
    session.targetDurationSeconds,
    secondsBetween(session.startedAt, now),
  );
  return {
    ...session,
    status: "endedEarly",
    endedAt: now,
    actualDurationSeconds: actual,
    updatedAt: now,
  };
}

export function discardSession(session: FocusSession, now: UtcInstant = nowUtc()): FocusSession {
  if (session.status !== "active") {
    throw new DomainError("invariant", "Only an active session can be discarded");
  }
  return {
    ...session,
    status: "discarded",
    endedAt: now,
    actualDurationSeconds: null,
    updatedAt: now,
  };
}

export function assertCanStart(active: FocusSession | null): void {
  if (active && active.status === "active") {
    throw new DomainError("conflict", "An active focus session already exists; end or discard it first");
  }
}

export function buildSession(input: {
  id: FocusSession["id"];
  taskId: FocusSession["taskId"];
  projectId: FocusSession["projectId"];
  areaId: FocusSession["areaId"];
  startedAt: UtcInstant;
  startedLocalDate: LocalDate;
  startedTimeZoneId: string;
  targetDurationSeconds: number;
  now?: UtcInstant;
}): FocusSession {
  if (!Number.isFinite(input.targetDurationSeconds) || input.targetDurationSeconds <= 0) {
    throw new DomainError("validation", "Focus duration must be positive");
  }
  const now = input.now ?? input.startedAt;
  return {
    id: input.id,
    taskId: input.taskId,
    projectId: input.projectId,
    areaId: input.areaId,
    startedAt: input.startedAt,
    startedLocalDate: input.startedLocalDate,
    startedTimeZoneId: input.startedTimeZoneId,
    expectedEndAt: addSeconds(input.startedAt, input.targetDurationSeconds),
    endedAt: null,
    targetDurationSeconds: input.targetDurationSeconds,
    actualDurationSeconds: null,
    status: "active" satisfies FocusSessionStatus,
    createdAt: now,
    updatedAt: now,
  };
}

export function expectedRemainingAfterElapsed(
  targetSeconds: number,
  elapsedSeconds: number,
): number {
  return Math.max(0, targetSeconds - elapsedSeconds);
}

export { asUtcInstant };
