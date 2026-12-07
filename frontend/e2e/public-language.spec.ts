import { expect, test } from "@playwright/test";

test("Tamil landing, registration and onboarding preserve the workspace preference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Your life admin",
  );
  await page.getByRole("button", { name: /Switch to Tamil/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ta");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "உங்கள் பொறுப்புகள்",
  );
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBeTruthy();
  await page.getByRole("link", { name: "தொடங்கு", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ta");
  await page.getByLabel("உங்கள் பெயர்").fill("மாதிரி");
  const email = "language-" + crypto.randomUUID() + "@example.org";
  const password = "Browser-" + crypto.randomUUID();
  await page.getByLabel("மின்னஞ்சல் முகவரி").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "கணக்கை உருவாக்கு" }).click();
  await expect(page).toHaveURL(/\/login\?registered=1$/);
  await expect(page.getByRole("status")).toHaveText("கணக்கு உருவாக்கப்பட்டது. தொடர உள்நுழையவும்.");
  await page.getByLabel("மின்னஞ்சல் முகவரி").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", {name:"உள்நுழை",exact:true}).click();
  await expect(
    page.getByRole("heading", { name: "எவற்றை நிர்வகிக்கிறீர்கள்?" }),
  ).toBeVisible();
  await page.getByLabel("ஆவணங்கள்", { exact: true }).check();
  await page.getByRole("button", { name: "பரிந்துரைகளைச் சரிபார்" }).click();
  await page.getByLabel("ஓட்டுநர் உரிமக் காலாவதியைச் சரிபார்").fill("2032-06-01");
  await page.getByRole("button", { name: "உறுதிப்படுத்தித் தொடரவும்" }).click();
  await expect(page).toHaveURL(/workspace/);
  const prefs = await (await page.request.get("/api/preferences")).json();
  expect(prefs.language).toBe("ta");
  expect(prefs.onboarding_complete).toBe(true);
  const obligations = await (await page.request.get("/api/obligations")).json();
  expect(obligations[0].due_date).toBe("2032-06-01");
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "மீண்டும் வரவேற்கிறோம்." }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Switch to English/ }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
});
