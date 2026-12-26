import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import messages from "../../messages/en/index";

const { findManyMock, findSessionMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  findSessionMock: vi.fn(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: { findMany: findManyMock },
    session: { findUnique: findSessionMock },
  },
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "cr_session" ? { name, value: "token" } : undefined,
  }),
}));

import RuleCountsPage from "../../app/(admin)/rule-counts/page";

const copy = messages.pages.ruleCounts;

function signIn(kind: "login" | "invite") {
  findSessionMock.mockResolvedValue({
    id: "session-1",
    kind,
    inviteRuleIds: [],
    expiresAt: new Date(Date.now() + 60_000),
    user: { id: "admin-1", email: "ops@example.org" },
  });
}

describe("who can open the Rule counts page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("RULE_ADMIN_EMAILS", "ops@example.org");
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
    findManyMock.mockResolvedValue([]);
  });

  it("asks a named admin who only opened an invitation email to log in", async () => {
    signIn("invite");
    render(await RuleCountsPage());
    expect(screen.getByText(copy.signIn)).toBeInTheDocument();
    expect(findManyMock).not.toHaveBeenCalled();
  });

  it("shows the counts to a named admin who logged in", async () => {
    signIn("login");
    render(await RuleCountsPage());
    expect(screen.getByText(copy.intro)).toBeInTheDocument();
    expect(findManyMock).toHaveBeenCalled();
    for (const [query] of findManyMock.mock.calls) {
      expect(query.where).toMatchObject({ seeded: false, uneditedCopy: false });
    }
  });
});
