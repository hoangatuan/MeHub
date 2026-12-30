import { expect, test } from "@playwright/test";

const headers = {
  "content-type": "application/json",
  "x-mehub-local-date": new Intl.DateTimeFormat("en-CA").format(new Date()),
  "x-mehub-time-zone": "UTC",
};

test("phase 1 release gate flow", async ({ page, request }) => {
  const goal = await request.post("/api/goals", {
    headers,
    data: { title: "E2E Goal" },
  });
  expect(goal.ok()).toBeTruthy();
  const goalId = (await goal.json()).goal.id as string;

  const project = await request.post("/api/projects", {
    headers,
    data: { title: "E2E Project", goalId },
  });
  expect(project.ok()).toBeTruthy();
  const projectId = (await project.json()).project.id as string;

  const today = headers["x-mehub-local-date"];
  const taskRes = await request.post("/api/tasks", {
    headers,
    data: { title: "E2E Task", projectId, dueDate: today },
  });
  expect(taskRes.ok()).toBeTruthy();
  const taskId = (await taskRes.json()).task.id as string;

  const planned = await request.post("/api/tasks", {
    headers,
    data: { title: "E2E Planned Later", projectId, dueDate: "2099-01-01" },
  });
  const plannedId = (await planned.json()).task.id as string;
  await request.post("/api/today/plan", { headers, data: { taskId: plannedId } });

  await request.post("/api/focus/start", {
    headers,
    data: { targetDurationSeconds: 60, taskId },
  });
  await request.post("/api/focus/end", { headers });
  await request.post(`/api/tasks/${taskId}/complete`, { headers });

  const habit = await request.post("/api/habits", {
    headers,
    data: { title: "E2E Habit" },
  });
  const habitId = (await habit.json()).habit.id as string;
  await request.post(`/api/habits/${habitId}/check`, { headers, data: {} });

  await request.put("/api/review", {
    headers,
    data: { energyRating: 4, wentWell: "Shipped the loop", improveTomorrow: "Protect focus" },
  });

  const insights = await request.get("/api/insights?range=today", { headers });
  expect(insights.ok()).toBeTruthy();
  const insightBody = await insights.json();
  expect(insightBody.tasks.completed).toBeGreaterThanOrEqual(1);

  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await expect(page.getByText("E2E Task").first()).toBeVisible();
  await expect(page.getByText("E2E Habit").first()).toBeVisible();

  await page.goto("/goals");
  await expect(page.getByText("E2E Goal").first()).toBeVisible();
  await expect(page.getByText("E2E Project").first()).toBeVisible();

  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: "Insights", exact: true })).toBeVisible();
});
