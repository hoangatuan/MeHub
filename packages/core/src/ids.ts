import { randomUUID } from "node:crypto";
import type { EntityId, LocalDate, UtcInstant } from "./types.js";

export function newId(): EntityId {
  return randomUUID() as EntityId;
}

export function asEntityId(value: string): EntityId {
  return value as EntityId;
}

export function asLocalDate(value: string): LocalDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Invalid local date: ${value}`);
  }
  return value as LocalDate;
}

export function asUtcInstant(value: string | Date = new Date()): UtcInstant {
  const iso = typeof value === "string" ? value : value.toISOString();
  return iso as UtcInstant;
}

export function nowUtc(): UtcInstant {
  return asUtcInstant(new Date());
}

/** Add calendar days to a LocalDate (UTC noon math avoids DST edge cases for date-only keys). */
export function addDays(date: LocalDate, days: number): LocalDate {
  const d = new Date(`${date}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10) as LocalDate;
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isLocalDateBefore(a: LocalDate, b: LocalDate): boolean {
  return compareLocalDates(a, b) < 0;
}

export function isLocalDateAfter(a: LocalDate, b: LocalDate): boolean {
  return compareLocalDates(a, b) > 0;
}

export function secondsBetween(start: UtcInstant, end: UtcInstant): number {
  return Math.max(0, Math.floor((Date.parse(end) - Date.parse(start)) / 1000));
}

export function addSeconds(instant: UtcInstant, seconds: number): UtcInstant {
  return asUtcInstant(new Date(Date.parse(instant) + seconds * 1000));
}

export function trimRequired(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${field} must be non-blank`);
  }
  return trimmed;
}
