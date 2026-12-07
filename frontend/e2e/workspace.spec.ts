import { test, expect } from "@playwright/test";

test("a new user confirms an onboarding suggestion and signs back into the same workspace", async ({
  page,
}) => {
  const email = "journey-" + crypto.randomUUID() + "@example.com";
  const password = "Synthetic-test-account-" + crypto.randomUUID();
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Meera");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login\?registered=1$/);
  await expect(page.getByRole("status")).toHaveText("Account created. Sign in to continue.");
  expect((await page.request.get("/api/me")).status()).toBe(401);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/onboarding/);
  await page.getByLabel("Subscriptions", { exact: true }).check();
  await page.getByRole("button", { name: "Review suggestions" }).click();
  await page.getByLabel("Review subscription renewal").fill("2030-10-01");
  await page.getByRole("button", { name: "Confirm and continue" }).click();
  await expect(page).toHaveURL(/workspace/);
  const getRecords = async () =>
    (await (await page.request.get("/api/obligations")).json()) as {
      title: string;
    }[];
  expect((await getRecords()).map((x) => x.title)).toContain(
    "Review subscription renewal",
  );
  const session = await (await page.request.get("/api/me")).json();
  await page.request.post("/api/auth/logout", {
    headers: { "X-CSRF-Token": session.csrf_token },
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/workspace/);
  expect((await getRecords()).map((x) => x.title)).toContain(
    "Review subscription renewal",
  );
});

test("mobile landing opens an isolated demo workspace", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Your life admin/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Explore demo" }).click();
  await expect(page).toHaveURL(/workspace/);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const records = await (await page.request.get("/api/assets")).json();
  expect(records.map((a: { category: string }) => a.category)).toContain(
    "Bike",
  );
});

test("review and renew a private insurance PDF through the vault",async({page})=>{
 const demo=await page.request.post("/api/auth/demo");
 expect(demo.ok()).toBeTruthy();
 await page.goto("/workspace?view=vault");
 await page.getByRole("button",{name:"Upload document",exact:true}).click();
 await page.locator('input[type=file]').setInputFiles("../tests/fixtures/documents/bike-policy-initial.pdf");
 await page.getByLabel("Document title",{exact:true}).fill("Test motorcycle policy");
 await page.getByLabel("Related asset").selectOption({label:"Royal Enfield Classic 350"});
 await page.getByRole("button",{name:"Upload and extract"}).click();
 await expect(page.getByRole("heading",{name:"Confirm extracted details"})).toBeVisible();
 const originalDate=await page.getByLabel("Expiry date",{exact:true}).inputValue();
 expect(originalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
 await page.getByRole("button",{name:"Confirm details",exact:true}).click();
 await expect(page.getByText("Confirmed",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Add version",exact:true}).click();
 await page.locator('input[type=file]').setInputFiles("../tests/fixtures/documents/bike-policy-renewed.pdf");
 await page.getByRole("button",{name:"Upload version",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Confirm extracted details"})).toBeVisible();
 const newDate=await page.getByLabel("Expiry date",{exact:true}).inputValue();
 expect(newDate>originalDate).toBeTruthy();
 await page.getByRole("button",{name:"Confirm details",exact:true}).click();
 await expect(page.getByText("Confirmed",{exact:true})).toHaveCount(2);
 const docs=await (await page.request.get("/api/documents")).json();
 const doc=docs.find((d:{title:string})=>d.title==="Test motorcycle policy");
 expect(doc.expiry_date).toBe(newDate);
 const obligation=await (await page.request.get("/api/obligations/"+doc.obligation_id)).json();
 expect(obligation.previous_id).toBeTruthy();
});

test("access to the workspace requires a signed-in session",async({page})=>{
 await page.goto("/onboarding");
 await expect(page).toHaveURL(/login/);
 await page.goto("/workspace");
 await expect(page).toHaveURL(/login/);
 expect((await page.request.get("/api/documents")).status()).toBe(401);
});
