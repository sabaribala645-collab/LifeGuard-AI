import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SupportFeature from "./SupportFeature";
import { api } from "@/lib/api";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
const request = vi.mocked(api);
const me = {
  id: "self",
  name: "Demo",
  email: "demo@example.test",
  workspace_id: "family",
  role: "owner",
  workspaces: [{ id: "family", kind: "family", name: "Home", role: "owner" }],
};
const doc = {
  id: "d",
  owner_id: "self",
  title: "Bike insurance",
  category: "Insurance",
  shared_with: [],
  tags: [],
  versions: [
    {
      id: "v",
      confirmed: false,
      retained: true,
      number: 1,
      filename: "policy.pdf",
      extraction: {
        issue_date: "2025-01-01",
        expiry_date: "2026-01-01",
        ambiguous_fields: [],
        evidence: ["Valid until 2026-01-01"],
      },
    },
  ],
};
function routes(data: Record<string, unknown> = {}) {
  const values: Record<string, unknown> = {
    "/me": me,
    "/documents": [doc],
    "/assets": [],
    "/emergency": [],
    "/family/members": [],
    "/family/history": [],
    "/family/invitations": [],
    "/preferences": { timezone: "Asia/Kolkata" },
    ...data,
  };
  request.mockImplementation(async (path, init) => {
    if (init?.method) return values[init.method + " " + path];
    if (path in values) return values[path];
    return [];
  });
}
beforeEach(() => {
  request.mockReset();
});
afterEach(cleanup);
describe("Reviewed workspace operations", () => {
  it("requires an explicit confirmation before applying corrected dates", async () => {
    routes();
    render(<SupportFeature section="vault" />);
    fireEvent.click(
      await screen.findByRole("button", { name: /Bike insurance/ }),
    );
    const expiry = await screen.findByLabelText("Expiry date");
    expect(request.mock.calls.filter(([, init]) => init?.method)).toHaveLength(
      0,
    );
    fireEvent.change(expiry, { target: { value: "2027-11-19" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm details" }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        "/documents/d/confirm",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"expiry_date":"2027-11-19"'),
        }),
      ),
    );
  });
  it("keeps shared document views read-only for a viewer", async () => {
    routes({
      "/me": { ...me, role: "viewer" },
      "/documents": [{ ...doc, owner_id: "another" }],
    });
    render(<SupportFeature section="vault" />);
    fireEvent.click(
      await screen.findByRole("button", { name: /Bike insurance/ }),
    );
    expect(await screen.findByRole("link", { name: "Preview" })).toBeTruthy();
    for (const name of [
      "Upload document",
      "Add version",
      "Confirm details",
      "Sharing",
    ])
      expect(screen.queryByRole("button", { name })).toBeNull();
  });
  it("reports transport errors and retries document loads", async () => {
    routes();
    const back = request.getMockImplementation()!;
    let failed = false;
    request.mockImplementation(async (path, init) => {
      if (path === "/documents" && !failed) {
        failed = true;
        throw Error("Vault unavailable");
      }
      return back(path, init);
    });
    render(<SupportFeature section="vault" />);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Vault unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("button", { name: /Bike insurance/ }),
    ).toBeTruthy();
  });
  it("sends assistant questions with provider opt-in off and presents sources", async () => {
    routes({
      "POST /assistant": {
        answer: "One refund is overdue.",
        sources: [
          { id: "refund", title: "Rail ticket refund", kind: "recovery" },
        ],
        assumptions: ["Recorded items only."],
        provider: "deterministic",
      },
    });
    render(<SupportFeature section="assistant" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Which refunds are overdue?" }),
    );
    await screen.findByText("Rail ticket refund");
    expect(screen.getByText("Recorded items only.")).toBeTruthy();
    expect(request).toHaveBeenCalledWith(
      "/assistant",
      expect.objectContaining({
        body: expect.stringContaining('"allow_provider":false'),
      }),
    );
  });
  it("lets a member read an emergency card without owner controls", async () => {
    routes({
      "/emergency": [
        {
          id: "e",
          owner_id: "other",
          name: "Emergency desk",
          phone: "1234",
          relationship: "Contact",
        },
      ],
    });
    render(<SupportFeature section="emergency" lang="ta" />);
    await screen.findByRole("heading", { name: "Emergency desk" });
    expect(
      screen.getByRole("link", { name: "1234" }).getAttribute("href"),
    ).toBe("tel:1234");
    expect(screen.queryByRole("button", { name: "அணுகலை நிர்வகி" })).toBeNull();
  });
});
