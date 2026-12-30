import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const isDeletedMock = vi.fn();
const isConfiguredMock = vi.fn();

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useSearchParams: () => new URLSearchParams("token=abcdefghijkl"),
}));
vi.mock("../../lib/server/db", () => ({ prisma: {} }));
vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isConfiguredMock(),
}));
vi.mock("../../lib/server/deletedRuleInvites", () => ({
  isInviteToDeletedRule: (_db: unknown, token: string) => isDeletedMock(token),
}));
vi.mock("../../lib/logger", () => ({ logger: { error: vi.fn() } }));

import ExpiredInvitePage, {
  generateMetadata,
} from "../../app/(app)/invite/expired/page";

async function open(token?: string | string[]) {
  const props = { searchParams: Promise.resolve({ token }) };
  render(await ExpiredInvitePage(props));
  return {
    heading: screen.getByRole("heading", { level: 1 }).textContent,
    title: (await generateMetadata(props)).title,
  };
}

const expired = {
  heading: "This link has expired",
  title: "This link has expired",
};

describe("the page for an old invitation link", () => {
  beforeEach(() => {
    isDeletedMock.mockReset();
    isDeletedMock.mockResolvedValue(false);
    isConfiguredMock.mockReturnValue(true);
  });

  it("says that the Rule was deleted, also in the title", async () => {
    isDeletedMock.mockResolvedValue(true);
    expect(await open("abcdefghijkl")).toEqual({
      heading: "This Rule was deleted",
      title: "This Rule was deleted",
    });
    expect(isDeletedMock).toHaveBeenCalledWith("abcdefghijkl");
  });

  it("offers a new link for every other token", async () => {
    expect(await open("abcdefghijkl")).toEqual(expired);
  });

  it("looks nothing up without one token", async () => {
    expect(await open()).toEqual(expired);
    expect(isDeletedMock).not.toHaveBeenCalled();
  });

  it("still offers a new link when the lookup fails", async () => {
    isDeletedMock.mockRejectedValue(new Error("the database stopped"));
    expect(await open("abcdefghijkl")).toEqual(expired);
  });
});
