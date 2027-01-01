import { describe, it, expect, vi, beforeEach } from "vitest";
import { StrictMode, useState } from "react";
import userEvent from "@testing-library/user-event";
import { cleanup, fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
  act,
} from "../../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import Share from "../../../app/components/modals/Share";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleShare,
  fetchRuleStakeholders,
  patchRuleShare,
} from "../../../lib/create/api";
import type { RuleShareSettings } from "../../../lib/ruleShareTypes";

vi.mock("../../../lib/create/api", () => ({
  patchRuleShare: vi.fn(),
  fetchRuleShare: vi.fn(),
  addRuleStakeholder: vi.fn(),
  fetchRuleStakeholders: vi.fn(),
  deleteRuleStakeholder: vi.fn(),
}));

const SAVE_FAILED =
  "That change did not save. Check your connection and try again.";
const LOAD_FAILED =
  "Sharing details did not load. Check your connection and try again.";

const previewSettings: RuleShareSettings = {
  visibility: "private",
  shareSlug: null,
  shareUrl: "https://communityrule.info/rules/rule-1",
  shareUrlDisplay: null,
  title: "Juniper Street Food Share",
  ownerEmail: "name@example.org",
  ownerInitials: "N",
  readers: [
    { id: "st-rosa", email: "rosa@example.org", initials: "R", role: "reader" },
    { id: "st-a", email: "a@example.org", initials: "A", role: "reader" },
    { id: "st-b", email: "b@example.org", initials: "B", role: "reader" },
    { id: "st-c", email: "c@example.org", initials: "C", role: "reader" },
    { id: "st-d", email: "d@example.org", initials: "D", role: "reader" },
    { id: "st-e", email: "e@example.org", initials: "E", role: "reader" },
  ],
  copyEnabled: true,
};

function openShare(overrides: Partial<RuleShareSettings> = {}) {
  return render(
    <Share
      isOpen
      onClose={vi.fn()}
      previewSettings={{ ...previewSettings, ...overrides }}
    />,
  );
}

const writeText = vi.fn().mockResolvedValue(undefined);

const sharedSettings: RuleShareSettings = {
  ...previewSettings,
  visibility: "shared_by_link",
  shareSlug: "k7f2-9qxm",
  shareUrl: "https://communityrule.info/r/k7f2-9qxm",
  shareUrlDisplay: "communityrule.info/r/k7f2-9qxm",
};

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  vi.mocked(patchRuleShare).mockReset();
  vi.mocked(addRuleStakeholder).mockReset();
  vi.mocked(fetchRuleStakeholders).mockReset();
  vi.mocked(fetchRuleShare).mockReset();
  vi.mocked(deleteRuleStakeholder).mockReset();
  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

describe("Share modal", () => {
  it("does not render dialog when closed", () => {
    render(
      <Share
        isOpen={false}
        onClose={vi.fn()}
        previewSettings={previewSettings}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders invite-only copy and people with access", () => {
    openShare();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Share this Rule",
    });
    expect(heading).toHaveClass("truncate");
    const ruleName = screen.getByText("Juniper Street Food Share");
    expect(ruleName).toHaveClass("truncate");
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /add people by email/i }),
    ).toHaveAttribute("autocomplete", "off");
    const people = screen.getByText("People with access").parentElement;
    expect(people).not.toHaveClass("overflow-hidden");
    expect(people?.parentElement?.parentElement).toHaveClass("scrollbar-design");
    expect(screen.getByText("N")).toBeInTheDocument();
    expect(screen.getByText("R")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeDisabled();
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Copy link/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show five more people" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Only people you invite")).toBeInTheDocument();
  });

  it("confirms a copy when the clipboard API is denied", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: exec,
    });
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        previewSettings={sharedSettings}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Copy link/i }));
    await waitFor(() => {
      expect(screen.getByText("Link copied")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Copied/i })).toBeInTheDocument();
    expect(exec).toHaveBeenCalledWith("copy");
  });

  it("copies the share URL when Anyone with the link is on", async () => {
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        previewSettings={sharedSettings}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Copy link/i }));
    await waitFor(() => {
      expect(screen.getByText("Link copied")).toBeInTheDocument();
    });
    expect(writeText).toHaveBeenCalledWith(
      "https://communityrule.info/r/k7f2-9qxm",
    );
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy link" }),
    ).not.toBeInTheDocument();
  });

  it("asks for community agreement before turning a link on", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: "Share by link" }));
    expect(
      screen.getByText(
        "Anyone with the link can read it without logging in and pass it on. Check with your community first.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Copy link/i }),
    ).not.toBeInTheDocument();

    const turnOn = screen.getByRole("button", { name: "Turn on link" });
    expect(turnOn).toBeDisabled();
    expect(turnOn).not.toHaveAccessibleDescription();
    const agreed = screen.getByRole("checkbox", {
      name: "Our community agreed to share this Rule",
    });
    await user.click(agreed);
    expect(turnOn).toBeEnabled();
    expect(agreed).toHaveFocus();
    await user.keyboard(" ");
    expect(turnOn).toBeDisabled();
    expect(agreed).toHaveFocus();
    await user.click(turnOn);
    expect(
      screen.queryByText("Check the box above first."),
    ).not.toBeInTheDocument();
    expect(patchRuleShare).not.toHaveBeenCalled();
  });

  it("keeps Turn on link on, with its focus, while it works", async () => {
    let finish: (_value: { ok: false; status: number; error: string }) => void =
      () => undefined;
    vi.mocked(patchRuleShare).mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Share by link" }));
    const agreed = screen.getByRole("checkbox");
    await user.click(agreed);
    const turnOn = screen.getByRole("button", { name: "Turn on link" });
    await user.click(turnOn);
    fireEvent.click(agreed);
    expect(agreed).not.toBeChecked();
    expect(turnOn).toBeEnabled();
    expect(turnOn).toHaveFocus();
    await act(async () => finish({ ok: false, status: 500, error: "nope" }));
    expect(turnOn).toBeDisabled();
  });

  it("turns the preview link on after community agreement", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: "Share by link" }));
    await user.click(
      screen.getByRole("checkbox", {
        name: "Our community agreed to share this Rule",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Turn on link" }));
    const linkField = screen.getByDisplayValue(
      "communityrule.info/r/k7f2-9qxm",
    );
    expect(linkField).toHaveAttribute("readonly");
    expect(linkField).not.toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Turn off link" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Copy link/i })).toBeInTheDocument();
  });

  it("keeps the link on and says so when turning the link off does not save", async () => {
    vi.mocked(patchRuleShare).mockResolvedValueOnce({
      ok: false,
      status: 500,
      error: "nope",
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={sharedSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    expect(await screen.findByText(SAVE_FAILED)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Turn off link" }),
    ).toHaveAccessibleDescription(SAVE_FAILED);
    await user.click(screen.getByRole("button", { name: "Keep the link on" }));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
    expect(
      screen.getByDisplayValue("communityrule.info/r/k7f2-9qxm"),
    ).toBeInTheDocument();
  });

  it("asks before turning the link off, and Keep the link on changes nothing", async () => {
    vi.mocked(patchRuleShare).mockResolvedValueOnce({
      ok: true,
      share: previewSettings,
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={sharedSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    expect(
      screen.getByRole("heading", { name: "Turn off the link?" }),
    ).toHaveFocus();
    expect(
      screen.getByText(
        "The link stops working for everyone who has it. People you invited can still read the Rule.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep the link on" }));
    expect(screen.getByRole("button", { name: "Turn off link" })).toHaveFocus();
    expect(patchRuleShare).not.toHaveBeenCalled();
    expect(
      screen.getByDisplayValue("communityrule.info/r/k7f2-9qxm"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    expect(
      await screen.findByText("Only people you invite"),
    ).toBeInTheDocument();
    expect(patchRuleShare).toHaveBeenCalledExactlyOnceWith("rule-1", "private");
    expect(screen.getByRole("button", { name: "Share by link" })).toHaveFocus();
  });

  it("has one button beside who can read the Rule, which keeps focus", async () => {
    const user = userEvent.setup();
    openShare();
    const button = screen.getByRole("button", { name: "Share by link" });
    await user.click(button);
    expect(button).toHaveAccessibleName("Cancel");
    expect(button).toHaveFocus();
    expect(screen.getByText("Only people you invite")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox"));

    await user.click(button);
    expect(button).toHaveAccessibleName("Share by link");
    expect(button).toHaveFocus();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    await user.click(button);
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Turn on link" }));
    expect(screen.getByText("Anyone with the link")).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Turn off link" }),
    ).toBeInTheDocument();
  });

  it("says when to try again when an invite is refused as too many", async () => {
    vi.mocked(addRuleStakeholder).mockResolvedValueOnce({
      ok: false,
      status: 429,
      error: "Too many requests",
      retryAfterMs: 12_000,
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: /add people by email/i }),
      "pat@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send invitations" }));
    expect(
      await screen.findByText(
        "Wait 12 seconds before inviting another person.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Too many requests"),
    ).not.toBeInTheDocument();
  });

  it("uses the singular wait message when the next invite is one second away", async () => {
    vi.mocked(addRuleStakeholder).mockResolvedValueOnce({
      ok: false,
      status: 429,
      error: "Too many requests",
      retryAfterMs: 1_000,
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: /add people by email/i }),
      "pat@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send invitations" }));
    expect(
      await screen.findByText(
        "Wait 1 second before inviting another person.",
      ),
    ).toBeInTheDocument();
  });

  it("calls onClose when Done is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Share
        isOpen
        onClose={onClose}
        previewSettings={previewSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("fills Done only while no other button in the dialog is filled", async () => {
    const user = userEvent.setup();
    const filled = "bg-[var(--color-surface-invert-primary)]";
    const done = () => screen.getByRole("button", { name: "Done" });
    openShare();
    expect(done()).toHaveClass(filled);
    await user.click(screen.getByRole("button", { name: "Share by link" }));
    expect(screen.getByRole("button", { name: "Turn on link" })).toHaveClass(filled);
    expect(
      screen.queryByRole("button", { name: "Done" }),
    ).not.toBeInTheDocument();
    cleanup();

    openShare(sharedSettings);
    expect(screen.getByRole("button", { name: /Copy link/i })).toHaveClass(filled);
    expect(done()).not.toHaveClass(filled);
  });

  it("puts You after the owner's address, and Remove before what a person can do", () => {
    openShare();
    const [owner, reader] = screen.getAllByRole("listitem");
    expect(owner).toHaveTextContent(/name@example\.org YouCan edit$/);
    expect(reader).toHaveTextContent(/rosa@example\.orgRemoveCan read$/);
  });

  it("asks before removing a reader and drops the row", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const removeHeading = screen.getByRole("heading", {
      name: "Remove rosa@example.org?",
    });
    expect(removeHeading.lastElementChild).toHaveTextContent(
      /^rosa@example\.org\?$/,
    );
    expect(removeHeading).not.toHaveClass("truncate");
    expect(
      screen.getByText(
        "They can no longer read this Rule unless you have a link turned on. You can invite them again later.",
      ),
    ).not.toHaveClass("truncate");
    expect(
      screen.queryByRole("button", { name: "Send invitations" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument();
    expect(screen.getByText("a@example.org")).toBeInTheDocument();
  });

  it("moves focus to the Remove question, then back to the row or the title", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(
      screen.getByRole("heading", { name: "Remove rosa@example.org?" }),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("does not offer Remove on the pen holder row", () => {
    openShare();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
  });

  it("lists everyone in place from Show five more people, and Remove comes back to the list", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(
      screen.getByRole("button", { name: "Show five more people" }),
    );
    expect(screen.getByText("People with access")).toHaveFocus();
    expect(
      screen.getByRole("heading", { name: "Share this Rule" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getByRole("list", { name: "People with access" })
        .querySelectorAll("li"),
    ).toHaveLength(7);
    expect(
      screen.queryByRole("button", { name: /^Show/ }),
    ).not.toBeInTheDocument();

    const removes = () => screen.getAllByRole("button", { name: "Remove" });
    expect(removes()).toHaveLength(6);
    await user.click(removes().at(-1)!);
    expect(
      screen.getByRole("heading", { name: "Remove e@example.org?" }),
    ).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(removes().at(-1)).toHaveFocus();

    await user.click(removes().at(-1)!);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(
      screen.getByRole("heading", { name: "Share this Rule" }),
    ).toHaveFocus();
    expect(screen.queryByText("e@example.org")).not.toBeInTheDocument();
    expect(removes()).toHaveLength(5);
  });

  it("closes the dialog on Escape with everyone listed", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Share isOpen onClose={onClose} previewSettings={previewSettings} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Show five more people" }),
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ends access through the share API when Remove is confirmed", async () => {
    vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce({ ok: true });
    vi.mocked(fetchRuleShare).mockResolvedValueOnce({
      ok: true,
      share: {
        ...previewSettings,
        readers: previewSettings.readers.filter((r) => r.id !== "st-rosa"),
      },
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      expect(deleteRuleStakeholder).toHaveBeenCalledWith("rule-1", "st-rosa");
    });
    expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument();
  });

  it("shows an alert and retry when GET share returns 500", async () => {
    vi.mocked(fetchRuleShare).mockResolvedValueOnce({
      ok: false,
      status: 500,
      error: "internal_error",
    });
    render(
      <Share isOpen onClose={vi.fn()} ruleId="rule-1" />,
    );
    expect(
      await screen.findByText(LOAD_FAILED),
    ).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(
      screen.getByText(LOAD_FAILED).closest("[role=alert]"),
    ).not.toBeNull();
    expect(retry).toHaveAccessibleDescription(LOAD_FAILED);
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Share by link" }),
    ).toBeDisabled();
    vi.mocked(fetchRuleShare).mockResolvedValueOnce({
      ok: true,
      share: previewSettings,
    });
    fireEvent.click(retry);
    expect(await screen.findByText("Juniper Street Food Share")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Add people by email" }),
      ).toHaveFocus(),
    );
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("shows what the email field is for above it and an example in it", () => {
    openShare();
    expect(screen.getByText("Add people by email")).not.toHaveClass("sr-only");
    expect(
      screen.getByRole("textbox", { name: "Add people by email" }),
    ).toHaveAttribute("placeholder", "name@example.org");
  });

  it("fills the screen below 640 and is 560 wide from it", () => {
    openShare();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("h-full", "md:h-auto", "md:w-[560px]");
  });

  it("lists people and offers the one more person", () => {
    openShare({
      readers: previewSettings.readers.slice(0, 2),
    });
    expect(
      screen.getByRole("list", { name: "People with access" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show one more person" }),
    ).toBeInTheDocument();
  });

  it("shows a loading state until access is known", async () => {
    let finish: (_value: {
      ok: true;
      share: RuleShareSettings;
    }) => void = () => undefined;
    vi.mocked(fetchRuleShare).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    render(<Share isOpen onClose={vi.fn()} ruleId="rule-1" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Share this Rule" }),
    ).toBeInTheDocument();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading sharing details");
    expect(status).toHaveClass("sr-only");
    expect(screen.getAllByText(/Loading/)).toEqual([status]);
    expect(screen.queryByText("Only people you invite")).not.toBeInTheDocument();
    expect(screen.queryByText("You")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Juniper Street Food Share"),
    ).not.toBeInTheDocument();
    finish({ ok: true, share: previewSettings });
    expect(
      await screen.findByText("Juniper Street Food Share"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Share by link" }),
    ).toBeInTheDocument();
  });

  it("draws a visible focus ring on the share link field", () => {
    render(
      <Share isOpen onClose={vi.fn()} previewSettings={sharedSettings} />,
    );
    const linkField = screen.getByDisplayValue(
      "communityrule.info/r/k7f2-9qxm",
    );
    expect(linkField).not.toBeDisabled();
    expect(linkField).toHaveAttribute("readonly");
    expect(linkField).toHaveClass("border-[var(--color-border-default-field)]");
    expect(linkField).toHaveClass("focus-visible:shadow-[var(--shadow-focus-default)]");
    expect(linkField).toHaveClass("text-[16px]");
    expect(linkField).toHaveClass("leading-[20px]");
    expect(linkField).not.toHaveClass("font-medium");
  });

  it("says Copied on the button for three seconds, with no toast", async () => {
    render(
      <Share isOpen onClose={vi.fn()} previewSettings={sharedSettings} />,
    );
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
      });
      expect(
        screen.getByRole("button", { name: "Copied" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Link copied")).toHaveClass("sr-only");
      act(() => vi.advanceTimersByTime(2999));
      expect(
        screen.getByRole("button", { name: "Copied" }),
      ).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(
        screen.getByRole("button", { name: "Copy link" }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Link copied")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("says so under the link when both ways to copy fail, and keeps focus", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn().mockReturnValue(false),
    });
    const user = userEvent.setup();
    render(
      <Share isOpen onClose={vi.fn()} previewSettings={sharedSettings} />,
    );
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const copy = screen.getByRole("button", { name: "Copy link" });
    await user.click(copy);
    const words = await screen.findByText(
      "The link did not copy. Select it and copy it yourself.",
    );
    expect(words.closest("[role=alert]")).not.toBeNull();
    expect(copy).toHaveAccessibleDescription(words.textContent ?? "");
    expect(copy).toHaveFocus();
    expect(screen.queryByText("Link copied")).not.toBeInTheDocument();
  });

  it("offers Copy link and no Turn off link for a Rule everyone can read", () => {
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        previewSettings={{
          ...sharedSettings,
          visibility: "public_and_featured",
          shareSlug: null,
          shareUrl: "https://communityrule.info/rules/rule-1",
          shareUrlDisplay: null,
        }}
      />,
    );
    expect(
      screen.getByDisplayValue("communityrule.info/rules/rule-1"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copy link" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Turn off link|Share by link/ }),
    ).not.toBeInTheDocument();
  });

  it("says beside Turn on link that it failed, and says it again the next time", async () => {
    vi.mocked(patchRuleShare).mockResolvedValue({
      ok: false,
      status: 429,
      error: "Too many requests",
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Share by link" }));
    await user.click(screen.getByRole("checkbox"));
    const turnOn = screen.getByRole("button", { name: "Turn on link" });
    await user.click(turnOn);
    const words =
      "The link did not turn on. Check your connection and try again.";
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(turnOn).toHaveAccessibleDescription(words);
    expect(turnOn).toHaveFocus();
    expect(screen.queryByText("Too many requests")).not.toBeInTheDocument();

    let finish: (_value: { ok: false; status: number; error: string }) => void =
      () => undefined;
    vi.mocked(patchRuleShare).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await user.click(turnOn);
    expect(screen.queryByText(words)).not.toBeInTheDocument();
    finish({ ok: false, status: 500, error: "nope" });
    expect(await screen.findByText(words)).toBeInTheDocument();
  });

  it.each([
    ["Turn on link", "Turning on"],
    ["Turn off link", "Turning off"],
    ["Remove", "Removing"],
    ["Send invitations", "Sending"],
  ])("%s says %s while it works and keeps focus", async (name, working) => {
    const never = () => new Promise<never>(() => undefined);
    vi.mocked(patchRuleShare).mockImplementation(never);
    vi.mocked(deleteRuleStakeholder).mockImplementation(never);
    vi.mocked(addRuleStakeholder).mockImplementation(never);
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={
          name === "Turn off link" ? sharedSettings : previewSettings
        }
      />,
    );
    if (name === "Turn on link") {
      await user.click(screen.getByRole("button", { name: "Share by link" }));
      await user.click(screen.getByRole("checkbox"));
    } else if (name === "Send invitations") {
      await user.type(screen.getByRole("textbox"), "pat@example.org");
    } else await user.click(screen.getByRole("button", { name }));
    const button = screen.getByRole("button", { name });
    await user.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(button).toHaveAccessibleName(working));
    expect(button).toHaveFocus();
  });

  it("says beside Remove that it failed and keeps the question open", async () => {
    vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce({
      ok: false,
      status: 500,
      error: "nope",
    });
    const user = userEvent.setup();
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId="rule-1"
        previewSettings={previewSettings}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const words =
      "That person was not removed. Check your connection and try again.";
    expect(await screen.findByText(words)).toBeInTheDocument();
    const remove = screen.getByRole("button", { name: "Remove" });
    expect(remove).toHaveAccessibleDescription(words);
    expect(remove).toHaveFocus();
  });

  it("closes without asking while an address is typed in", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Share isOpen onClose={onClose} previewSettings={previewSettings} />,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Add people by email" }),
      "pat@example.com",
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  describe("inviting people", () => {
    const field = () =>
      screen.getByRole("textbox", { name: "Add people by email" });
    const send = () => screen.getByRole("button", { name: "Send invitations" });

    function openForRule(settings: RuleShareSettings = previewSettings) {
      return render(
        <Share
          isOpen
          onClose={vi.fn()}
          ruleId="rule-1"
          previewSettings={settings}
        />,
      );
    }

    async function invite(value: string) {
      fireEvent.change(field(), { target: { value } });
      await userEvent.setup().click(send());
    }

    function withReaders(...emails: string[]): RuleShareSettings {
      return {
        ...previewSettings,
        readers: [
          ...previewSettings.readers,
          ...emails.map((email) => ({
            id: `st-${email}`,
            email,
            initials: "P",
            role: "reader" as const,
          })),
        ],
      };
    }

    it("turns on with any text and says what is wrong with it", async () => {
      openForRule();
      expect(send()).toBeDisabled();
      await invite("pat@example");
      const words = "Not an email address. Fix it or clear it.";
      expect(screen.getByText(words).closest("[role=status]")).not.toBeNull();
      expect(field()).toHaveValue("pat@example");
      expect(field()).toBeInvalid();
      expect(field()).toHaveAccessibleDescription(words);
      expect(send()).toHaveAccessibleDescription(words);
      expect(send()).toHaveFocus();
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      fireEvent.change(field(), { target: { value: "pat@example.com" } });
      expect(screen.queryByText(words)).not.toBeInTheDocument();
    });

    it("reads Invite on phones", () => {
      const width = window.innerWidth;
      window.innerWidth = 390;
      try {
        openForRule();
        expect(
          screen.getByRole("button", { name: "Invite" }),
        ).toBeInTheDocument();
      } finally {
        window.innerWidth = width;
      }
    });

    it("shows Invitation sent on the row of the person just invited", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: true,
        share: withReaders("pat@example.com"),
      });
      openForRule();
      expect(screen.getAllByText("Can read")).toHaveLength(1);
      await invite("Pat@Example.com");
      const row = (await screen.findByText("pat@example.com")).closest("li");
      expect(row).toHaveTextContent("Invitation sent");
      expect(row).not.toHaveTextContent("Can read");
      expect(field()).toHaveValue("");
      expect(field()).toHaveFocus();
      expect(
        screen
          .getAllByRole("status")
          .filter((el) => el.textContent === "Invitation sent"),
      ).toHaveLength(1);
    });

    it("sends every address in a list and keeps the ones it could not use", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: true,
        share: withReaders("pat@example.com", "sam@example.com"),
      });
      openForRule();
      await invite(
        "pat@example.com, sam@example.com; nonsense, rosa@example.org",
      );
      expect(
        await screen.findByText(
          "Sent two invitations. One is not an email address. One was already invited.",
        ),
      ).toBeInTheDocument();
      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["rule-1", "pat@example.com"],
        ["rule-1", "sam@example.com"],
      ]);
      expect(field()).toHaveValue("nonsense");
    });

    it("keeps a pasted column of addresses apart and waits for the button", () => {
      openForRule();
      fireEvent.paste(field(), {
        clipboardData: {
          getData: () => "pat@example.com\nsam@example.com\r\n",
        },
      });
      expect(field()).toHaveValue("pat@example.com, sam@example.com");
      expect(addRuleStakeholder).not.toHaveBeenCalled();
    });

    it("stops a list at the first refusal and keeps the rest to send again", async () => {
      vi.mocked(addRuleStakeholder)
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({
          ok: false,
          status: 502,
          error: "Invitations were not sent",
          mailFailed: true,
        });
      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: true,
        share: withReaders("pat@example.com"),
      });
      openForRule();
      await invite("pat@example.com, sam@example.com, lee@example.com");
      expect(
        await screen.findByText(
          "Sent one invitation. Check your connection and send the rest again.",
        ),
      ).toBeInTheDocument();
      expect(addRuleStakeholder).toHaveBeenCalledTimes(2);
      expect(field()).toHaveValue("sam@example.com, lee@example.com");
    });

    it.each([
      [502, "Invitations were not sent", true],
      [500, "internal_error", false],
      [429, "Too many invitations today", false],
      [400, "This Rule has its 300 people", false],
    ])(
      "never shows the server's words for a %i",
      async (status, error, mailFailed) => {
        vi.mocked(addRuleStakeholder).mockResolvedValue({
          ok: false,
          status,
          error,
          ...(mailFailed ? { mailFailed } : {}),
        });
        vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
        openForRule();
        await invite("pat@example.com");
        const words =
          {
            400: "You can invite up to 300 people to a Rule. Ask an organizer for more.",
            429: "You can send up to 300 invitations a day. Ask an organizer for more.",
          }[status] ??
          "The invitation did not send. Check your connection and try again.";
        // A 500 may have mailed them, so the list is read first.
        expect(
          await screen.findByText(words, {}, { timeout: 4000 }),
        ).toBeInTheDocument();
        expect(screen.queryByText(error)).not.toBeInTheDocument();
        expect(field()).toHaveValue("pat@example.com");
        expect(field()).toBeValid();
        expect(send()).toHaveFocus();
      },
    );

    it("counts 300 invited people without the owner", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: false,
        status: 500,
        error: "internal_error",
      });
      const readers = Array.from({ length: 299 }, (_, i) => ({
        id: `st-${i}`,
        email: `reader${i}@example.org`,
        initials: "R",
        role: "reader" as const,
      }));
      openForRule({ ...previewSettings, readers });
      await invite("pat@example.com");
      expect(await screen.findByText("pat@example.com")).toBeInTheDocument();
      await invite("sam@example.com");
      expect(
        await screen.findByText(
          "You can invite up to 300 people to a Rule. Ask an organizer for more.",
        ),
      ).toBeInTheDocument();
      expect(addRuleStakeholder).toHaveBeenCalledTimes(1);
    });

    it("shows the new person even when the list does not load again, and can remove them", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
      vi.mocked(fetchRuleShare).mockResolvedValueOnce({
        ok: false,
        status: 0,
        error: "Network",
      });
      openForRule({ ...previewSettings, readers: [] });
      await invite("pat@example.com");
      expect(
        (await screen.findByText("pat@example.com")).closest("li"),
      ).toHaveTextContent("Invitation sent");

      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: true,
        share: { ...withReaders("pat@example.com") },
      });
      vi.mocked(deleteRuleStakeholder).mockResolvedValue({ ok: true });
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Remove" }));
      await user.click(screen.getByRole("button", { name: "Remove" }));
      await waitFor(() => {
        expect(deleteRuleStakeholder).toHaveBeenCalledWith(
          "rule-1",
          "st-pat@example.com",
        );
      });
    });

    it("drops an answer that comes after the dialog closed", async () => {
      let finish: (_value: {
        ok: false;
        status: number;
        error: string;
        mailFailed: true;
      }) => void = () => undefined;
      vi.mocked(addRuleStakeholder).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      );
      const share = (isOpen: boolean) => (
        <Share
          isOpen={isOpen}
          onClose={vi.fn()}
          ruleId="rule-1"
          previewSettings={previewSettings}
        />
      );
      const { rerender } = render(share(true));
      await invite("pat@example.com");
      rerender(share(false));
      rerender(share(true));
      await act(async () =>
        finish({ ok: false, status: 502, error: "no", mailFailed: true }),
      );
      expect(field()).toHaveValue("");
      expect(
        screen.queryByText(/The invitation did not send/),
      ).not.toBeInTheDocument();
    });
  });

  describe("when the login has ended", () => {
    const loggedOut = { ok: false, status: 401, error: "Unauthorized" } as const;
    const onRequestLogin = vi.fn();
    const onClose = vi.fn();

    function openLoggedOut(settings: RuleShareSettings) {
      onRequestLogin.mockClear();
      onClose.mockClear();
      render(
        <Share
          isOpen
          onClose={onClose}
          onRequestLogin={onRequestLogin}
          ruleId="rule-1"
          previewSettings={settings}
        />,
      );
      return userEvent.setup();
    }

    async function expectLoginAndNoFailure() {
      await waitFor(() => expect(onRequestLogin).toHaveBeenCalledTimes(1));
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.queryByText(/try again|Unauthorized/)).toBeNull();
    }

    it("asks for it on Send invitations and keeps who is left", async () => {
      vi.mocked(addRuleStakeholder)
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce(loggedOut);
      vi.mocked(fetchRuleShare).mockResolvedValue(loggedOut);
      const user = openLoggedOut(previewSettings);
      const field = screen.getByRole("textbox", {
        name: "Add people by email",
      });
      fireEvent.change(field, {
        target: { value: "pat@example.com, sam@example.com, lee@example.com" },
      });
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await expectLoginAndNoFailure();
      expect(field).toHaveValue("sam@example.com, lee@example.com");
      expect(
        screen.getByText("pat@example.com").closest("li"),
      ).toHaveTextContent("Invitation sent");
    });

    it("asks for it on Remove and keeps the question open", async () => {
      vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      await user.click(screen.getByRole("button", { name: "Remove" }));
      const title = screen.getByRole("heading", { level: 1 });
      await user.click(screen.getByRole("button", { name: "Remove" }));
      await expectLoginAndNoFailure();
      expect(title).toHaveTextContent(/^Remove .+@.+\?$/);
      expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
    });

    it("asks for it on Turn on link and keeps the check", async () => {
      vi.mocked(patchRuleShare).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      await user.click(screen.getByRole("button", { name: "Share by link" }));
      await user.click(screen.getByRole("checkbox"));
      await user.click(screen.getByRole("button", { name: "Turn on link" }));
      await expectLoginAndNoFailure();
      expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("asks for it on Turn off link", async () => {
      vi.mocked(patchRuleShare).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(sharedSettings);
      await user.click(screen.getByRole("button", { name: "Turn off link" }));
      await user.click(screen.getByRole("button", { name: "Turn off link" }));
      await expectLoginAndNoFailure();
    });

    /** The login link opens a new tab, which starts with a new Share. */
    async function openAfterLogin(settings: RuleShareSettings) {
      cleanup();
      vi.mocked(fetchRuleShare).mockReset();
      vi.mocked(fetchRuleShare).mockResolvedValue({
        ok: true,
        share: settings,
      });
      render(<Share isOpen onClose={onClose} ruleId="rule-1" />);
      return screen.findByRole("heading", { level: 1 });
    }
    const field = () =>
      screen.getByRole("textbox", { name: "Add people by email" });
    const typeAddress = () =>
      fireEvent.change(field(), { target: { value: "sam@example.com" } });

    it("has the typed address again after it", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      typeAddress();
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await expectLoginAndNoFailure();
      await openAfterLogin(previewSettings);
      await waitFor(() => expect(field()).toHaveValue("sam@example.com"));
    });

    it("has the checked box and the typed address again after it", async () => {
      vi.mocked(patchRuleShare).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      typeAddress();
      await user.click(screen.getByRole("button", { name: "Share by link" }));
      await user.click(screen.getByRole("checkbox"));
      await user.click(screen.getByRole("button", { name: "Turn on link" }));
      await expectLoginAndNoFailure();
      await openAfterLogin(previewSettings);
      expect(await screen.findByRole("checkbox")).toBeChecked();
      expect(field()).toHaveValue("sam@example.com");
    });

    it("asks about the same person again after it", async () => {
      vi.mocked(deleteRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      await user.click(screen.getByRole("button", { name: "Remove" }));
      await user.click(screen.getByRole("button", { name: "Remove" }));
      await expectLoginAndNoFailure();
      await openAfterLogin(previewSettings);
      await waitFor(() =>
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
          "Remove rosa@example.org?",
        ),
      );
    });

    it("asks nothing after it when the link is off already", async () => {
      vi.mocked(patchRuleShare).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(sharedSettings);
      await user.click(screen.getByRole("button", { name: "Turn off link" }));
      await user.click(screen.getByRole("button", { name: "Turn off link" }));
      await expectLoginAndNoFailure();
      await openAfterLogin(previewSettings);
      expect(
        await screen.findByRole("button", { name: "Share by link" }),
      ).toBeEnabled();
    });

    it("sends nothing by coming back, and keeps nothing once it is sent", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      typeAddress();
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await expectLoginAndNoFailure();
      expect(localStorage).toHaveLength(1);
      vi.mocked(addRuleStakeholder).mockClear();

      // The first tab, after the login in the second: it waits for a press too.
      vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await waitFor(() => expect(localStorage).toHaveLength(0));
      expect(addRuleStakeholder).toHaveBeenCalledTimes(1);

      await openAfterLogin(previewSettings);
      await screen.findByText("rosa@example.org");
      expect(field()).toHaveValue("");
      expect(addRuleStakeholder).toHaveBeenCalledTimes(1);
    });

    it("shows another owner nothing", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      typeAddress();
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await expectLoginAndNoFailure();
      await openAfterLogin({ ...previewSettings, ownerEmail: "kim@example.org" });
      await screen.findByText("rosa@example.org");
      expect(field()).toHaveValue("");
      expect(localStorage).toHaveLength(0);
    });

    it("keeps nothing once Share is closed", async () => {
      vi.mocked(addRuleStakeholder).mockResolvedValueOnce(loggedOut);
      const user = openLoggedOut(previewSettings);
      typeAddress();
      await user.click(screen.getByRole("button", { name: "Send invitations" }));
      await expectLoginAndNoFailure();
      await user.click(screen.getByRole("button", { name: "Done" }));
      expect(onClose).toHaveBeenCalledTimes(1);
      await openAfterLogin(previewSettings);
      await screen.findByText("rosa@example.org");
      expect(field()).toHaveValue("");
    });
  });

  describe("an answer that comes after Share was closed", () => {
    const loggedOut = { ok: false, status: 401, error: "Unauthorized" } as const;
    const onRequestLogin = vi.fn();
    const TYPED = "kim@example.org";
    const withoutRosa = previewSettings.readers.slice(1);
    const rosaWithoutId = { ...previewSettings.readers[0], id: undefined };

    type Change = {
      press: string;
      before: RuleShareSettings;
      after: RuleShareSettings;
      /** The request that waits is the read that looks for the person's id. */
      looksUp?: true;
    };
    const CHANGES: Record<string, Change> = {
      "Turn on link": {
        press: "Turn on link",
        before: previewSettings,
        after: sharedSettings,
      },
      "Turn off link": {
        press: "Turn off link",
        before: sharedSettings,
        after: previewSettings,
      },
      Remove: {
        press: "Remove",
        before: previewSettings,
        after: { ...previewSettings, readers: withoutRosa },
      },
      "Remove without a known id": {
        press: "Remove",
        before: { ...previewSettings, readers: [rosaWithoutId, ...withoutRosa] },
        after: previewSettings,
        looksUp: true,
      },
      "Send invitations": {
        press: "Send invitations",
        before: previewSettings,
        after: previewSettings,
      },
    };

    const field = () =>
      screen.getByRole("textbox", { name: "Add people by email" });
    const button = (name: string) => screen.getByRole("button", { name });
    const serverHas = (share: RuleShareSettings) =>
      vi.mocked(fetchRuleShare).mockResolvedValue({ ok: true, share });
    const kept = () => localStorage.getItem("createFlow.keptShare");

    function Page() {
      const [isOpen, setIsOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            Open again
          </button>
          <Share
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onRequestLogin={onRequestLogin}
            ruleId="rule-1"
          />
        </>
      );
    }

    /** Opens Share, types an address and presses the button of `change`. */
    async function pressAndWait(
      { press, before, looksUp }: Change,
      page = <Page />,
    ) {
      localStorage.clear();
      onRequestLogin.mockClear();
      serverHas(before);
      let answer: (_value: never) => void = () => undefined;
      const waits = () =>
        new Promise<never>((resolve) => {
          answer = resolve;
        });
      render(page);
      await screen.findByText("rosa@example.org");
      const user = userEvent.setup();
      fireEvent.change(field(), { target: { value: "sam@example.org" } });
      if (press === "Turn on link") {
        await user.click(button("Share by link"));
        await user.click(screen.getByRole("checkbox"));
      } else if (press !== "Send invitations") await user.click(button(press));
      if (looksUp) vi.mocked(fetchRuleShare).mockImplementationOnce(waits);
      vi.mocked(patchRuleShare).mockImplementationOnce(waits);
      vi.mocked(deleteRuleStakeholder).mockImplementationOnce(waits);
      if (press === "Send invitations") {
        vi.mocked(addRuleStakeholder).mockImplementationOnce(waits);
      }
      await user.click(button(press));
      return {
        user,
        answer: (value: unknown) => act(async () => answer(value as never)),
      };
    }

    const LEAVING = "leaving the page";
    async function close(user: ReturnType<typeof userEvent.setup>, by: string) {
      if (by === LEAVING) cleanup();
      else if (by === "Escape") await user.keyboard("{Escape}");
      else await user.click(button("Close"));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }

    async function openAgain(user: ReturnType<typeof userEvent.setup>) {
      await user.click(button("Open again"));
      await screen.findByText("rosa@example.org");
      fireEvent.change(field(), { target: { value: TYPED } });
    }

    function expectLinkOn(isOn: boolean) {
      expect(
        screen.getByText(isOn ? "Anyone with the link" : "Only people you invite"),
      ).toBeInTheDocument();
    }

    const casesFor = (ways: string[]) =>
      Object.keys(CHANGES).flatMap((name) =>
        ways.map((by) => [name, by] as const),
      );
    const CLOSINGS = ["Escape", "the header"];
    const cases = casesFor(CLOSINGS);
    const all = casesFor([...CLOSINGS, LEAVING]);

    it.each(all)("%s, closed by %s, changes nothing", async (name, by) => {
      for (const late of ["401", "success"]) {
        const change = CHANGES[name];
        const { user, answer } = await pressAndWait(change);
        await close(user, by);
        const reads = vi.mocked(fetchRuleShare).mock.calls.length;
        await answer(late === "401" ? loggedOut : { ok: true, share: change.after });
        expect(fetchRuleShare).toHaveBeenCalledTimes(reads);
        expect(kept()).toBeNull();
        expect(onRequestLogin).not.toHaveBeenCalled();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        if (change.looksUp) expect(deleteRuleStakeholder).not.toHaveBeenCalled();
        cleanup();
      }
    });

    it.each(cases)(
      "%s, closed by %s and opened again, asks for no login after a 401",
      async (name, by) => {
        const change = CHANGES[name];
        const { user, answer } = await pressAndWait(change);
        await close(user, by);
        await openAgain(user);
        await answer(loggedOut);
        expect(kept()).toBeNull();
        expect(onRequestLogin).not.toHaveBeenCalled();
        expect(field()).toHaveValue(TYPED);
        expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
        expectLinkOn(change.before.visibility !== "private");
        expect(screen.queryByText(/try again/)).not.toBeInTheDocument();
        if (change.looksUp) expect(deleteRuleStakeholder).not.toHaveBeenCalled();
      },
    );

    it.each(cases)(
      "%s, closed by %s and opened again, shows what the server has after a success",
      async (name, by) => {
        const change = CHANGES[name];
        const { user, answer } = await pressAndWait(change);
        await close(user, by);
        await openAgain(user);
        // Someone else was invited meanwhile, which the old answer does not know.
        const pat = { ...rosaWithoutId, id: "st-pat", email: "pat@example.org" };
        serverHas({ ...change.after, readers: [pat] });
        await answer({ ok: true, share: change.after });
        expect(field()).toHaveValue(TYPED);
        expect(onRequestLogin).not.toHaveBeenCalled();
        if (change.looksUp) {
          expect(deleteRuleStakeholder).not.toHaveBeenCalled();
          expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
          return;
        }
        expect(await screen.findByText("pat@example.org")).toBeInTheDocument();
        expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument();
        expectLinkOn(change.after.visibility !== "private");
      },
    );

    it.each(Object.keys(CHANGES))(
      "%s still asks for a login when effects run twice, as in development",
      async (name) => {
        const { answer } = await pressAndWait(
          CHANGES[name],
          <StrictMode>
            <Page />
          </StrictMode>,
        );
        await answer(loggedOut);
        expect(onRequestLogin).toHaveBeenCalledTimes(1);
        expect(kept()).toContain("sam@example.org");
      },
    );

    it("does not show a first read that is older than the change", async () => {
      const { user, answer } = await pressAndWait(CHANGES["Turn on link"]);
      await close(user, "Escape");
      let answerRead: (_value: never) => void = () => undefined;
      vi.mocked(fetchRuleShare).mockImplementationOnce(
        () =>
          new Promise<never>((resolve) => {
            answerRead = resolve;
          }),
      );
      await user.click(button("Open again"));
      serverHas(sharedSettings);
      await answer({ ok: true, share: sharedSettings });
      await act(async () =>
        answerRead({ ok: true, share: previewSettings } as never),
      );
      expectLinkOn(true);
    });

    it("leaves alone what Share opened again has kept for a login", async () => {
      const { user, answer } = await pressAndWait(CHANGES.Remove);
      await close(user, "Escape");
      await openAgain(user);
      vi.mocked(addRuleStakeholder).mockResolvedValueOnce(loggedOut);
      await user.click(button("Send invitations"));
      await waitFor(() => expect(onRequestLogin).toHaveBeenCalledTimes(1));
      serverHas(CHANGES.Remove.after);
      await answer({ ok: true });
      await waitFor(() =>
        expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument(),
      );
      expect(kept()).toContain(TYPED);
      expect(field()).toHaveValue(TYPED);
    });

    it("Remove closed while the list is read again shows nothing of it", async () => {
      const { user, answer } = await pressAndWait(CHANGES.Remove);
      let answerRead: (_value: never) => void = () => undefined;
      vi.mocked(fetchRuleShare).mockImplementationOnce(
        () =>
          new Promise<never>((resolve) => {
            answerRead = resolve;
          }),
      );
      await answer({ ok: true });
      await close(user, "Escape");
      serverHas(previewSettings);
      await openAgain(user);
      await act(async () =>
        answerRead({ ok: true, share: sharedSettings } as never),
      );
      expectLinkOn(false);
      expect(field()).toHaveValue(TYPED);
    });

    it("lists who was invited before Share was opened again", async () => {
      serverHas(previewSettings);
      let answer: (_value: { ok: true }) => void = () => undefined;
      vi.mocked(addRuleStakeholder).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answer = resolve;
          }),
      );
      render(<Page />);
      await screen.findByText("rosa@example.org");
      const user = userEvent.setup();
      fireEvent.change(field(), { target: { value: "pat@example.org" } });
      await user.click(button("Send invitations"));
      await close(user, "Escape");
      await openAgain(user);
      const pat = { ...rosaWithoutId, id: "st-pat", email: "pat@example.org" };
      serverHas({ ...previewSettings, readers: [pat] });
      await act(async () => answer({ ok: true }));
      expect(await screen.findByText("pat@example.org")).toBeInTheDocument();
      expect(field()).toHaveValue(TYPED);
      expect(screen.queryByText("Invitation sent")).not.toBeInTheDocument();
    });
  });

  it("treats a share payload without shareUrl as a load failure", async () => {
    vi.mocked(fetchRuleShare).mockResolvedValueOnce({
      ok: false,
      status: 200,
      error: "Request failed",
    });
    render(
      <Share isOpen onClose={vi.fn()} ruleId="rule-1" />,
    );
    expect(
      await screen.findByText(LOAD_FAILED),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeDisabled();
  });
});
