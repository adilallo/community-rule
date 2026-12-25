import { StrictMode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { AccountDeletedMessage } from "../../app/(marketing)/_components/AccountDeletedMessage";
import { leaveAccountDeletedMessage } from "../../lib/accountDeletedMessage";
import messages from "../../messages/en/index";
import { renderWithProviders, screen } from "../utils/test-utils";

const copy = messages.pages.profile;

afterEach(() => sessionStorage.clear());

function openHome() {
  return renderWithProviders(
    <StrictMode>
      <AccountDeletedMessage />
    </StrictMode>,
  );
}

describe("Home after an account is deleted", () => {
  it("says nothing on an ordinary visit", () => {
    openHome();
    expect(
      screen.queryByText(copy.accountDeletedTitle),
    ).not.toBeInTheDocument();
  });

  it("says it once, and not again when Home is reloaded", async () => {
    leaveAccountDeletedMessage();
    const first = openHome();
    expect(await screen.findByText(copy.accountDeletedTitle)).toBeVisible();
    expect(screen.getByText(copy.accountDeletedDescription)).toBeVisible();
    first.unmount();
    openHome();
    expect(
      screen.queryByText(copy.accountDeletedTitle),
    ).not.toBeInTheDocument();
  });

  it("goes away when it is closed", async () => {
    leaveAccountDeletedMessage();
    openHome();
    await screen.findByText(copy.accountDeletedTitle);
    await userEvent.setup().click(screen.getByRole("button"));
    expect(
      screen.queryByText(copy.accountDeletedTitle),
    ).not.toBeInTheDocument();
  });
});
