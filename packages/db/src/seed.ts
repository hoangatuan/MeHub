import {
  addDays,
  createApp,
  newId,
  nowUtc,
  type ClientContext,
  type FocusSession,
  type UnitOfWork,
} from "@mehub/core";

/** Demo dataset roughly aligned with mockup sample day (relative to ctx.localDate). */
export function seedDemoData(uow: UnitOfWork, ctx: ClientContext): void {
  const app = createApp(uow);
  const today = ctx.localDate;

  const career = app.createArea({ name: "Career", color: "#6b8cae" }, ctx);
  const indie = app.createArea({ name: "Indie", color: "#3d7a5c" }, ctx);
  const health = app.createArea({ name: "Health", color: "#c48a5a" }, ctx);

  const staff = app.createGoal(
    {
      title: "Become a Staff Engineer",
      areaId: career.id,
      targetDate: addDays(today, 90),
      description: "Grow technical leadership and system design depth.",
    },
    ctx,
  );
  const launch = app.createGoal(
    {
      title: "Launch my first indie app",
      areaId: indie.id,
      targetDate: addDays(today, 45),
    },
    ctx,
  );
  const marathon = app.createGoal(
    {
      title: "Run a half marathon",
      areaId: health.id,
      targetDate: addDays(today, 100),
    },
    ctx,
  );

  const systemDesign = app.createProject(
    { title: "Master System Design", goalId: staff.id, areaId: career.id },
    ctx,
  );
  const promo = app.createProject(
    { title: "Ship promotion packet", goalId: staff.id, areaId: career.id },
    ctx,
  );
  const mvp = app.createProject(
    { title: "Build Indie MVP", goalId: launch.id, areaId: indie.id },
    ctx,
  );
  const vlog = app.createProject(
    { title: "Sunday vlog series", goalId: launch.id, areaId: indie.id },
    ctx,
  );
  const base = app.createProject(
    { title: "Base building", goalId: marathon.id, areaId: health.id },
    ctx,
  );
  app.createProject({ title: "Race prep", goalId: marathon.id, areaId: health.id }, ctx);

  const titlesSd = [
    "Study vector clocks",
    "Sketch CAP tradeoffs",
    "Read Dynamo paper",
    "Practice consistent hashing",
    "Whiteboard rate limiter",
    "Review gossip protocols",
  ];
  const sdTasks = titlesSd.map((title, i) =>
    app.createTask({ title, projectId: systemDesign.id, priority: i < 2 ? "high" : "medium" }, ctx),
  );
  for (const t of sdTasks.slice(0, 4)) app.completeTask(t.id, ctx);

  for (const title of ["Draft self-review", "Collect peer feedback", "Update ladder notes"]) {
    app.createTask({ title, projectId: promo.id }, ctx);
  }

  const mvpTasks = ["Auth flow", "SQLite persistence", "Today view", "Focus timer", "Export JSON"].map(
    (title) => app.createTask({ title, projectId: mvp.id }, ctx),
  );
  app.completeTask(mvpTasks[0]!.id, ctx);
  app.completeTask(mvpTasks[1]!.id, ctx);

  const vlogTasks = ["Outline episode 1", "Record A-roll", "Edit cut", "Thumbnails"].map((title) =>
    app.createTask({ title, projectId: vlog.id }, ctx),
  );
  app.completeTask(vlogTasks[0]!.id, ctx);

  const baseTasks = ["Easy 5k", "Long run Sunday", "Mobility routine", "Track sleep"].map((title) =>
    app.createTask({ title, projectId: base.id }, ctx),
  );
  for (const t of baseTasks.slice(0, 3)) app.completeTask(t.id, ctx);

  const due = app.createTask(
    {
      title: "Write design doc outline",
      projectId: systemDesign.id,
      dueDate: today,
      priority: "high",
    },
    ctx,
  );
  const planned = app.createTask(
    {
      title: "Polish landing page copy",
      projectId: mvp.id,
      dueDate: addDays(today, 16),
      priority: "medium",
    },
    ctx,
  );
  app.addTaskToPlan(planned.id, ctx);
  app.addTaskToPlan(due.id, ctx);

  app.createTask({ title: "Buy new running shoes" }, ctx);

  const read = app.createHabit({ title: "Read 20 minutes", areaId: career.id, startDate: addDays(today, -20) }, ctx);
  const exercise = app.createHabit({ title: "Exercise", areaId: health.id, startDate: addDays(today, -20) }, ctx);
  const nosocial = app.createHabit(
    { title: "No social media before work", areaId: indie.id, startDate: addDays(today, -20) },
    ctx,
  );

  for (let i = 1; i <= 3; i++) app.checkHabit(read.id, addDays(today, -i), ctx);
  app.checkHabit(read.id, today, ctx);
  for (let i = 1; i <= 5; i++) app.checkHabit(nosocial.id, addDays(today, -i), ctx);
  app.checkHabit(nosocial.id, today, ctx);
  void exercise;

  // Record completed focus with real durations (bypass live timer)
  const now = nowUtc();
  const insertFocus = (seconds: number, taskId: typeof due.id, areaId: typeof career.id, projectId: typeof systemDesign.id) => {
    const session: FocusSession = {
      id: newId(),
      taskId,
      projectId,
      areaId,
      startedAt: now,
      startedLocalDate: today,
      startedTimeZoneId: ctx.timeZoneId,
      expectedEndAt: now,
      endedAt: now,
      targetDurationSeconds: seconds,
      actualDurationSeconds: seconds,
      status: "completed",
      createdAt: now,
      updatedAt: now,
    };
    uow.focusSessions.insert(session);
  };
  insertFocus(25 * 60, due.id, career.id, systemDesign.id);
  insertFocus(45 * 60, planned.id, indie.id, mvp.id);

  app.saveReflection(
    {
      energyRating: 4,
      wentWell: "Deep work block on system design held.",
      improveTomorrow: "Protect morning focus before Slack.",
    },
    ctx,
  );

}
