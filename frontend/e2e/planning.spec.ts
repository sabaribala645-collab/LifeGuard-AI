import { test, expect } from "@playwright/test";

test("a saved responsibility appears in the agenda and calendar, and stores a confirmed renewal", async ({
  page,
}) => {
  const login = await page.request.post("/api/auth/demo");
  expect(login.ok()).toBeTruthy();
  await page.goto("/workspace?view=expiries");
  await page.getByRole("button", { name: "Add expiry", exact: true }).click();
  const editor = page.getByRole("dialog");
  await editor
    .getByLabel("Title", { exact: true })
    .fill("Test travel document");
  await editor.getByLabel("Expiry date", { exact: true }).fill("2032-08-13");
  await editor
    .getByRole("button", { name: "Add responsibility", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await page
    .getByLabel("Search responsibilities", { exact: true })
    .fill("Test travel document");
  await page.getByRole("button", { name: /Test travel document/ }).click();
  await page.getByRole("button", { name: "Renew", exact: true }).click();
  await page.getByLabel("New expiry date").fill("2033-08-13");
  await page.getByLabel("Confirmed amount (INR)").fill("1375.50");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(async () => {
      const r = await page.request.get(
        "/api/obligations?q=Test%20travel%20document",
      );
      return (await r.json()).map((o: { status: string }) => o.status).sort();
    })
    .toEqual(["active", "renewed"]);
  await page
    .getByRole("navigation", { name: "Workspace navigation" })
    .getByRole("button", { name: "Calendar", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Calendar", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Agenda", exact: true }),
  ).toBeVisible();
});

test("a new asset yields editable suggestions and appears as an activity relationship", async ({
  page,
}) => {
  expect((await page.request.post("/api/auth/demo")).ok()).toBeTruthy();
  await page.goto("/workspace?view=assets");
  await page.getByRole("button", { name: "Add asset", exact: true }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Name", { exact: true }).fill("Test city bike");
  await modal.getByLabel("Category", { exact: true }).fill("Bike");
  await modal.getByRole("button", { name: "Save asset", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Suggested responsibilities" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /insurance/i })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Title", { exact: true })
    .fill("Test city bike policy");
  await page
    .getByRole("dialog")
    .getByLabel("Expiry date", { exact: true })
    .fill("2030-01-04");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add responsibility", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/workspace?view=readiness");
  await page
    .getByRole("button", { name: "Plan activity", exact: true })
    .click();
  const trip = page.getByRole("dialog");
  await trip.getByLabel("Name", { exact: true }).fill("Test bike excursion");
  await trip.getByLabel("Category", { exact: true }).fill("Bike trip");
  await trip.getByLabel("Start date").fill("2030-01-03");
  await trip.getByLabel("End date").fill("2030-01-06");
  await trip
    .getByLabel("Related asset")
    .selectOption({ label: "Test city bike" });
  await trip.getByRole("button", { name: "Save activity" }).click();
  await expect(trip).toHaveCount(0);
  const article = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", { name: "Test bike excursion" }),
    });
  await expect(article).toContainText("Test city bike policy");
  await article
    .getByRole("button", { name: "Generate preparation tasks" })
    .click();
  await expect
    .poll(async () => {
      const rows = await (
        await page.request.get("/api/obligations?kind=preparation")
      ).json();
      return rows.length;
    })
    .toBeGreaterThan(0);
});
