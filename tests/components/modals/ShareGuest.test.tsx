import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { act, fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { ShareGuest } from "../../../app/components/modals/Share";
import {
  fetchGuestRuleShare,
  patchGuestRuleShare,
} from "../../../lib/create/api";
import type { GuestRuleShareSettings } from "../../../lib/ruleShareTypes";

vi.mock("../../../lib/create/api", () => ({
  fetchGuestRuleShare: vi.fn(),
  patchGuestRuleShare: vi.fn(),
}));

const linkOff: GuestRuleShareSettings = {
  visibility: "private",
  shareSlug: null,
  shareUrl: "https://communityrule.info/rules/rule-1",
  shareUrlDisplay: null,
  title: "Juniper Street Food Share",
  copyEnabled: true,
  stopsAt: "2027-01-22T12:00:00.000Z",
};

const linkOn: GuestRuleShareSettings = {
  ...linkOff,
  visibility: "shared_by_link",
  shareSlug: "k7f2-9qxm",
  shareUrl: "https://communityrule.info/r/k7f2-9qxm",
  shareUrlDisplay: "communityrule.info/r/k7f2-9qxm",
};

const writeText = vi.fn();
const onClose = vi.fn();
const onRequestLogin = vi.fn();
const onLogInToInvite = vi.fn();
const onLogInToKeep = vi.fn();

async function openShare(share: GuestRuleShareSettings = linkOff) {
  vi.mocked(fetchGuestRuleShare).mockResolvedValue({ ok: true, share });
  render(
    <ShareGuest
      ruleId="rule-1"
      onClose={onClose}
      onRequestLogin={onRequestLogin}
      onLogInToInvite={onLogInToInvite}
      onLogInToKeep={onLogInToKeep}
    />,
  );
  await screen.findByText("Juniper Street Food Share");
}

const turnOnButton = () => screen.getByRole("button", { name: "Turn on link" });

const failWith = (status: number) =>
  vi
    .mocked(patchGuestRuleShare)
    .mockResolvedValue({ ok: false, status, error: "no" });

beforeEach(() => {
  vi.resetAllMocks();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Share, logged out", () => {
  it("says who can read the Rule and when the link will stop", async () => {
    await openShare();
    expect(screen.getByText("Only you, in this browser")).toBeInTheDocument();
    expect(
      screen.getByText(
        /We delete your Rule and its link thirty days after you finish, on 22 January 2027, unless you log in and add it to your account\./,
      ),
    ).toBeInTheDocument();
  });

  it("leaves the last day out when there is none", async () => {
    await openShare({ ...linkOff, stopsAt: null });
    expect(screen.queryByText(/thirty days/)).not.toBeInTheDocument();
  });

  it("asks for the checkbox first and sends nothing until it is checked", async () => {
    const user = userEvent.setup();
    await openShare();

    await user.click(turnOnButton());
    expect(turnOnButton()).toHaveAccessibleDescription(
      "Check the box above first.",
    );
    expect(patchGuestRuleShare).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox"));
    expect(
      screen.queryByText("Check the box above first."),
    ).not.toBeInTheDocument();
  });

  it("turns the link on and keeps focus in the dialog", async () => {
    const user = userEvent.setup();
    await openShare();
    vi.mocked(patchGuestRuleShare).mockResolvedValue({
      ok: true,
      share: linkOn,
    });

    await user.click(screen.getByRole("checkbox"));
    await user.click(turnOnButton());

    expect(
      await screen.findByDisplayValue("communityrule.info/r/k7f2-9qxm"),
    ).toBeInTheDocument();
    expect(patchGuestRuleShare).toHaveBeenCalledWith(
      "rule-1",
      "shared_by_link",
      true,
    );
    expect(screen.getByText("Anyone with the link")).toHaveFocus();
  });

  it.each([
    [429, /Too many links were turned on from your network today\./],
    [500, /The link did not turn on\./],
    [0, /The link did not turn on\./],
  ])("says so when turning on fails with %s", async (status, words) => {
    const user = userEvent.setup();
    await openShare();
    failWith(status);

    await user.click(screen.getByRole("checkbox"));
    await user.click(turnOnButton());

    await waitFor(() =>
      expect(turnOnButton()).toHaveAccessibleDescription(words),
    );
    expect(turnOnButton()).toHaveFocus();
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("copies the link and says Copied for three seconds", async () => {
    await openShare(linkOn);
    vi.useFakeTimers();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    });
    expect(writeText).toHaveBeenCalledWith(linkOn.shareUrl);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");

    act(() => {
      vi.advanceTimersByTime(2900);
    });
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(
      screen.getByRole("button", { name: "Copy link" }),
    ).toBeInTheDocument();
  });

  it("says so when the link does not copy", async () => {
    const user = userEvent.setup();
    await openShare(linkOn);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });

    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Copy link" }),
      ).toHaveAccessibleDescription(/The link did not copy\./),
    );
  });

  it("turns the link off again", async () => {
    const user = userEvent.setup();
    await openShare(linkOn);
    vi.mocked(patchGuestRuleShare).mockResolvedValue({
      ok: true,
      share: linkOff,
    });

    await user.click(screen.getByRole("button", { name: "Turn off link" }));

    expect(await screen.findByText("Only you, in this browser")).toHaveFocus();
    expect(patchGuestRuleShare).toHaveBeenCalledWith("rule-1", "private");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("says so when the link does not turn off", async () => {
    const user = userEvent.setup();
    await openShare(linkOn);
    failWith(500);

    await user.click(screen.getByRole("button", { name: "Turn off link" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Turn off link" }),
      ).toHaveAccessibleDescription(/The link did not turn off\./),
    );
    expect(screen.getByText("Anyone with the link")).toBeInTheDocument();
  });

  it("shows only the newest failure", async () => {
    const user = userEvent.setup();
    await openShare(linkOn);
    failWith(500);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    writeText.mockRejectedValue(new Error("blocked"));
    const failures = () =>
      screen
        .queryAllByText(/did not (copy|turn off)/)
        .map((p) => p.textContent);

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() =>
      expect(failures()).toEqual([
        "The link did not copy. Select it and copy it yourself.",
      ]),
    );

    await user.click(screen.getByRole("button", { name: "Turn off link" }));
    await waitFor(() =>
      expect(failures()).toEqual(["The link did not turn off. Try again."]),
    );

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() =>
      expect(failures()).toEqual([
        "The link did not copy. Select it and copy it yourself.",
      ]),
    );
  });

  it("asks any other browser to log in", async () => {
    vi.mocked(fetchGuestRuleShare).mockResolvedValue({
      ok: false,
      status: 401,
      error: "no",
    });
    render(
      <ShareGuest
        ruleId="rule-1"
        onClose={onClose}
        onRequestLogin={onRequestLogin}
        onLogInToInvite={onLogInToInvite}
        onLogInToKeep={onLogInToKeep}
      />,
    );
    await waitFor(() => expect(onRequestLogin).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("offers to try again when the details do not load", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchGuestRuleShare).mockResolvedValueOnce({
      ok: false,
      status: 0,
      error: "no",
    });
    render(
      <ShareGuest
        ruleId="rule-1"
        onClose={onClose}
        onRequestLogin={onRequestLogin}
        onLogInToInvite={onLogInToInvite}
        onLogInToKeep={onLogInToKeep}
      />,
    );
    expect(
      await screen.findByText(/Sharing details did not load\./),
    ).toBeInTheDocument();
    vi.mocked(fetchGuestRuleShare).mockResolvedValue({
      ok: true,
      share: linkOff,
    });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByText("Juniper Street Food Share"),
    ).toBeInTheDocument();
  });

  it("says until when the link works, and how to keep it", async () => {
    const user = userEvent.setup();
    await openShare(linkOn);
    expect(
      screen.getByText("This link works until 22 January 2027"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /We delete your Rule then too, unless you log in and add it to your account\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Log in to invite people by email",
      }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onLogInToKeep).toHaveBeenCalledTimes(1);
    expect(onLogInToInvite).not.toHaveBeenCalled();
  });

  it("offers the invite login under a link with no last day", async () => {
    await openShare({ ...linkOn, stopsAt: null });
    expect(screen.queryByText(/This link works until/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log in to invite people by email" }),
    ).toBeInTheDocument();
  });

  it("opens the login to invite members", async () => {
    const user = userEvent.setup();
    await openShare();
    await user.click(
      screen.getByRole("button", { name: "Log in to invite people by email" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onLogInToInvite).toHaveBeenCalledTimes(1);
  });
});
