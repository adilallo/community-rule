import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login/confirm",
}));

import LoginConfirmPage, {
  generateMetadata,
} from "../../app/(app)/login/confirm/page";

const query = (token: string) => ({
  searchParams: Promise.resolve({ token }),
});

describe("/login/confirm", () => {
  it.each([
    ["a-token-value-long-enough", "Open this login link"],
    ["cut", "This login link is missing"],
  ])(
    "gives the tab the page's title and the site name (%s)",
    async (token, title) => {
      expect((await generateMetadata(query(token))).title).toEqual({
        absolute: `${title} — CommunityRule`,
      });
      renderWithProviders(await LoginConfirmPage(query(token)));
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        title,
      );
    },
  );

  it("posts the token to be spent", async () => {
    const { container } = renderWithProviders(
      await LoginConfirmPage(query("a-token-value-long-enough")),
    );
    expect(
      screen.getByRole("button", { name: "Continue" }),
    ).toBeInTheDocument();
    expect(container.querySelector("form")).toHaveAttribute(
      "action",
      "/api/auth/magic-link/verify?token=a-token-value-long-enough",
    );
  });
});
