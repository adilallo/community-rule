import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import Home from "../../app/(marketing)/page";
import { SaveLinkSentMessage } from "../../app/(marketing)/_components/SaveLinkSentMessage";
import { saveLinkSentMessage } from "../../lib/create/exitMessages";
import messages from "../../messages/en/index";
import { act, renderWithProviders, screen } from "../utils/test-utils";

// Home reads its templates and the team's Rule. A database engine still
// starting when this file ends takes the whole test run down with it.
vi.mock("../../lib/server/ruleTemplates", () => ({
  listRuleTemplatesFromDb: async () => [],
}));
vi.mock("../../lib/server/teamRule", () => ({
  loadStoredTeamRuleSections: async () => null,
}));
vi.mock("../../lib/server/ruleInThisBrowser", () => ({
  loadRuleInThisBrowser: async () => null,
}));

// Home's lazy sections. The stand-in in vitest.setup.ts finishes loading them
// after this file is torn down, which fails the run.
vi.mock("next/dynamic", () => ({ default: () => () => null }));

const copy = messages.create.community.communitySave.message;
/** `$&` is a pattern to String.replace, and fine in an address. */
const EMAIL = "ana$&b@example.org";
const sentence = copy.sent.replace("{email}", () => EMAIL);

afterEach(() => sessionStorage.clear());

function openHome() {
  return renderWithProviders(
    <StrictMode>
      <SaveLinkSentMessage title={copy.checkTitle} description={copy.sent} />
    </StrictMode>,
  );
}

describe("Home after a guest's link is sent", () => {
  it("says nothing on an ordinary visit", () => {
    openHome();
    expect(screen.queryByText(copy.checkTitle)).not.toBeInTheDocument();
  });

  it("names the address once, and not again when Home is reloaded", async () => {
    saveLinkSentMessage.leave(EMAIL);
    const first = openHome();
    expect(await screen.findByText(copy.checkTitle)).toBeVisible();
    expect(screen.getByText(sentence)).toBeVisible();
    first.unmount();
    openHome();
    expect(screen.queryByText(copy.checkTitle)).not.toBeInTheDocument();
  });

  it("goes away when it is closed", async () => {
    saveLinkSentMessage.leave(EMAIL);
    openHome();
    await screen.findByText(copy.checkTitle);
    await userEvent.setup().click(screen.getByRole("button"));
    expect(screen.queryByText(copy.checkTitle)).not.toBeInTheDocument();
  });

  it("is on Home with its own words", async () => {
    saveLinkSentMessage.leave(EMAIL);
    // Home holds an async server part, which React only finishes in an awaited act.
    await act(async () => {
      renderWithProviders(await Home());
    });
    expect(await screen.findByText(copy.checkTitle)).toBeVisible();
    expect(screen.getByText(sentence)).toBeVisible();
  });
});
