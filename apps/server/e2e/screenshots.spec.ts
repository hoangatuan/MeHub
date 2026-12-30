import { expect, test } from "@playwright/test";
import path from "node:path";

const out = "/opt/cursor/artifacts";

test("capture Soft Sage screens", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const [route, name] of [
    ["/today", "today"],
    ["/goals", "goals"],
    ["/tasks", "tasks"],
    ["/habits", "habits"],
    ["/insights", "insights"],
  ] as const) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(out, "today-phone.png"), fullPage: true });
});
