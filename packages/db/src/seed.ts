import {
  addDays,
  createApp,
  newId,
  nowUtc,
  type ClientContext,
  type FocusSession,
  type UnitOfWork,
} from "@mehub/core";

function fitHeat(
  base: number[],
  endedOn: number,
  streak: number,
  doneToday: boolean,
  recentMoves = 0,
): number[] {
  const bits = base.slice();
  bits[104] = doneToday ? 1 : 0;
  if (doneToday) {
    for (let s = 1; s < streak; s++) bits[104 - s] = 1;
    if (streak > 0) bits[104 - streak] = 0;
  } else {
    for (let s = 1; s <= streak; s++) bits[104 - s] = 1;
    bits[104 - streak - 1] = 0;
  }
  const locked = new Set<number>();
  if (doneToday) {
    for (let s = 0; s < streak; s++) locked.add(104 - s);
    locked.add(104 - streak);
  } else {
    locked.add(104);
    for (let s = 1; s <= streak; s++) locked.add(104 - s);
    locked.add(104 - streak - 1);
  }
  const count = () => bits.slice(74, 104).reduce((sum, bit) => sum + bit, 0);
  for (let i = 74; i <= 103 && count() > endedOn; i++) {
    if (!locked.has(i) && bits[i]) bits[i] = 0;
  }
  for (let i = 103; i >= 74 && count() < endedOn; i--) {
    if (!locked.has(i) && !bits[i]) bits[i] = 1;
  }
  let moved = 0;
  for (let i = 98; i <= 103 && moved < recentMoves; i++) {
    if (locked.has(i) || !bits[i]) continue;
    const replacement = bits.slice(74, 98).findIndex((bit, idx) => !bit && !locked.has(74 + idx));
    if (replacement < 0) break;
    bits[i] = 0;
    bits[74 + replacement] = 1;
    moved += 1;
  }
  return bits;
}

const HEAT = {
  read: fitHeat(
    [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    22,
    3,
    true,
    1,
  ),
  exercise: fitHeat(
    [1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0],
    19,
    0,
    false,
    2,
  ),
  nosocial: fitHeat(
    [0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
    16,
    5,
    true,
  ),
};

function applyHeat(
  app: ReturnType<typeof createApp>,
  habitId: Parameters<ReturnType<typeof createApp>["checkHabit"]>[0],
  pattern: number[],
  today: ClientContext["localDate"],
  ctx: ClientContext,
  doneToday: boolean,
) {
  const bits = pattern.slice(-105);
  bits[bits.length - 1] = doneToday ? 1 : 0;
  bits.forEach((on, i) => {
    if (!on) return;
    app.checkHabit(habitId, addDays(today, i - (bits.length - 1)), ctx);
  });
}

/** Demo dataset aligned with Soft Sage mockups, dated relative to ctx.localDate. */
export function seedDemoData(uow: UnitOfWork, ctx: ClientContext): void {
  const app = createApp(uow);
  const today = ctx.localDate;

  const career = app.createArea({ name: "Career", color: "#6b8cae" }, ctx);
  const indie = app.createArea({ name: "Indie", color: "#3d7a5c" }, ctx);
  const health = app.createArea({ name: "Health", color: "#c48a5a" }, ctx);

  const staff = app.createGoal(
    { title: "Become a Staff Engineer", areaId: career.id, targetDate: addDays(today, 90) },
    ctx,
  );
  const launch = app.createGoal(
    { title: "Launch my first indie app", areaId: indie.id, targetDate: addDays(today, 47) },
    ctx,
  );
  const marathon = app.createGoal(
    { title: "Run a half marathon", areaId: health.id, targetDate: addDays(today, 103) },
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
  const race = app.createProject({ title: "Race prep", goalId: marathon.id, areaId: health.id }, ctx);

  const mvpReq = app.createTask(
    { title: "Define MVP requirements", projectId: mvp.id, priority: "high", dueDate: today },
    ctx,
  );
  const gym = app.createTask({ title: "Book gym session", projectId: base.id }, ctx);
  const outline = app.createTask(
    { title: "Outline promotion narrative", projectId: promo.id, dueDate: addDays(today, 7) },
    ctx,
  );
  app.addTaskToPlan(outline.id, ctx);
  const draftNotes = app.createTask(
    { title: "Draft system design notes", projectId: systemDesign.id, dueDate: today },
    ctx,
  );
  app.createTask({ title: "Clarify deployment notes" }, ctx);
  app.createTask({ title: "Schedule long run route", projectId: race.id, dueDate: addDays(today, 5) }, ctx);
  app.createTask({ title: "Buy new running shoes" }, ctx);

  const reviewWeekly = app.createTask(
    { title: "Review weekly learning goals", projectId: systemDesign.id, dueDate: today },
    ctx,
  );
  app.completeTask(reviewWeekly.id, ctx);
  const vlogIdea = app.createTask(
    { title: "Capture idea for Sunday vlog", projectId: vlog.id, dueDate: today },
    ctx,
  );
  app.completeTask(vlogIdea.id, ctx);

  const earlier = { ...ctx, localDate: addDays(today, -8) };
  const finishEarlier = (title: string, projectId: typeof systemDesign.id) => {
    app.completeTask(app.createTask({ title, projectId }, ctx).id, earlier);
  };
  for (const title of ["Study vector clocks", "Sketch CAP tradeoffs", "Read Dynamo paper"]) {
    finishEarlier(title, systemDesign.id);
  }
  finishEarlier("Compare queue designs", systemDesign.id);
  finishEarlier("Draft self-review", promo.id);
  finishEarlier("Collect peer feedback", promo.id);
  finishEarlier("Ship auth flow", mvp.id);
  finishEarlier("SQLite persistence", mvp.id);
  finishEarlier("Today view polish", mvp.id);
  finishEarlier("Focus timer", mvp.id);
  for (const title of ["Record A-roll", "Edit cut", "Thumbnails"]) {
    finishEarlier(title, vlog.id);
  }
  finishEarlier("Easy 5k", base.id);
  finishEarlier("Long run Sunday", base.id);
  finishEarlier("Mobility routine", base.id);
  finishEarlier("Plan race-week meals", race.id);

  const read = app.createHabit({ title: "Read 20 minutes", areaId: career.id, startDate: addDays(today, -120) }, ctx);
  const exercise = app.createHabit({ title: "Exercise", areaId: health.id, startDate: addDays(today, -120) }, ctx);
  const nosocial = app.createHabit(
    { title: "No social media before work", areaId: indie.id, startDate: addDays(today, -120) },
    ctx,
  );
  applyHeat(app, read.id, HEAT.read, today, ctx, true);
  applyHeat(app, exercise.id, HEAT.exercise, today, ctx, false);
  applyHeat(app, nosocial.id, HEAT.nosocial, today, ctx, true);

  const setDay = (habitId: typeof read.id, offset: number, on: boolean) => {
    const d = addDays(today, offset);
    if (on) app.checkHabit(habitId, d, ctx);
    else app.uncheckHabit(habitId, d, ctx);
  };
  setDay(read.id, 0, true);
  setDay(read.id, -1, true);
  setDay(read.id, -2, true);
  setDay(read.id, -3, false);
  setDay(exercise.id, 0, false);
  setDay(nosocial.id, 0, true);
  setDay(nosocial.id, -1, true);
  setDay(nosocial.id, -2, true);
  setDay(nosocial.id, -3, true);
  setDay(nosocial.id, -4, true);
  setDay(nosocial.id, -5, false);

  const insertFocus = (
    seconds: number,
    localDate: typeof today,
    taskId: typeof draftNotes.id | null,
    areaId: typeof career.id | null,
    projectId: typeof systemDesign.id | null,
  ) => {
    const now = nowUtc();
    const session: FocusSession = {
      id: newId(),
      taskId,
      projectId,
      areaId,
      startedAt: now,
      startedLocalDate: localDate,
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

  // 7-day focus totals matching mockup bars: 65, 90, 40, 55, 90, 70, 70 minutes.
  const week: Array<{ chunks: number[]; area: "career" | "indie" }> = [
    { chunks: [25, 40], area: "career" },
    { chunks: [45, 45], area: "career" },
    { chunks: [25, 15], area: "indie" },
    { chunks: [25, 30], area: "indie" },
    { chunks: [45, 45], area: "career" },
    { chunks: [25, 45], area: "career" },
  ];
  week.forEach((row, idx) => {
    const date = addDays(today, idx - 6);
    for (const minutes of row.chunks) {
      if (row.area === "career") {
        insertFocus(minutes * 60, date, draftNotes.id, career.id, systemDesign.id);
      } else {
        insertFocus(minutes * 60, date, mvpReq.id, indie.id, mvp.id);
      }
    }
  });
  insertFocus(25 * 60, today, mvpReq.id, indie.id, mvp.id);
  insertFocus(45 * 60, today, draftNotes.id, indie.id, mvp.id);

  const pastRates = [0.5, 1, 1, 0.5, 1, 1];
  pastRates.forEach((rate, idx) => {
    const d = addDays(today, idx - 6);
    const past = { ...ctx, localDate: d };
    const a = app.createTask({ title: `Plan check ${idx + 1}a`, dueDate: d }, past);
    const b = app.createTask({ title: `Plan check ${idx + 1}b`, dueDate: d }, past);
    app.getToday(past);
    if (rate >= 0.5) app.completeTask(a.id, past);
    if (rate >= 0.7) app.completeTask(b.id, past);
    // Archive on today's context so ended-day plan rows stay in history.
    app.archiveTask(a.id, ctx);
    app.archiveTask(b.id, ctx);
  });
  app.updateTask(gym.id, { dueDate: addDays(today, -2) }, ctx);
}
