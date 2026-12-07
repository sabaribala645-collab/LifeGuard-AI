import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

async function newUser(page: Page, name: string) {
  const email = "browser-" + crypto.randomUUID() + "@example.com";
  const password = "LifeGuard-test-" + crypto.randomUUID();
  const response = await page.request.post("/api/auth/register", {
    data: { name, email, password },
  });
  expect(response.status()).toBe(201);
  expect((await page.request.get("/api/me")).status()).toBe(401);
  const login = await page.request.post("/api/auth/login", { data: { email, password } });
  expect(login.status()).toBe(200);
  return { email, password };
}
test("reviewing a renewed document closes its old obligation and retains its versions", async ({
  page,
}) => {
  await newUser(page, "Review user");
  await page.goto("/workspace?view=vault");
  await page.getByRole("button", { name: "Upload document" }).click();
  await page
    .getByLabel("PDF or image")
    .setInputFiles(
      path.resolve("../tests/fixtures/documents/bike-policy-initial.pdf"),
    );
  await page.getByLabel("Document title").fill("Journey bike policy");
  await page.getByRole("button", { name: "Upload and extract" }).click();
  await expect(page.getByLabel("Expiry date")).toBeVisible();
  await page.getByRole("button", { name: "Confirm details" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  const original = await (await page.request.get("/api/documents")).json();
  const priorId = original[0].obligation_id;
  expect(priorId).toBeTruthy();
  await page.getByRole("button", { name: "Add version" }).click();
  await page
    .getByLabel("PDF or image")
    .setInputFiles(
      path.resolve("../tests/fixtures/documents/bike-policy-renewed.pdf"),
    );
  await page.getByRole("button", { name: "Upload version" }).click();
  await expect(page.getByText("Version 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Confirm details" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toHaveCount(2);
  const refreshed = await (await page.request.get("/api/documents")).json();
  expect(refreshed[0].obligation_id).not.toBe(priorId);
  const history = await (
    await page.request.get("/api/obligations/" + priorId)
  ).json();
  expect(["completed", "renewed"]).toContain(history.status);
  await page.reload();
  await page.getByRole("button", { name: /Journey bike policy/ }).click();
  await expect(page.getByText("Version 2", { exact: true })).toBeVisible();
});
test("a family member sees only explicitly shared emergency cards and loses access after revocation", async ({
  page,
  browser,
  baseURL,
}) => {
  await newUser(page, "Household owner");
  const second = await browser.newContext({ baseURL });
  try {
    const member = await second.newPage();
    const invitee = await newUser(member, "Household member");
    await page.goto("/workspace?view=family");
    await page.getByLabel("Workspace name").fill("Journey household");
    await page
      .getByRole("button", { name: "Create workspace", exact: true })
      .click();
    await page.getByLabel("Email address").fill(invitee.email);
    await page.getByRole("button", { name: "Create invitation" }).click();
    const token = await page
      .getByLabel(/Share this invitation code/)
      .inputValue();
    await member.goto("/workspace?view=family");
    await member.getByLabel("Invitation code").fill(token);
    await member.getByRole("button", { name: "Join workspace" }).click();
    await expect(
      member.getByText(invitee.email, { exact: false }).first(),
    ).toBeVisible();
    await page.goto("/workspace?view=emergency");
    await page.getByRole("button", { name: "Add emergency card" }).click();
    await page.getByLabel("Contact name").fill("Emergency contact");
    await page.getByLabel("Phone number").fill("0000000000");
    await page.getByRole("button", { name: "Save card" }).click();
    await expect(
      page.getByRole("heading", { name: "Emergency contact" }),
    ).toBeVisible();
    await member.goto("/workspace?view=emergency");
    await expect(member.getByText("No emergency cards yet")).toBeVisible();
    await page.getByRole("button", { name: "Manage access" }).click();
    await page.getByRole("button", { name: "Grant access" }).click();
    await expect(
      page.getByRole("button", { name: "Revoke access" }),
    ).toBeVisible();
    await member.reload();
    await expect(
      member.getByRole("heading", { name: "Emergency contact" }),
    ).toBeVisible();
    expect(
      await member.getByRole("button", { name: "Manage access" }).count(),
    ).toBe(0);
    await page.getByRole("button", { name: "Revoke access" }).click();
    await expect(
      page.getByRole("button", { name: "Grant access" }),
    ).toBeVisible();
    await member.reload();
    await expect(member.getByText("No emergency cards yet")).toBeVisible();
  } finally {
    await second.close();
  }
});
