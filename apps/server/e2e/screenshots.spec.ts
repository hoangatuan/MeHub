import { expect, test } from "@playwright/test";
import path from "node:path";

const out = "/opt/cursor/artifacts";

test("capture Soft Sage screens", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 980 });

  const ready: Record<string, string> = {
    today: "Define MVP requirements",
    goals: "Become a Staff Engineer",
    tasks: "Open · 7",
    habits: "Last 15 weeks",
    insights: "Focus time by day",
  };

  for (const [route, name] of [
    ["/today", "today"],
    ["/goals", "goals"],
    ["/tasks", "tasks"],
    ["/habits", "habits"],
    ["/insights", "insights"],
  ] as const) {
    if (name === "goals") await page.setViewportSize({ width: 1280, height: 1100 });
    else await page.setViewportSize({ width: 1280, height: 980 });
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(ready[name]!, { exact: name === "tasks" }).first()).toBeVisible();
    await page.screenshot({ path: path.join(out, `${name}.png`) });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await expect(page.getByText("Show more")).toBeVisible();
  await page.screenshot({ path: path.join(out, "today-phone.png") });
});
