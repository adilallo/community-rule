import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

const getSessionUser = vi.hoisted(() => vi.fn());
const isDatabaseConfigured = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() =>
  vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
);

vi.mock("next/navigation", () => ({
  redirect,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
}));
vi.mock("../../lib/server/session", () => ({ getSessionUser }));
vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured }));

import LoginPage from "../../app/(app)/login/page";

function open(query: Record<string, string>) {
  return LoginPage({ searchParams: Promise.resolve(query) });
}

describe("/login", () => {
  beforeEach(() => {
    redirect.mockClear();
    isDatabaseConfigured.mockReturnValue(true);
    getSessionUser.mockReset();
    getSessionUser.mockResolvedValue({ id: "u1", email: "dani@example.com" });
  });

  it.each([
    [{}, "/profile"],
    [{ next: "/invite/rule-1" }, "/invite/rule-1"],
    [{ next: "https://evil.example" }, "/"],
    [{ next: "//evil.example" }, "/"],
    [{ next: "/\\evil.example" }, "/"],
  ])("sends a logged-in visitor on (%j)", async (query, path) => {
    await expect(open(query as Record<string, string>)).rejects.toThrow(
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

  it("shows the form when the session cannot be read", async () => {
    getSessionUser.mockRejectedValue(new Error("db down"));
    await open({});
    isDatabaseConfigured.mockReturnValue(false);
    await open({});
    expect(redirect).not.toHaveBeenCalled();
  });
});
