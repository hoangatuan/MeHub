import { describe, expect, it } from "vitest";
import {
  assertCanStart,
  buildSession,
  discardSession,
  endEarly,
  reconcileExpired,
  remainingSeconds,
} from "./focus.js";
import { addSeconds, asLocalDate, asUtcInstant, newId } from "./ids.js";
import { DomainError } from "./types.js";

describe("focus session", () => {
  const startedAt = asUtcInstant("2025-12-24T10:00:00.000Z");

  function active(elapsedOffsetSec = 0) {
    return buildSession({
      id: newId(),
      taskId: null,
      projectId: null,
      areaId: null,
      startedAt: addSeconds(startedAt, -elapsedOffsetSec) as typeof startedAt,
      startedLocalDate: asLocalDate("2025-12-24"),
      startedTimeZoneId: "UTC",
      targetDurationSeconds: 25 * 60,
      now: addSeconds(startedAt, -elapsedOffsetSec) as typeof startedAt,
    });
  }

  it("restores ~15 minutes remaining after 10 elapsed", () => {
    const session = buildSession({
      id: newId(),
      taskId: null,
      projectId: null,
      areaId: null,
      startedAt,
      startedLocalDate: asLocalDate("2025-12-24"),
      startedTimeZoneId: "UTC",
      targetDurationSeconds: 25 * 60,
    });
    const now = addSeconds(startedAt, 10 * 60);
    expect(remainingSeconds(session, now)).toBe(15 * 60);
  });

  it("reconciles expired to exactly one completed session capped at target", () => {
    const session = buildSession({
      id: newId(),
      taskId: null,
      projectId: null,
      areaId: null,
      startedAt,
      startedLocalDate: asLocalDate("2025-12-24"),
      startedTimeZoneId: "UTC",
      targetDurationSeconds: 25 * 60,
    });
    const now = addSeconds(startedAt, 30 * 60);
    const done = reconcileExpired(session, now);
    expect(done.status).toBe("completed");
    expect(done.actualDurationSeconds).toBe(25 * 60);
    expect(done.endedAt).toBe(session.expectedEndAt);
  });

  it("records early end as elapsed, not target", () => {
    const session = buildSession({
      id: newId(),
      taskId: null,
      projectId: null,
      areaId: null,
      startedAt,
      startedLocalDate: asLocalDate("2025-12-24"),
      startedTimeZoneId: "UTC",
      targetDurationSeconds: 25 * 60,
    });
    const now = addSeconds(startedAt, 10 * 60);
    const ended = endEarly(session, now);
    expect(ended.status).toBe("endedEarly");
    expect(ended.actualDurationSeconds).toBe(10 * 60);
  });

  it("blocks second active session", () => {
    const session = active();
    expect(() => assertCanStart(session)).toThrow(DomainError);
  });

  it("discard excludes duration", () => {
    const session = buildSession({
      id: newId(),
      taskId: null,
      projectId: null,
      areaId: null,
      startedAt,
      startedLocalDate: asLocalDate("2025-12-24"),
      startedTimeZoneId: "UTC",
      targetDurationSeconds: 25 * 60,
    });
    const discarded = discardSession(session, addSeconds(startedAt, 60));
    expect(discarded.status).toBe("discarded");
    expect(discarded.actualDurationSeconds).toBeNull();
  });
});
