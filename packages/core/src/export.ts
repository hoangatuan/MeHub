import type { UnitOfWork } from "./repos.js";

export const EXPORT_SCHEMA_VERSION = 1;

export function buildExportPayload(uow: UnitOfWork) {
  const dayRecords = [];
  // Day records aren't listed wholesale via repo; gather from known plan items / iterate via raw is db concern.
  // Core export accepts preloaded snapshots.
  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
  };
}

export type ExportBundle = {
  schemaVersion: number;
  exportedAt: string;
  areas: unknown[];
  goals: unknown[];
  projects: unknown[];
  tasks: unknown[];
  habits: unknown[];
  habitLogs: unknown[];
  focusSessions: unknown[];
  dayRecords: unknown[];
  dailyPlanItems: unknown[];
};

export function assembleExport(data: Omit<ExportBundle, "schemaVersion" | "exportedAt">): ExportBundle {
  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    ...data,
  };
}
