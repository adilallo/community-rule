import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/email-change/confirm",
}));

import EmailChangeConfirmPage, {
  generateMetadata,
} from "../../app/(app)/email-change/confirm/page";

const query = (search: string) => ({
  searchParams: Promise.resolve(
    Object.fromEntries(new URLSearchParams(search)),
  ),
});

async function open(search: string) {
  renderWithProviders(await EmailChangeConfirmPage(query(search)));
}

describe("/email-change/confirm", () => {
  it("offers the button for a link that can still be used", async () => {
    await open("token=a-token-value-long-enough");
    expect(
      screen.getByRole("button", { name: "Confirm email" }),
    ).toBeInTheDocument();
  });

  it.each(["email_change_invalid", "email_change_expired"])(
    "says a dead link cannot be used and sends the person to Profile (%s)",
    async (error) => {
      await open(`error=${error}`);
      expect(
        screen.getByRole("heading", {
          name: "This link to change your email does not work",
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Go to your Profile to start again\./),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Go to profile" }),
      ).toHaveAttribute("href", "/profile");
      expect(
        screen.queryByRole("button", { name: "Confirm email" }),
      ).toBeNull();
      await waitFor(() =>
        expect(document.title).toContain(
          "This link to change your email does not work",
        ),
      );
    },
  );

  it("says when another account has the address", async () => {
    await open("error=email_change_taken");
    expect(
      screen.getByText(/claimed by another account while you were confirming/),
    ).toBeInTheDocument();
  });

  it("does not blame the link for a fault on our side", async () => {
    await open("error=email_change_server");
    expect(
      screen.getByText("Something went wrong on our end. Try again later."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("This link to change your email does not work"),
    ).toBeNull();
  });

  it.each([
    ["token=a-token-value-long-enough", "Confirm your new email"],
    ["token=cut", "This confirmation link is missing"],
    [
      "error=email_change_expired",
      "This link to change your email does not work",
    ],
  ])("gives the tab the same title as the page (%s)", async (search, title) => {
    expect((await generateMetadata(query(search))).title).toBe(title);
    await open(search);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
  });
});
