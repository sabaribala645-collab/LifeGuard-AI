import { test, expect } from "@playwright/test";
import type axe from "axe-core";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

for (const path of ["/", "/login", "/workspace"]) {
  test("keyboard and accessibility checks on " + path, async ({ page }) => {
    if (path === "/workspace")
      expect((await page.request.post("/api/auth/demo")).ok()).toBeTruthy();
    await page.goto(path);
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBeTruthy();
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const issues = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
        },
      });
      return result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        targets: v.nodes.map((n) => String(n.target)),
      }));
    });
    expect(issues).toEqual([]);
  });
}
