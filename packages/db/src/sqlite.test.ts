import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { asLocalDate, createApp, type ClientContext } from "@mehub/core";
import { createSqliteUnitOfWork, openDatabase } from "./sqlite.js";

const tmpDirs: string[] = [];

function tmpDb(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mehub-"));
  tmpDirs.push(dir);
  return path.join(dir, "test.sqlite");
}

afterEach(() => {
  for (const dir of tmpDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const ctx: ClientContext = {
  localDate: asLocalDate("2025-12-24"),
  timeZoneId: "America/Los_Angeles",
};

describe("sqlite persistence", () => {
  it("persists linked entities across reopen", () => {
    const dbPath = tmpDb();
    {
      const db = openDatabase(dbPath);
      const app = createApp(createSqliteUnitOfWork(db));
      const area = app.createArea({ name: "Career", color: "#6b8cae" }, ctx);
      const goal = app.createGoal({ title: "Staff", areaId: area.id }, ctx);
      const project = app.createProject({ title: "SD", goalId: goal.id, areaId: area.id }, ctx);
      app.createTask({ title: "Study", projectId: project.id, dueDate: ctx.localDate }, ctx);
      db.close();
    }
    {
      const db = openDatabase(dbPath);
      const app = createApp(createSqliteUnitOfWork(db));
      expect(app.listAreas()).toHaveLength(1);
      expect(app.listGoals()).toHaveLength(1);
      expect(app.listProjects()[0]?.goalId).toBe(app.listGoals()[0]?.id);
      expect(app.listTasks("open")).toHaveLength(1);
      db.close();
    }
  });

  it("restores active focus after reopen", () => {
    const dbPath = tmpDb();
    let sessionId: string;
    {
      const db = openDatabase(dbPath);
      const app = createApp(createSqliteUnitOfWork(db));
      const session = app.startFocus({ targetDurationSeconds: 1500 }, ctx);
      sessionId = session.id;
      db.close();
    }
    {
      const db = openDatabase(dbPath);
      const app = createApp(createSqliteUnitOfWork(db));
      const active = app.getActiveFocus(ctx);
      expect(active?.session.id).toBe(sessionId);
      expect(active?.remainingSeconds).toBeGreaterThan(0);
      db.close();
    }
  });

  it("exports versioned JSON with relationships", () => {
    const db = openDatabase(tmpDb());
    const app = createApp(createSqliteUnitOfWork(db));
    const area = app.createArea({ name: "A" }, ctx);
    const habit = app.createHabit({ title: "Read", areaId: area.id }, ctx);
    app.checkHabit(habit.id, ctx.localDate, ctx);
    const bundle = app.exportAll();
    expect(bundle.schemaVersion).toBe(1);
    expect(bundle.areas).toHaveLength(1);
    expect(bundle.habits).toHaveLength(1);
    expect(bundle.habitLogs).toHaveLength(1);
    db.close();
  });
});
