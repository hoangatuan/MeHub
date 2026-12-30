import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { DomainError, type App, asEntityId, asLocalDate, type TaskPriority } from "@mehub/core";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import type { ServerConfig } from "./config.js";
import { clientContextFromRequest } from "./context.js";

const idParam = z.string().uuid();

function jsonError(c: Parameters<Parameters<Hono["onError"]>[0]>[1], err: unknown) {
  if (err instanceof DomainError) {
    const status =
      err.code === "not_found" ? 404 : err.code === "conflict" ? 409 : err.code === "validation" ? 400 : 400;
    return c.json({ error: err.message, code: err.code }, status);
  }
  if (err instanceof z.ZodError) {
    return c.json({ error: "Invalid request", code: "validation", details: err.flatten() }, 400);
  }
  console.error(err);
  return c.json({ error: "Internal error", code: "internal" }, 500);
}

export function createHttpApp(app: App, config: ServerConfig) {
  const http = new Hono();

  http.use("*", cors());

  http.use("/api/*", async (c, next) => {
    if (!config.accessToken) return next();
    if (c.req.path === "/api/health") return next();
    const auth = c.req.header("authorization");
    const queryToken = c.req.query("token");
    const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    const token = bearer || queryToken;
    if (token !== config.accessToken) {
      return c.json({ error: "Unauthorized", code: "unauthorized" }, 401);
    }
    return next();
  });

  http.onError((err, c) => jsonError(c, err));

  http.get("/api/health", (c) =>
    c.json({ ok: true, dataDir: config.dataDir, tokenRequired: Boolean(config.accessToken) }),
  );

  http.get("/api/events", (c) => {
    return streamSSE(c, async (stream) => {
      let closed = false;
      const unsubscribe = app.subscribe(async (event) => {
        if (closed) return;
        await stream.writeSSE({
          event: "change",
          data: JSON.stringify(event),
        });
      });
      await stream.writeSSE({ event: "ready", data: "{}" });
      stream.onAbort(() => {
        closed = true;
        unsubscribe();
      });
      while (!closed) {
        await stream.sleep(15000);
        if (!closed) await stream.writeSSE({ event: "ping", data: "{}" });
      }
    });
  });

  // Areas
  http.get("/api/areas", (c) => c.json({ areas: app.listAreas() }));
  http.post("/api/areas", async (c) => {
    const body = z
      .object({ name: z.string(), color: z.string().nullable().optional(), icon: z.string().nullable().optional() })
      .parse(await c.req.json());
    return c.json({ area: app.createArea(body, clientContextFromRequest(c)) }, 201);
  });
  http.patch("/api/areas/:id", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z
      .object({
        name: z.string().optional(),
        color: z.string().nullable().optional(),
        icon: z.string().nullable().optional(),
      })
      .parse(await c.req.json());
    return c.json({ area: app.updateArea(id, body, clientContextFromRequest(c)) });
  });
  http.post("/api/areas/:id/archive", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ area: app.archiveArea(id, clientContextFromRequest(c)) });
  });
  http.post("/api/areas/:id/restore", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ area: app.restoreArea(id, clientContextFromRequest(c)) });
  });

  // Goals
  http.get("/api/goals", (c) => c.json({ goals: app.listGoalsView() }));
  http.post("/api/goals", async (c) => {
    const body = z
      .object({
        title: z.string(),
        description: z.string().nullable().optional(),
        areaId: z.string().uuid().nullable().optional(),
        targetDate: z.string().nullable().optional(),
      })
      .parse(await c.req.json());
    const ctx = clientContextFromRequest(c);
    const goal = app.createGoal(
      {
        title: body.title,
        description: body.description,
        areaId: body.areaId ? asEntityId(body.areaId) : null,
        targetDate: body.targetDate ? asLocalDate(body.targetDate) : null,
      },
      ctx,
    );
    return c.json({ goal }, 201);
  });
  http.patch("/api/goals/:id", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z
      .object({
        title: z.string().optional(),
        description: z.string().nullable().optional(),
        areaId: z.string().uuid().nullable().optional(),
        targetDate: z.string().nullable().optional(),
        status: z.enum(["active", "achieved", "paused", "archived"]).optional(),
      })
      .parse(await c.req.json());
    const goal = app.updateGoal(
      id,
      {
        ...body,
        areaId: body.areaId === undefined ? undefined : body.areaId ? asEntityId(body.areaId) : null,
        targetDate:
          body.targetDate === undefined
            ? undefined
            : body.targetDate
              ? asLocalDate(body.targetDate)
              : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ goal });
  });

  // Projects
  http.get("/api/projects", (c) => c.json({ projects: app.listProjects() }));
  http.post("/api/projects", async (c) => {
    const body = z
      .object({
        title: z.string(),
        description: z.string().nullable().optional(),
        areaId: z.string().uuid().nullable().optional(),
        goalId: z.string().uuid().nullable().optional(),
        dueDate: z.string().nullable().optional(),
      })
      .parse(await c.req.json());
    const project = app.createProject(
      {
        title: body.title,
        description: body.description,
        areaId: body.areaId ? asEntityId(body.areaId) : null,
        goalId: body.goalId ? asEntityId(body.goalId) : null,
        dueDate: body.dueDate ? asLocalDate(body.dueDate) : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ project }, 201);
  });
  http.patch("/api/projects/:id", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z
      .object({
        title: z.string().optional(),
        description: z.string().nullable().optional(),
        areaId: z.string().uuid().nullable().optional(),
        goalId: z.string().uuid().nullable().optional(),
        dueDate: z.string().nullable().optional(),
        status: z.enum(["active", "completed", "paused", "archived"]).optional(),
      })
      .parse(await c.req.json());
    const project = app.updateProject(
      id,
      {
        ...body,
        areaId: body.areaId === undefined ? undefined : body.areaId ? asEntityId(body.areaId) : null,
        goalId: body.goalId === undefined ? undefined : body.goalId ? asEntityId(body.goalId) : null,
        dueDate:
          body.dueDate === undefined ? undefined : body.dueDate ? asLocalDate(body.dueDate) : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ project });
  });

  // Tasks
  http.get("/api/tasks", (c) => {
    const filter = c.req.query("filter") as
      | "inbox"
      | "open"
      | "scheduled"
      | "completed"
      | "archived"
      | undefined;
    return c.json({ tasks: app.listTasksView(filter), openCount: app.openTaskCount() });
  });
  http.post("/api/tasks", async (c) => {
    const body = z
      .object({
        title: z.string(),
        description: z.string().nullable().optional(),
        projectId: z.string().uuid().nullable().optional(),
        priority: z.enum(["none", "low", "medium", "high"]).optional(),
        dueDate: z.string().nullable().optional(),
      })
      .parse(await c.req.json());
    const task = app.createTask(
      {
        title: body.title,
        description: body.description,
        projectId: body.projectId ? asEntityId(body.projectId) : null,
        priority: body.priority as TaskPriority | undefined,
        dueDate: body.dueDate ? asLocalDate(body.dueDate) : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ task }, 201);
  });
  http.patch("/api/tasks/:id", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z
      .object({
        title: z.string().optional(),
        description: z.string().nullable().optional(),
        projectId: z.string().uuid().nullable().optional(),
        priority: z.enum(["none", "low", "medium", "high"]).optional(),
        dueDate: z.string().nullable().optional(),
        status: z.enum(["open", "completed", "archived"]).optional(),
      })
      .parse(await c.req.json());
    const task = app.updateTask(
      id,
      {
        ...body,
        projectId:
          body.projectId === undefined ? undefined : body.projectId ? asEntityId(body.projectId) : null,
        dueDate:
          body.dueDate === undefined ? undefined : body.dueDate ? asLocalDate(body.dueDate) : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ task });
  });
  http.post("/api/tasks/:id/complete", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ task: app.completeTask(id, clientContextFromRequest(c)) });
  });
  http.post("/api/tasks/:id/reopen", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ task: app.reopenTask(id, clientContextFromRequest(c)) });
  });
  http.post("/api/tasks/:id/archive", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ task: app.archiveTask(id, clientContextFromRequest(c)) });
  });
  http.post("/api/tasks/:id/restore", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ task: app.restoreTask(id, clientContextFromRequest(c)) });
  });

  // Today / plan
  http.get("/api/today", (c) => {
    const date = c.req.query("date");
    const ctx = clientContextFromRequest(c);
    return c.json(app.getToday(ctx, date ? asLocalDate(date) : undefined));
  });
  http.post("/api/today/plan", async (c) => {
    const body = z.object({ taskId: z.string().uuid() }).parse(await c.req.json());
    const item = app.addTaskToPlan(asEntityId(body.taskId), clientContextFromRequest(c));
    return c.json({ item }, 201);
  });
  http.delete("/api/today/plan/:taskId", async (c) => {
    const taskId = asEntityId(idParam.parse(c.req.param("taskId")));
    app.removeTaskFromPlan(taskId, clientContextFromRequest(c));
    return c.json({ ok: true });
  });
  http.put("/api/today/plan/order", async (c) => {
    const body = z.object({ taskIds: z.array(z.string().uuid()) }).parse(await c.req.json());
    app.reorderPlan(
      body.taskIds.map((id) => asEntityId(id)),
      clientContextFromRequest(c),
    );
    return c.json({ ok: true });
  });

  // Focus
  http.get("/api/focus/active", (c) => c.json({ active: app.getActiveFocus(clientContextFromRequest(c)) }));
  http.post("/api/focus/start", async (c) => {
    const body = z
      .object({
        targetDurationSeconds: z.number().positive(),
        taskId: z.string().uuid().nullable().optional(),
        projectId: z.string().uuid().nullable().optional(),
      })
      .parse(await c.req.json());
    const session = app.startFocus(
      {
        targetDurationSeconds: body.targetDurationSeconds,
        taskId: body.taskId ? asEntityId(body.taskId) : null,
        projectId: body.projectId ? asEntityId(body.projectId) : null,
      },
      clientContextFromRequest(c),
    );
    return c.json({ session }, 201);
  });
  http.post("/api/focus/end", async (c) =>
    c.json({ session: app.endFocusEarly(clientContextFromRequest(c)) }),
  );
  http.post("/api/focus/discard", async (c) =>
    c.json({ session: app.discardFocus(clientContextFromRequest(c)) }),
  );

  // Habits
  http.get("/api/habits", (c) => c.json({ habits: app.listHabitsView(clientContextFromRequest(c)) }));
  http.post("/api/habits", async (c) => {
    const body = z
      .object({
        title: z.string(),
        areaId: z.string().uuid().nullable().optional(),
        startDate: z.string().optional(),
      })
      .parse(await c.req.json());
    const habit = app.createHabit(
      {
        title: body.title,
        areaId: body.areaId ? asEntityId(body.areaId) : null,
        startDate: body.startDate ? asLocalDate(body.startDate) : undefined,
      },
      clientContextFromRequest(c),
    );
    return c.json({ habit }, 201);
  });
  http.patch("/api/habits/:id", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z
      .object({
        title: z.string().optional(),
        areaId: z.string().uuid().nullable().optional(),
        startDate: z.string().optional(),
      })
      .parse(await c.req.json());
    const habit = app.updateHabit(
      id,
      {
        ...body,
        areaId: body.areaId === undefined ? undefined : body.areaId ? asEntityId(body.areaId) : null,
        startDate: body.startDate ? asLocalDate(body.startDate) : undefined,
      },
      clientContextFromRequest(c),
    );
    return c.json({ habit });
  });
  http.post("/api/habits/:id/archive", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ habit: app.archiveHabit(id, clientContextFromRequest(c)) });
  });
  http.post("/api/habits/:id/restore", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    return c.json({ habit: app.restoreHabit(id, clientContextFromRequest(c)) });
  });
  http.post("/api/habits/:id/check", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z.object({ localDate: z.string().optional() }).parse(await c.req.json().catch(() => ({})));
    const ctx = clientContextFromRequest(c);
    const localDate = body.localDate ? asLocalDate(body.localDate) : ctx.localDate;
    return c.json({ log: app.checkHabit(id, localDate, ctx) });
  });
  http.post("/api/habits/:id/uncheck", async (c) => {
    const id = asEntityId(idParam.parse(c.req.param("id")));
    const body = z.object({ localDate: z.string().optional() }).parse(await c.req.json().catch(() => ({})));
    const ctx = clientContextFromRequest(c);
    const localDate = body.localDate ? asLocalDate(body.localDate) : ctx.localDate;
    app.uncheckHabit(id, localDate, ctx);
    return c.json({ ok: true });
  });

  // Review
  http.get("/api/review", (c) => {
    const date = c.req.query("date");
    const ctx = clientContextFromRequest(c);
    return c.json(app.getReview(date ? asLocalDate(date) : ctx.localDate, ctx));
  });
  http.put("/api/review", async (c) => {
    const body = z
      .object({
        localDate: z.string().optional(),
        energyRating: z.number().int().min(1).max(5).nullable().optional(),
        wentWell: z.string().nullable().optional(),
        improveTomorrow: z.string().nullable().optional(),
      })
      .parse(await c.req.json());
    const day = app.saveReflection(
      {
        ...body,
        localDate: body.localDate ? asLocalDate(body.localDate) : undefined,
      },
      clientContextFromRequest(c),
    );
    return c.json({ day });
  });

  // Insights
  http.get("/api/insights", (c) => {
    const range = (c.req.query("range") || "7d") as "today" | "7d" | "30d";
    if (!["today", "7d", "30d"].includes(range)) {
      return c.json({ error: "Invalid range", code: "validation" }, 400);
    }
    return c.json(app.getInsights(range, clientContextFromRequest(c)));
  });

  // Export
  http.get("/api/export", (c) => {
    const bundle = app.exportAll();
    c.header("content-disposition", `attachment; filename="mehub-export.json"`);
    return c.json(bundle);
  });

  // Static SPA
  http.get("/*", async (c) => {
    if (c.req.path.startsWith("/api/")) return c.json({ error: "Not found" }, 404);
    const dist = config.webDist;
    const reqPath = c.req.path === "/" ? "/index.html" : c.req.path;
    const filePath = path.join(dist, reqPath);
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(path.resolve(dist))) return c.text("Forbidden", 403);
    if (existsSync(resolved) && !resolved.endsWith("/")) {
      const data = readFileSync(resolved);
      const ext = path.extname(resolved);
      const type =
        ext === ".html"
          ? "text/html"
          : ext === ".js"
            ? "text/javascript"
            : ext === ".css"
              ? "text/css"
              : ext === ".svg"
                ? "image/svg+xml"
                : ext === ".png"
                  ? "image/png"
                  : "application/octet-stream";
      return c.body(data, 200, { "Content-Type": type });
    }
    const index = path.join(dist, "index.html");
    if (existsSync(index)) {
      return c.html(readFileSync(index, "utf8"));
    }
    return c.text("MeHub UI not built. Run npm run build.", 503);
  });

  return http;
}
