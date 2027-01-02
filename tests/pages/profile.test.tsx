import { Profiler } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { within } from "@testing-library/react";
import {
  cleanup,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import {
  ProfilePageView,
  type ProfilePageViewProps,
} from "../../app/(app)/profile/_components/ProfilePage.view";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import { writeLastProfileVisit } from "../../app/(app)/profile/utils/profileGreeting";
import {
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import messages from "../../messages/en/index";

const copy = messages.pages.profile;

afterEach(() => {
  cleanup();
});

function viewProps(
  overrides: Partial<ProfilePageViewProps> = {},
): ProfilePageViewProps {
  return {
    greeting: "return",
    hadRule: false,
    hasKit: true,
    rules: [],
    rulesLoaded: true,
    rulesError: false,
    draft: { hasDraft: false },
    draftRowId: "draft",
    draftError: false,
    showDraftCard: false,
    ruleDeleteOpen: false,
    ruleDeleteTitle: "",
    ruleDeleteHasInvitedPeople: false,
    ruleDeleteBusy: false,
    draftDeleteOpen: false,
    draftDeleteBusy: false,
    draftDeleteError: null,
    ruleDeleteError: null,
    accountDeleteOpen: false,
    accountDeleteBusy: false,
    accountDeleteError: null,
    listStatus: "ready",
    onRetryLists: vi.fn(),
    actionError: null,
    profileSuccessMessage: null,
    emailChangeOpen: false,
    emailChangeValue: "",
    onEmailChangeValueChange: vi.fn(),
    emailChangeBusy: false,
    emailChangeRequestSent: false,
    emailChangeResendWaiting: false,
    emailChangeModalError: null,
    onOpenEmailChange: vi.fn(),
    onCloseEmailChange: vi.fn(),
    onSubmitEmailChange: vi.fn(),
    onSignOut: vi.fn(),
    onDeleteRule: vi.fn(),
    onCloseDeleteRule: vi.fn(),
    onConfirmDeleteRule: vi.fn(),
    onDuplicateRule: vi.fn(),
    onInviteMembers: vi.fn(),
    onContinueDraft: vi.fn(),
    onDeleteDraft: vi.fn(),
    onCloseDeleteDraft: vi.fn(),
    onConfirmDeleteDraft: vi.fn(),
    onOpenDeleteAccount: vi.fn(),
    onCloseDeleteAccount: vi.fn(),
    onConfirmDeleteAccount: vi.fn(),
    onExportRulePdf: vi.fn(),
    onExportRuleMarkdown: vi.fn(),
    onDismissProfileSuccess: vi.fn(),
    onDismissActionError: vi.fn(),
    onDismissRulesError: vi.fn(),
    onDismissDraftError: vi.fn(),
    onStartNewCustomRule: vi.fn(),
    ...overrides,
  };
}

describe("ProfilePageView", () => {
  test("puts delete account in the options list as a danger row, its icon as red as its words", () => {
    render(<ProfilePageView {...viewProps()} />);

    const options = screen.getByRole("navigation", {
      name: copy.yourOptionsHeading,
    });
    expect(
      screen.queryByText(messages.modals.deleteAccount.description),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: copy.deleteAccount }),
    ).not.toBeInTheDocument();

    const deleteAccount = within(options).getByRole("button", {
      name: copy.deleteAccount,
    });
    const deleteTitle = within(deleteAccount).getByText(copy.deleteAccount);
    expect(deleteTitle.className).toContain(
      "!text-[var(--color-content-default-negative-primary)]",
    );
    expect(deleteAccount.firstElementChild).toHaveClass(
      "text-[var(--color-content-default-negative-primary)]",
    );
    expect(deleteAccount.firstElementChild).not.toHaveClass(
      "text-[var(--color-content-default-primary)]",
    );
    expect(deleteAccount.lastElementChild?.className).not.toContain(
      "negative-primary",
    );
  });

  test("offers templates in the list only without the No Rules card", () => {
    const { rerender } = render(<ProfilePageView {...viewProps()} />);
    const options = screen.getByRole("navigation", {
      name: copy.yourOptionsHeading,
    });
    expect(within(options).getAllByRole("listitem")).toHaveLength(3);
    expect(
      within(options).queryByText(copy.optionCreateTemplate),
    ).not.toBeInTheDocument();

    rerender(
      <ProfilePageView
        {...viewProps({
          rules: [
            {
              id: "rule-1",
              title: "Garden coop",
              summary: null,
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              role: "owner",
              logoUrl: null,
              surfaceColor: null,
            },
          ],
        })}
      />,
    );
    const rows = within(options).getAllByRole("listitem");
    expect(rows).toHaveLength(4);
    expect(
      within(rows[0]!).getByRole("link", { name: copy.optionCreateTemplate }),
    ).toHaveAttribute("href", "/templates");
  });

  test("shows the No Rules card when the person has no owned Rule", async () => {
    const user = userEvent.setup();
    const onStartNewCustomRule = vi.fn();
    render(
      <ProfilePageView {...viewProps({ onStartNewCustomRule })} />,
    );

    expect(
      screen.getByRole("heading", {
        name: copy.welcomeTitleNoRules,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(copy.welcomeBodyFirstRule)).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: copy.emptyCardTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.emptyCardBody)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: copy.emptyCardBrowse }),
    ).toHaveAttribute("href", "/templates");

    expect(
      screen.getByRole("link", { name: copy.emptyCardKit }),
    ).toHaveAttribute("href", "/kit");

    const emptyCard = screen
      .getByRole("heading", { name: copy.emptyCardTitle })
      .closest("article, section");
    await user.click(
      within(emptyCard as HTMLElement).getByRole("button", {
        name: copy.emptyCardCreate,
      }),
    );
    expect(onStartNewCustomRule).toHaveBeenCalledTimes(1);
  });

  test("welcomes back a person who deleted their last Rule", () => {
    render(
      <ProfilePageView
        {...viewProps({ greeting: "finished", hadRule: true })}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitleReturn }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: copy.emptyCardTitleReturn }),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.emptyCardBodyReturn)).toBeInTheDocument();
    for (const words of [
      copy.welcomeBodyReturn,
      copy.welcomeBodyFirstRule,
      copy.emptyCardTitle,
      copy.emptyCardBody,
    ]) {
      expect(screen.queryByText(words)).not.toBeInTheDocument();
    }
  });

  test("asks to invite people only while no Rule has any", () => {
    const rule = {
      id: "rule-1",
      title: "Garden coop",
      summary: null,
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
      role: "owner" as const,
      logoUrl: null,
      surfaceColor: null,
    };
    const finished = (rules: ProfilePageViewProps["rules"]) => (
      <ProfilePageView {...viewProps({ greeting: "finished", rules })} />
    );
    const { rerender } = render(
      finished([{ ...rule, hasInvitedPeople: false }]),
    );
    expect(screen.getByText(copy.welcomeBodyFirstRule)).toBeInTheDocument();

    rerender(
      finished([
        { ...rule, hasInvitedPeople: false },
        { ...rule, id: "rule-2", hasInvitedPeople: true },
      ]),
    );
    expect(
      screen.queryByText(copy.welcomeBodyFirstRule),
    ).not.toBeInTheDocument();
    expect(screen.getByText(copy.welcomeBodyReturn)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitle }),
    ).toBeInTheDocument();
  });

  test("shows shapes nobody can reach until the session is known, then the options", () => {
    const { rerender } = render(
      <ProfilePageView {...viewProps({ waitingFor: "session" })} />,
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(copy.loadingStatus);
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    for (const shapes of screen.getAllByTestId("profile-shapes")) {
      expect(shapes).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(<ProfilePageView {...viewProps({ waitingFor: "lists" })} />);
    expect(
      screen.getByRole("button", { name: copy.optionLogout }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: copy.emptyCardTitle }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByTestId("profile-shapes")).toHaveLength(2);

    rerender(<ProfilePageView {...viewProps()} />);
    expect(screen.queryByTestId("profile-shapes")).not.toBeInTheDocument();
    expect(screen.queryByText(copy.loadingStatus)).not.toBeInTheDocument();
  });

  test.each([
    { hasKit: true, hadRule: false, lines: 4, actions: 3 },
    { hasKit: true, hadRule: true, lines: 4, actions: 3 },
    { hasKit: false, hadRule: false, lines: 3, actions: 2 },
    { hasKit: false, hadRule: true, lines: 3, actions: 2 },
  ])(
    "the shapes of the No Rules card have its lines and links: %o",
    ({ lines, actions, ...account }) => {
      render(
        <ProfilePageView
          {...viewProps({
            ...account,
            waitingFor: "lists",
            expectedCards: { own: 0, hasDraft: false, belongTo: 0 },
          })}
        />,
      );
      const card = screen.getAllByTestId("profile-shapes")[1];
      expect(card.querySelector(".measure-medium")?.children).toHaveLength(
        lines,
      );
      expect(card.querySelector(".flex-wrap")?.children).toHaveLength(actions);
    },
  );

  test("the shapes of the title have one row for a person who deleted their last Rule", () => {
    const waiting = {
      waitingFor: "lists",
      expectedCards: { own: 0, hasDraft: false, belongTo: 0 },
    } as const;
    const { rerender } = render(<ProfilePageView {...viewProps(waiting)} />);
    const title = () => screen.getAllByTestId("profile-shapes")[0];
    expect(title().children).toHaveLength(2);
    rerender(<ProfilePageView {...viewProps({ ...waiting, hadRule: true })} />);
    expect(title().children).toHaveLength(1);
  });

  test("the No Rules card does not name the kit while that page is off", () => {
    const { rerender } = render(
      <ProfilePageView {...viewProps({ hasKit: false })} />,
    );
    expect(
      screen.getByText(
        "Start from a template. Or write your first Rule over five short meetings.",
      ),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/\bkit\b/i);

    rerender(
      <ProfilePageView {...viewProps({ hasKit: false, hadRule: true })} />,
    );
    expect(
      screen.getByText(
        "Start from a template. Or write one over five short meetings.",
      ),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/\bkit\b/i);
  });

  test("keeps the No Rules card hidden when a failed load warning is dismissed", () => {
    const { rerender } = render(
      <ProfilePageView
        {...viewProps({ rulesLoaded: false, rulesError: true })}
      />,
    );

    expect(screen.getByText(copy.rulesLoadBannerTitle)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: copy.emptyCardTitle }),
    ).not.toBeInTheDocument();

    rerender(
      <ProfilePageView
        {...viewProps({ rulesLoaded: false, rulesError: false })}
      />,
    );

    expect(
      screen.queryByText(copy.rulesLoadBannerTitle),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: copy.emptyCardTitle }),
    ).not.toBeInTheDocument();
  });

  test("asks for confirmation before deleting the account", async () => {
    const user = userEvent.setup();
    const onOpenDeleteAccount = vi.fn();
    const onConfirmDeleteAccount = vi.fn();
    const { rerender } = render(
      <ProfilePageView {...viewProps({ onOpenDeleteAccount })} />,
    );

    await user.click(
      screen.getByRole("button", { name: copy.deleteAccount }),
    );
    expect(onOpenDeleteAccount).toHaveBeenCalledTimes(1);

    rerender(
      <ProfilePageView
        {...viewProps({
          onOpenDeleteAccount,
          onConfirmDeleteAccount,
          accountDeleteOpen: true,
        })}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: messages.modals.deleteAccount.title,
    });
    expect(
      within(dialog).getByText(
        messages.modals.deleteAccount.descriptionNoRules,
      ),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", {
      name: messages.modals.deleteAccount.confirm,
    });
    expect(confirm).toBeDisabled();
    expect(confirm.className).toContain(
      "outline-[var(--color-border-default-negative-primary)]",
    );
    expect(confirm.className).not.toContain(
      "bg-[var(--color-surface-invert-primary)]",
    );

    await user.click(
      within(dialog).getByRole("checkbox", {
        name: messages.modals.deleteAccount.confirmLabel,
      }),
    );
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirmDeleteAccount).toHaveBeenCalledTimes(1);
  });

  test("shows a failed delete error inside the dialog and still lets Cancel run", async () => {
    const user = userEvent.setup();
    const onCloseDeleteAccount = vi.fn();
    render(
      <ProfilePageView
        {...viewProps({
          accountDeleteOpen: true,
          accountDeleteBusy: true,
          accountDeleteError: copy.deleteAccountFailed,
          onCloseDeleteAccount,
        })}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: messages.modals.deleteAccount.title,
    });
    expect(within(dialog).getByText(copy.deleteAccountFailed)).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", {
        name: messages.modals.deleteAccount.cancel,
      }),
    );
    expect(onCloseDeleteAccount).toHaveBeenCalledTimes(1);
  });

  test("finished owner cards offer Invite your members beside Make a copy and Delete", async () => {
    const user = userEvent.setup();
    const onInviteMembers = vi.fn();
    render(
      <ProfilePageView
        {...viewProps({
          greeting: "finished",
          onInviteMembers,
          rules: [
            {
              id: "rule-1",
              title: "Garden coop",
              summary: "How we share the plots.",
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              role: "owner",
              logoUrl: null,
              surfaceColor: null,
            },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: copy.welcomeTitle,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(copy.welcomeBodyFirstRule),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.finishedBadge)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: copy.yourRulesHeading }),
    ).toBeInTheDocument();

    const invite = screen.getByRole("button", {
      name: "Invite your members to Garden coop",
    });
    expect(invite.closest(".overflow-x-auto")).toBeNull();
    await user.click(invite);
    expect(onInviteMembers).toHaveBeenCalledWith("rule-1");
    expect(
      screen.getByRole("button", { name: "Make a copy of Garden coop" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Garden coop" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Garden coop" }),
    ).toHaveAttribute("href", "/create/completed?ruleId=rule-1");
  });

  test("lists invited Rules under Rules you belong to, not Your Rules", () => {
    render(
      <ProfilePageView
        {...viewProps({
          rules: [
            {
              id: "rule-owned",
              title: "Garden coop",
              summary: "How we share the plots.",
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              role: "owner",
              logoUrl: null,
              surfaceColor: null,
            },
            {
              id: "rule-invited",
              title: "Hawthorn Row Seed Library",
              summary: "Neighbors save seeds each fall.",
              createdAt: "2026-10-01T00:00:00.000Z",
              updatedAt: "2026-10-01T00:00:00.000Z",
              role: "stakeholder",
              logoUrl: null,
              surfaceColor: null,
            },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole("heading", { name: copy.rulesYouBelongToHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Hawthorn Row Seed Library" }),
    ).toHaveAttribute("href", "/rules/rule-invited");
    // Without buttons of its own, but still not one big link.
    expect(
      screen.getByRole("link", { name: "Hawthorn Row Seed Library" }),
    ).toHaveTextContent(/^Hawthorn Row Seed Library$/);
    expect(
      screen.queryByRole("button", { name: copy.viewPublic }),
    ).not.toBeInTheDocument();

    const yourRules = screen.getByRole("region", {
      name: copy.yourRulesHeading,
    });
    expect(within(yourRules).getByText("Garden coop")).toBeInTheDocument();
    expect(
      within(yourRules).queryByText("Hawthorn Row Seed Library"),
    ).not.toBeInTheDocument();
    expect(
      within(yourRules).getByRole("button", {
        name: "Invite your members to Garden coop",
      }),
    ).toBeInTheDocument();
  });

  test("hides Rules you belong to when nothing was shared with this address", () => {
    render(
      <ProfilePageView
        {...viewProps({
          rules: [
            {
              id: "rule-1",
              title: "Garden coop",
              summary: "How we share the plots.",
              createdAt: "2026-11-01T00:00:00.000Z",
              updatedAt: "2026-11-01T00:00:00.000Z",
              role: "owner",
              logoUrl: null,
              surfaceColor: null,
            },
          ],
        })}
      />,
    );

    expect(
      screen.queryByRole("heading", { name: copy.rulesYouBelongToHeading }),
    ).not.toBeInTheDocument();
  });

  test.each(["draft", "owned", "invited"] as const)(
    "the %s card shows the community's logo, and its mark without one",
    (card) => {
      const props = (logo: string | null) =>
        viewProps(
          card === "draft"
            ? {
                showDraftCard: true,
                draft: {
                  hasDraft: true,
                  updatedAt: "2026-11-01T00:00:00.000Z",
                  state: {
                    title: "Garden Coop",
                    communityAvatarUrl: logo ?? undefined,
                  },
                } as ProfilePageViewProps["draft"],
              }
            : {
                rules: [
                  {
                    id: "rule-1",
                    title: "Garden Coop",
                    summary: "How we share the plots.",
                    createdAt: "2026-11-01T00:00:00.000Z",
                    updatedAt: "2026-11-01T00:00:00.000Z",
                    role: card === "owned" ? "owner" : "stakeholder",
                    logoUrl: logo,
                    surfaceColor: null,
                  },
                ],
              },
        );
      const { rerender } = render(
        <ProfilePageView {...props("/api/uploads/garden-logo")} />,
      );
      // Not through the image optimizer, which has no session to show it with.
      expect(
        screen.getByRole("img", { name: "Garden Coop" }),
      ).toHaveAttribute("src", "/api/uploads/garden-logo");
      expect(screen.queryByText("G")).not.toBeInTheDocument();

      rerender(<ProfilePageView {...props(null)} />);
      expect(
        screen.queryByRole("img", { name: "Garden Coop" }),
      ).not.toBeInTheDocument();
      expect(screen.getByText("G")).toBeInTheDocument();
    },
  );

  test.each([
    ["owner", "var(--color-surface-invert-brand-teal)"],
    ["stakeholder", "var(--color-lime-lime100)"],
  ] as const)(
    "a %s's finished Rule keeps its own color, and an older one the usual color",
    (role, usual) => {
      const rule = (id: string, surfaceColor: string | null) => ({
        id,
        title: `Rule ${id}`,
        summary: null,
        createdAt: "2026-11-01T00:00:00.000Z",
        updatedAt: "2026-11-01T00:00:00.000Z",
        role,
        logoUrl: null,
        surfaceColor,
      });
      render(
        <ProfilePageView
          {...viewProps({
            rules: [rule("new", "hsl(72, 92%, 89%)"), rule("old", null)],
          })}
        />,
      );
      const styleOf = (name: string) =>
        screen
          .getByRole("link", { name })
          .closest("[style]")
          ?.getAttribute("style") ?? "";
      const probe = document.createElement("div");
      probe.style.backgroundColor = "hsl(72, 92%, 89%)";
      expect(styleOf("Rule new")).toContain(probe.style.backgroundColor);
      expect(styleOf("Rule old")).toContain(usual);
    },
  );

  test.each([
    ["its own color", "hsl(72, 92%, 89%)", true],
    ["lavender without one", undefined, false],
    ["lavender when the saved one is too dark", "hsl(240, 80%, 20%)", false],
  ])("a draft has %s", (_name, previewSurfaceColor, own) => {
    render(
      <ProfilePageView
        {...viewProps({
          showDraftCard: true,
          draft: {
            hasDraft: true,
            updatedAt: "2026-11-01T00:00:00.000Z",
            state: { title: "Mill Lane Tenants", previewSurfaceColor },
          } as ProfilePageViewProps["draft"],
        })}
      />,
    );
    const probe = document.createElement("div");
    probe.style.backgroundColor = "hsl(72, 92%, 89%)";
    expect(
      screen
        .getByText("Mill Lane Tenants")
        .closest("[style]")
        ?.getAttribute("style"),
    ).toContain(
      own ? probe.style.backgroundColor : "var(--color-lavender-lavender150)",
    );
  });

  test.each([
    ["shows its description", "We share a yard.", true],
    ["shows no words of a description that was emptied", "", false],
    ["shows a description that is only its summary", undefined, true],
  ])("a draft %s", (_name, communityContext, shows) => {
    render(
      <ProfilePageView
        {...viewProps({
          showDraftCard: true,
          draft: {
            hasDraft: true,
            updatedAt: "2026-11-01T00:00:00.000Z",
            state: {
              title: "Mill Lane Tenants",
              summary: "We share a yard.",
              communityContext,
            },
          } as ProfilePageViewProps["draft"],
        })}
      />,
    );
    expect(screen.getByText("Mill Lane Tenants")).toBeInTheDocument();
    expect(screen.queryAllByText("We share a yard.")).toHaveLength(
      shows ? 1 : 0,
    );
  });

  test("uses the return-visit greeting when a draft is in progress", () => {
    render(
      <ProfilePageView
        {...viewProps({
          showDraftCard: true,
          draft: {
            hasDraft: true,
            updatedAt: "2026-11-01T00:00:00.000Z",
            state: { title: "Alder Court Tenants Union" },
          } as ProfilePageViewProps["draft"],
        })}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: copy.welcomeTitleReturn,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.welcomeBodyReturn)).toBeInTheDocument();
    expect(screen.getByText("Alder Court Tenants Union")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInProgressBadge)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Continue Alder Court Tenants Union",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Delete Alder Court Tenants Union",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Invite your members/ }),
    ).not.toBeInTheDocument();
  });

  test("an untitled draft keeps the plain button words", () => {
    render(
      <ProfilePageView
        {...viewProps({
          showDraftCard: true,
          draft: {
            hasDraft: true,
            updatedAt: "2026-11-01T00:00:00.000Z",
            state: {},
          } as ProfilePageViewProps["draft"],
        })}
      />,
    );

    expect(
      screen.getByRole("button", { name: copy.continueDraft }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.deleteRule }),
    ).toBeInTheDocument();
  });

  test("a reader with only invited Rules is not asked for their community's first Rule", () => {
    const invited = {
      id: "rule-invited",
      title: "Hawthorn Row Seed Library",
      summary: "Neighbors save seeds each fall.",
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-10-01T00:00:00.000Z",
      role: "stakeholder" as const,
      logoUrl: null,
      surfaceColor: null,
    };
    const { rerender } = render(
      <ProfilePageView {...viewProps({ greeting: "first", rules: [invited] })} />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitleFirst }),
    ).toBeInTheDocument();
    expect(screen.queryByText(copy.welcomeBodyReturn)).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: copy.emptyCardTitle }),
    ).toBeInTheDocument();

    rerender(
      <ProfilePageView {...viewProps({ greeting: "return", rules: [invited] })} />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitleReturn }),
    ).toBeInTheDocument();
  });
});

describe("What the browser remembers of an earlier Rule", () => {
  const ana = { id: "u1", email: "ana@example.org" };
  const ben = { id: "u2", email: "ben@example.org" };
  const answers: Record<string, unknown> = {
    "/api/rules/me": { rules: [] },
    "/api/drafts/me": { draft: null },
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    resetDraftAccount();
  });

  /** Each different page the person gets to see, in order. */
  function openProfile(user: typeof ana) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) =>
        Response.json(
          input === "/api/auth/session" ? { user } : (answers[input] ?? {}),
        ),
      ),
    );
    const seen: string[] = [];
    render(
      <Profiler
        id="profile"
        onRender={() => {
          const shapes = screen.queryAllByTestId("profile-shapes");
          const page = shapes.length
            ? `title shapes: ${shapes[0].children.length}`
            : screen
                .getAllByRole("heading")
                .slice(0, 3)
                .map((heading) => heading.textContent)
                .join(", ");
          if (seen.at(-1) !== page) seen.push(page);
        }}
      >
        <ProfilePageClient
          cardCount={{ own: 0, hasDraft: false, belongTo: 0 }}
        />
      </Profiler>,
    );
    return seen;
  }

  test("sets the shapes, and the words replace them in one step", async () => {
    rememberLastAccount(ana);
    writeLastProfileVisit(ana.id, { at: 1, hadRule: true });
    const seen = openProfile(ana);
    await screen.findByText(copy.emptyCardTitleReturn);
    expect(seen).toEqual([
      "title shapes: 1",
      `${copy.welcomeTitleReturn}, ${copy.yourRulesHeading}, ${copy.emptyCardTitleReturn}`,
    ]);
  });

  test("does not choose the words", async () => {
    rememberLastAccount(ana);
    writeLastProfileVisit(ana.id, { at: 1, hadRule: true });
    // The browser keeps what it has, whatever the answer is.
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const seen = openProfile(ben);
    await screen.findByText(copy.emptyCardTitle);
    expect(seen).toEqual([
      "title shapes: 1",
      `${copy.welcomeTitleNoRules}, ${copy.yourRulesHeading}, ${copy.emptyCardTitle}`,
    ]);
  });
});
