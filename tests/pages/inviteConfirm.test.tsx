import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/invite/confirm",
}));

import InviteConfirmPage, {
  generateMetadata,
} from "../../app/(app)/invite/confirm/page";
import { metadata as layoutMetadata } from "../../app/(app)/invite/layout";

const query = (params: Record<string, string>) => ({
  searchParams: Promise.resolve(params),
});

afterEach(cleanup);

describe("/invite/confirm", () => {
  it.each([
    ["a-token-value-long-enough", "Open this invitation"],
    ["cut", "This invitation link is missing"],
  ])("gives the tab the page's heading (%s)", async (token, title) => {
    expect((await generateMetadata(query({ token }))).title).toBe(title);
    renderWithProviders(await InviteConfirmPage(query({ token })));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
  });

  it.each([
    ["a-token-value-long-enough", "← Back to home"],
    ["cut", "Back to home"],
  ])("has a way back to the home page (%s)", async (token, name) => {
    renderWithProviders(await InviteConfirmPage(query({ token })));
    for (const link of screen.getAllByRole("link", { name })) {
      expect(link).toHaveAttribute("href", "/");
    }
  });

  it("passes the site name on to every invitation page's tab", () => {
    expect(layoutMetadata.title).toEqual({
      default: "Invitation",
      template: "%s — CommunityRule",
    });
  });

  it.each([
    [{}, ""],
    [{ copy: "1" }, "&copy=1"],
  ])("posts the token and keeps the way to a copy", async (extra, suffix) => {
    const { container } = renderWithProviders(
      await InviteConfirmPage(
        query({ token: "a-token-value-long-enough", ...extra }),
      ),
    );
    expect(container.querySelector("form")).toHaveAttribute(
      "action",
      `/api/invites/rule-stakeholder/verify?token=a-token-value-long-enough${suffix}`,
    );
  });
});
