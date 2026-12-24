import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";

const params = { current: new URLSearchParams() };

vi.mock("next/navigation", () => ({
  useSearchParams: () => params.current,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/email-change/confirm",
}));

import EmailChangeConfirmPage from "../../app/(app)/email-change/confirm/page";

function open(query: string) {
  params.current = new URLSearchParams(query);
  renderWithProviders(<EmailChangeConfirmPage />);
}

describe("/email-change/confirm", () => {
  beforeEach(() => {
    params.current = new URLSearchParams();
  });

  it("offers the button for a link that can still be used", () => {
    open("token=a-token-value-long-enough");
    expect(
      screen.getByRole("button", { name: "Confirm email" }),
    ).toBeInTheDocument();
  });

  it.each(["email_change_invalid", "email_change_expired"])(
    "says a dead link cannot be used and sends the person to Profile (%s)",
    async (error) => {
      open(`error=${error}`);
      expect(
        screen.getByRole("heading", {
          name: "This email-change link cannot be used",
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Start a new email change from your Profile\./),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Go to profile" }),
      ).toHaveAttribute("href", "/profile");
      expect(screen.queryByRole("button", { name: "Confirm email" })).toBeNull();
      await waitFor(() =>
        expect(document.title).toContain(
          "This email-change link cannot be used",
        ),
      );
    },
  );

  it("says when another account has the address", () => {
    open("error=email_change_taken");
    expect(
      screen.getByText(/claimed by another account while you were confirming/),
    ).toBeInTheDocument();
  });

  it("does not blame the link for a fault on our side", () => {
    open("error=email_change_server");
    expect(
      screen.getByText("Something went wrong on our end. Try again later."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("This email-change link cannot be used"),
    ).toBeNull();
  });
});
