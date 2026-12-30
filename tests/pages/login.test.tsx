import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

const getSessionUser = vi.hoisted(() => vi.fn());
const getInviteSession = vi.hoisted(() => vi.fn());
const isDatabaseConfigured = vi.hoisted(() => vi.fn());
const findStakeholder = vi.hoisted(() => vi.fn());
const query = vi.hoisted(() => ({ current: "" }));
const redirect = vi.hoisted(() =>
  vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
);

vi.mock("next/navigation", () => ({
  redirect,
  useSearchParams: () => new URLSearchParams(query.current),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
}));
vi.mock("../../lib/server/session", () => ({
  getInviteSession,
  getSessionUser,
}));
vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured,
  getSessionPepper: () => "pepper",
}));
vi.mock("../../lib/server/db", () => ({
  prisma: { ruleStakeholder: { findUnique: findStakeholder } },
}));

import LoginPage from "../../app/(app)/login/page";
import { stakeholderWrongAccountLoginPath } from "../../lib/create/confirmLinkPaths";
import { hashSessionToken } from "../../lib/server/hash";

function open(params: Record<string, string>) {
  query.current = new URLSearchParams(params).toString();
  return LoginPage({ searchParams: Promise.resolve(params) });
}

describe("/login", () => {
  beforeEach(() => {
    redirect.mockClear();
    query.current = "";
    findStakeholder.mockReset();
    findStakeholder.mockResolvedValue(null);
    isDatabaseConfigured.mockReturnValue(true);
    getSessionUser.mockReset();
    getSessionUser.mockResolvedValue({ id: "u1", email: "dani@example.com" });
    getInviteSession.mockReset();
    getInviteSession.mockResolvedValue(null);
  });

  it.each([
    [{}, "/profile"],
    [{ next: "/invite/rule-1" }, "/invite/rule-1"],
    [{ next: "https://evil.example" }, "/"],
    [{ next: "//evil.example" }, "/"],
    [{ next: "/\\evil.example" }, "/"],
  ])("sends a logged-in visitor on (%j)", async (params, path) => {
    await expect(open(params as Record<string, string>)).rejects.toThrow(
      `redirect:${path}`,
    );
  });

  it.each([
    "invalid_link",
    "expired_link",
    "server",
    "stakeholder_wrong_account",
  ])("keeps the message for a failed link when logged in (%s)", async (error) => {
    await open({ error });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("shows the form when nobody is logged in", async () => {
    getSessionUser.mockResolvedValue(null);
    renderWithProviders(await open({}));
    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("fills in the address of an invitation opened in this browser", async () => {
    getSessionUser.mockResolvedValue(null);
    getInviteSession.mockResolvedValue({ user: { email: "ro@example.com" } });
    renderWithProviders(await open({ next: "/rules/r1" }));
    const field = screen.getByRole("textbox");
    expect(field).toHaveValue("ro@example.com");
    await userEvent.clear(field);
    await userEvent.type(field, "other@example.com");
    expect(field).toHaveValue("other@example.com");
  });

  it("shows an empty form when the invitation cannot be read", async () => {
    getSessionUser.mockResolvedValue(null);
    getInviteSession.mockRejectedValue(new Error("no database"));
    renderWithProviders(await open({}));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("shows the form when the session cannot be read", async () => {
    getSessionUser.mockRejectedValue(new Error("db down"));
    await open({});
    isDatabaseConfigured.mockReturnValue(false);
    await open({});
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe("/login after someone else's invitation was opened", () => {
  const TOKEN = "invite-token-1";
  const wrongAccount = Object.fromEntries(
    new URL(
      stakeholderWrongAccountLoginPath({ token: TOKEN, copy: true }),
      "https://x.test",
    ).searchParams,
  );
  const general = /open the invite link again/i;
  const HOUR = 60 * 60 * 1000;
  const openInvitation = {
    email: "ana@example.com",
    acceptedAt: null as Date | null,
    inviteExpiresAt: new Date(Date.now() + HOUR) as Date | null,
  };

  beforeEach(() => {
    redirect.mockClear();
    isDatabaseConfigured.mockReturnValue(true);
    getSessionUser.mockReset();
    getSessionUser.mockResolvedValue({ id: "u1", email: "dani@example.com" });
    findStakeholder.mockReset();
    findStakeholder.mockImplementation(async ({ where }) =>
      where.inviteTokenHash === hashSessionToken(TOKEN, "pepper")
        ? openInvitation
        : null,
    );
  });

  async function expectNobodyNamed(params: Record<string, string>) {
    const { container } = renderWithProviders(await open(params));
    expect(screen.getByText(general)).toBeInTheDocument();
    expect(container).not.toHaveTextContent("@example.com");
  }

  it("names both people while the invitation is open", async () => {
    renderWithProviders(await open(wrongAccount));
    expect(
      screen.getByText(
        /sent to ana@example\.com\. You are logged in as dani@example\.com/,
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["has expired", { inviteExpiresAt: new Date(Date.now() - HOUR) }],
    ["has no end date", { inviteExpiresAt: null }],
    ["was already used", { acceptedAt: new Date(Date.now() - HOUR) }],
    [
      "has an account with another address",
      { user: { email: "ana.new@example.com" } },
    ],
  ])("names nobody once the invitation %s", async (_name, state) => {
    findStakeholder.mockResolvedValue({ ...openInvitation, ...state });
    await expectNobodyNamed(wrongAccount);
    expect(findStakeholder).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Log out and continue" }),
    ).toBeEnabled();
  });

  it("names nobody to a visitor who is not logged in", async () => {
    getSessionUser.mockResolvedValue(null);
    await expectNobodyNamed(wrongAccount);
    expect(findStakeholder).not.toHaveBeenCalled();
  });

  it.each([
    ["a made-up invitation", "/invite/confirm?token=made-up-token"],
    ["a token that was cut off", "/invite/confirm?token=short"],
    ["no token", "/invite/confirm"],
    ["another page", `/profile?token=${TOKEN}`],
    ["another site", `https://evil.example/invite/confirm?token=${TOKEN}`],
  ])("names nobody for %s", async (_name, next) => {
    await expectNobodyNamed({ error: "stakeholder_wrong_account", next });
  });

  it("names nobody when the invitation is their own or cannot be read", async () => {
    findStakeholder.mockResolvedValueOnce({
      ...openInvitation,
      email: "dani@example.com",
    });
    const { unmount } = renderWithProviders(await open(wrongAccount));
    expect(screen.getByText(general)).toBeInTheDocument();
    unmount();
    findStakeholder.mockRejectedValueOnce(new Error("db down"));
    await expectNobodyNamed(wrongAccount);
  });

  it("drops both addresses from an older link and keeps the rest", async () => {
    await expect(
      open({
        ...wrongAccount,
        invited: "ana@example.com",
        signedIn: "dani@example.com",
      }),
    ).rejects.toThrow(
      `redirect:${stakeholderWrongAccountLoginPath({ token: TOKEN, copy: true })}`,
    );
    await expect(open({ invited: "ana@example.com" })).rejects.toThrow(
      /^redirect:\/login$/,
    );
  });
});
