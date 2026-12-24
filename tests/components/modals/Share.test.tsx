import { describe, it, expect, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import Share from "../../../app/components/modals/Share";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleShare,
  patchRuleShare,
} from "../../../lib/create/api";
import type { RuleShareSettings } from "../../../lib/ruleShareTypes";

vi.mock("../../../lib/create/api", () => ({
  patchRuleShare: vi.fn(),
  fetchRuleShare: vi.fn(),
  addRuleStakeholder: vi.fn(),
  deleteRuleStakeholder: vi.fn(),
}));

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
    expect(heading.parentElement).toHaveClass("h-[52px]");
    const ruleName = screen.getByText("Juniper Street Food Share");
    expect(ruleName).toHaveClass("truncate");
    expect(ruleName.parentElement).toHaveClass("h-[52px]");
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /add people by email/i }),
    ).toHaveAttribute("autocomplete", "off");
    const people = screen.getByText("People with access").parentElement;
    expect(people).not.toHaveClass("overflow-hidden");
    expect(people?.parentElement?.parentElement).toHaveClass("scrollbar-design");
    expect(screen.getByText("N")).toBeInTheDocument();
    expect(screen.getByText("R")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeEnabled();
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Copy link/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Five more people can read it")).toBeInTheDocument();
    expect(screen.getByText("Only the people you invite can read it.")).toBeInTheDocument();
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
    expect(screen.getByRole("button", { name: /Copied/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("asks for community agreement before turning a link on", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: /Only people you invite/i }));
    await user.click(
      await screen.findByRole("option", { name: "Anyone with the link" }),
    );
    expect(
      screen.getByText(
        "Anyone with the link can read it without logging in and pass it on. Check with your community first.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn on link" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /Copy link/i }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("checkbox", {
        name: "Our community agreed to share this Rule",
      }),
    );
    expect(screen.getByRole("button", { name: "Turn on link" })).toBeEnabled();
  });

  it("turns the preview link on after community agreement", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: /Only people you invite/i }));
    await user.click(
      await screen.findByRole("option", { name: "Anyone with the link" }),
    );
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

  it("keeps the link on and says so when turning the Rule private does not save", async () => {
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
    await user.click(
      screen.getByRole("button", { name: /Anyone with the link/i }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Only people you invite" }),
    );
    expect(await screen.findByText("That change did not save")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Turn off link" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Only the people you invite can read it."),
    ).not.toBeInTheDocument();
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
    expect(await screen.findByText("That change did not save")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("communityrule.info/r/k7f2-9qxm"),
    ).toBeInTheDocument();
  });

  it("shows both access options and picks one with arrow keys", async () => {
    const user = userEvent.setup();
    openShare();
    const trigger = screen.getByRole("button", {
      name: /Only people you invite/i,
    });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const inviteOnly = await screen.findByRole("option", {
      name: "Only people you invite",
    });
    const anyone = screen.getByRole("option", { name: "Anyone with the link" });
    expect(inviteOnly).toBeVisible();
    expect(anyone).toBeVisible();
    expect(screen.getByRole("dialog").contains(inviteOnly)).toBe(true);
    expect(
      trigger.getAttribute("aria-labelledby")?.split(" ").length,
    ).toBeGreaterThan(1);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(
      screen.getByText(
        "Anyone with the link can read it without logging in and pass it on. Check with your community first.",
      ),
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

  it("asks before removing a reader and drops the row", async () => {
    const user = userEvent.setup();
    openShare();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const removeHeading = screen.getByRole("heading", {
      name: "Remove rosa@example.org?",
    });
    expect(removeHeading).toHaveClass("break-all");
    expect(removeHeading).not.toHaveClass("truncate");
    expect(removeHeading.parentElement).not.toHaveClass("h-[52px]");
    expect(
      screen.getByText(
        "They can no longer read this Rule. You can invite them again later.",
      ),
    ).not.toHaveClass("truncate");
    expect(
      screen.queryByRole("button", { name: "Send invitations" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument();
    expect(screen.getByText("a@example.org")).toBeInTheDocument();
  });

  it("does not offer Remove on the pen holder row", () => {
    openShare();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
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
      await screen.findByText("Sharing details did not load"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Check your connection and try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Only people you invite/i }),
    ).toBeDisabled();
    vi.mocked(fetchRuleShare).mockResolvedValueOnce({
      ok: true,
      share: previewSettings,
    });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Juniper Street Food Share")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeEnabled();
  });

  it("uses a 640px sheet edge, not 768", () => {
    openShare();
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("sm:w-[546px]");
    expect(dialog.className).not.toContain("md:w-[546px]");
  });

  it("lists people and uses the singular leftover line", () => {
    openShare({
      readers: previewSettings.readers.slice(0, 2),
    });
    expect(
      screen.getByRole("list", { name: "People with access" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(screen.getByText("One more person can read it")).toBeInTheDocument();
    expect(
      screen.queryByText("One more people can read it"),
    ).not.toBeInTheDocument();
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
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading sharing details",
    );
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
      screen.getByRole("button", { name: /Only people you invite/i }),
    ).toBeInTheDocument();
  });

  it("names the access list from the visible heading and keeps Escape on the menu", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Share isOpen onClose={onClose} previewSettings={previewSettings} />,
    );
    const trigger = screen.getByRole("button", {
      name: /Only people you invite/i,
    });
    expect(trigger).not.toHaveAttribute("aria-activedescendant");
    await user.click(trigger);
    const listbox = await screen.findByRole("listbox", {
      name: "Who can read this Rule",
    });
    expect(listbox).toBeVisible();
    expect(listbox).toHaveAttribute("aria-activedescendant");
    expect(trigger).not.toHaveAttribute("aria-activedescendant");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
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
    expect(linkField).toHaveClass(
      "border-[var(--color-border-default-control)]",
    );
    expect(linkField).toHaveClass("focus-visible:shadow-[var(--shadow-focus-default)]");
    expect(linkField).toHaveClass("text-[16px]");
    expect(linkField).toHaveClass("leading-[20px]");
    expect(linkField).toHaveClass("font-medium");
  });

  it("sits the copied toast on the dialog margins at phone height 60", async () => {
    render(
      <Share isOpen onClose={vi.fn()} previewSettings={sharedSettings} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Copy link/i }));
    const toast = await screen.findByRole("alert");
    expect(toast).toHaveTextContent("Link copied");
    expect(toast).toHaveClass("w-full");
    expect(toast).toHaveClass("max-sm:h-[60px]");
    expect(toast.className).not.toMatch(/w-\[\d+px\]/);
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
      await screen.findByText("Sharing details did not load"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitations" })).toBeDisabled();
  });
});
