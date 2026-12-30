import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "@mehub/core";
import { createSqliteUnitOfWork, openDatabase } from "@mehub/db";
import { createHttpApp } from "./app-http.js";
import type { ServerConfig } from "./config.js";

const tmpDirs: string[] = [];

afterEach(() => {
  for (const dir of tmpDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function setup(token: string | null = null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mehub-api-"));
  tmpDirs.push(dir);
  const dbPath = path.join(dir, "t.sqlite");
  const db = openDatabase(dbPath);
  const app = createApp(createSqliteUnitOfWork(db));
  const config: ServerConfig = {
    host: "127.0.0.1",
    port: 0,
    dataDir: dir,
    dbPath,
    accessToken: token,
    webDist: path.join(dir, "missing-web"),
  };
  const http = createHttpApp(app, config);
  const headers = {
    "content-type": "application/json",
    "x-mehub-local-date": "2025-12-24",
    "x-mehub-time-zone": "UTC",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
  return { http, headers, db };
}

describe("HTTP API", () => {
  it("creates task and surfaces it in today when due", async () => {
    const { http, headers, db } = setup();
    const create = await http.request("/api/tasks", {
      method: "POST",
      headers,
      body: JSON.stringify({ title: "Due today", dueDate: "2025-12-24" }),
    });
    expect(create.status).toBe(201);
    const today = await http.request("/api/today", { headers });
    expect(today.status).toBe(200);
    const body = await today.json();
    expect(body.plan.some((p: { task: { title: string } }) => p.task.title === "Due today")).toBe(
      true,
    );
    db.close();
  });

  it("requires bearer token when configured", async () => {
    const { http, db } = setup("secret");
    const res = await http.request("/api/tasks", {
      headers: { "x-mehub-local-date": "2025-12-24", "x-mehub-time-zone": "UTC" },
    });
    expect(res.status).toBe(401);
    const ok = await http.request("/api/tasks", {
      headers: {
        "x-mehub-local-date": "2025-12-24",
        "x-mehub-time-zone": "UTC",
        authorization: "Bearer secret",
      },
    });
    expect(ok.status).toBe(200);
    db.close();
  });

  it("counts same-day completions toward today's plan", async () => {
    const { http, headers, db } = setup();
    const created = await http.request("/api/tasks", {
      method: "POST",
      headers,
      body: JSON.stringify({ title: "Done then planned", dueDate: "2025-12-24" }),
    });
    const taskId = (await created.json()).task.id as string;
    const before = await http.request("/api/today", { headers });
    expect((await before.json()).summary.planTotal).toBeGreaterThanOrEqual(1);
    await http.request(`/api/tasks/${taskId}/complete`, { method: "POST", headers });
    const today = await http.request("/api/today", { headers });
    const body = await today.json();
    expect(body.summary.planTotal).toBeGreaterThanOrEqual(1);
    expect(body.summary.planCompleted).toBe(body.summary.planTotal);
    const insights = await http.request("/api/insights?range=today", { headers });
    const insightBody = await insights.json();
    expect(insightBody.tasks.planCompletionRate).toBe(1);
    expect(insightBody.focus.byDay).toHaveLength(1);
    db.close();
  });

  it("starts and ends focus", async () => {
    const { http, headers, db } = setup();
    const start = await http.request("/api/focus/start", {
      method: "POST",
      headers,
      body: JSON.stringify({ targetDurationSeconds: 1500 }),
    });
    expect(start.status).toBe(201);
    const end = await http.request("/api/focus/end", { method: "POST", headers });
    expect(end.status).toBe(200);
    const active = await http.request("/api/focus/active", { headers });
    expect((await active.json()).active).toBeNull();
    db.close();
  });
});
