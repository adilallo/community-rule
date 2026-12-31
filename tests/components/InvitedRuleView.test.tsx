import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  act,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { InvitedRuleView } from "../../app/(app)/invite/_components/InvitedRuleView";
import { readLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import { emptyRuleAgreement } from "../../lib/ruleAgreement";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
    push: nav.push,
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => "/invite/rule-1",
  useSearchParams: () => new URLSearchParams(),
}));

const output = vi.hoisted(() => ({ pdf: vi.fn(), print: vi.fn() }));
vi.mock("../../lib/create/ruleExport", () => ({
  downloadStoredRuleAsPdf: output.pdf,
  printStoredRule: output.print,
}));

const api = vi.hoisted(() => ({ makeCopy: vi.fn() }));
vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  makeCopyPublishedRule: api.makeCopy,
}));

beforeEach(() => {
  nav.push.mockReset();
  api.makeCopy.mockReset();
  output.pdf.mockReset().mockResolvedValue(undefined);
  output.print.mockReset().mockReturnValue(true);
});

const document = {
  sections: [
    {
      categoryName: "Values",
      entries: [
        {
          title: "Care",
          body: "We care for each other.",
        },
      ],
    },
  ],
};

const baseProps = {
  ruleId: "rule-1",
  title: "Juniper Street Food Share",
  summary: "Neighbors sharing food.",
  document,
  updatedAt: "2026-11-03T00:00:00.000Z",
  inviterEmail: "maya@example.com",
  ownerEmail: "maya@example.com",
  visibility: RULE_VISIBILITY.private,
  agreement: emptyRuleAgreement(),
  viewerEmail: "reader@example.com",
  countsSpoken: "one value and zero agreements",
};

describe("InvitedRuleView", () => {
  it("names the inviter by email and offers Make a copy", () => {
    render(<InvitedRuleView {...baseProps} />);

    expect(
      screen.getByText("maya@example.com invited you to read this Rule"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Only maya@example.com can edit this Rule. To suggest a change, write to that address or bring it to your next meeting.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Only maya@example.com can edit this Rule. You can read it and make a copy.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Make a copy of this Rule" })
        .length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Only people the community invites"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Every Rule starts private. Only the people Juniper Street Food Share invites can read it until the person who made it turns on a link that anyone can open. A Rule is public and featured only when a community asks us in writing.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
    expect(
      screen.getByText(/has not said yet when it agreed to this Rule\.$/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add the date you agreed" }),
    ).not.toBeInTheDocument();
  });

  it("leads to the reader's Profile from the header", () => {
    render(<InvitedRuleView {...baseProps} />);
    expect(
      within(screen.getByRole("banner")).getByRole("link", { name: "Profile" }),
    ).toHaveAttribute("href", "/profile");
  });

  it("names nobody to write to when no address is known", () => {
    render(
      <InvitedRuleView {...baseProps} inviterEmail={null} ownerEmail={null} />,
    );
    expect(
      screen.getByText(
        "Only the person who made this Rule can edit it. To suggest a change, bring it to your next meeting.",
      ),
    ).toBeInTheDocument();
  });

  it("says the Rule is being deleted and offers nobody to ask", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        document={{ ...document, howToSuggestChanges: "Give Maya a note" }}
        inviterEmail={null}
        ownerEmail={null}
        isBeingDeleted
      />,
    );
    expect(screen.getByText("This Rule is being deleted")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Nobody can change it any more. We are emailing you a PDF of it. After that you can no longer read it here.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nobody, because it is being deleted"),
    ).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(screen.queryByText(/To suggest a change/)).not.toBeInTheDocument();
    expect(screen.queryByText(/The person who invited you/)).toBeNull();
    expect(
      screen.getByText(
        "Nobody can change this Rule any more. You can still make a copy.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/can edit (it|this Rule)/)).toBeNull();
    // "Rule stays as it is" and "until the owner turns on a link" would be untrue.
    expect(screen.queryByText("Start a Rule from this one")).toBeNull();
    expect(
      screen.getAllByRole("button", { name: "Make a copy of this Rule" }),
    ).toHaveLength(1);
  });

  it("keeps words an older Rule stored on suggesting changes to itself", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        document={{ ...document, howToSuggestChanges: "Give Maya a note" }}
      />,
    );
    expect(screen.queryByText(/Give Maya a note/)).not.toBeInTheDocument();
  });

  it("says anyone with the link can read it when the share link is on", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        visibility={RULE_VISIBILITY.shared_by_link}
      />,
    );
    expect(
      screen.getByText("Anyone with the link can read the Rule"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Anyone with the link can read this Rule. They can pass it on.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the recorded agreement without a Record control", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        agreement={{
          recorded: true,
          date: "25 April 2027",
          how: "Show of hands at the April meeting.",
          changed: false,
        }}
      />,
    );
    expect(screen.getByText("Agreed 25 April 2027")).toBeInTheDocument();
    expect(
      screen.getByText("Show of hands at the April meeting."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add the date you agreed" }),
    ).not.toBeInTheDocument();
  });

  it("says when the Rule changed after the community agreed", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        agreement={{
          recorded: true,
          date: "25 April 2027",
          how: "By vote",
          changed: true,
        }}
      />,
    );
    expect(
      screen.getByText("Agreed 25 April 2027. Changed since then."),
    ).toBeInTheDocument();
    expect(screen.getByText("By vote")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add the date you agreed again" }),
    ).not.toBeInTheDocument();
  });

  it("closes the invitation message", async () => {
    render(<InvitedRuleView {...baseProps} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Close this message" }),
    );
    expect(
      screen.queryByText("maya@example.com invited you to read this Rule"),
    ).not.toBeInTheDocument();
  });

  it("opens a menu of the Rule's sections from a section's name", async () => {
    const user = userEvent.setup();
    render(<InvitedRuleView {...baseProps} />);

    await user.click(screen.getByRole("button", { name: "Values" }));

    expect(
      within(screen.getByRole("menu", { name: "Sections" })).getByRole(
        "menuitemradio",
        { name: "Values" },
      ),
    ).toBeChecked();
  });

  it("shows the community's logo and the Rule's own color", () => {
    const { container } = render(
      <InvitedRuleView
        {...baseProps}
        document={{
          ...document,
          communityAvatarUrl:
            "/api/uploads/3f0f8f0e-6c0c-4a53-9d0b-3f1f2f3f4f5f",
          surfaceColor: "hsl(58, 94%, 89%)",
        }}
      />,
    );

    expect(
      container.querySelector(
        'img[src="/api/uploads/3f0f8f0e-6c0c-4a53-9d0b-3f1f2f3f4f5f"]',
      ),
    ).toBeInTheDocument();
    expect(
      (
        container.querySelector(".section-tint") as HTMLElement
      ).style.getPropertyValue("--section-surface"),
    ).toBe("hsl(58, 94%, 89%)");
  });

  it("says so when the PDF fails, and that it is downloaded when the next one works", async () => {
    output.pdf.mockRejectedValueOnce(new Error("no font"));
    render(<InvitedRuleView {...baseProps} />);

    // One stands beside the Rule, one after it, and the window shows one.
    const [button] = screen.getAllByRole("button", { name: "Download PDF" });
    await userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not export",
    );

    await userEvent.click(button);
    expect(await screen.findByText("Your PDF is downloaded")).toBeVisible();
    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent(
      "Print a copy for anyone who reads on paper.",
    );

    await userEvent.click(within(notice).getByRole("button"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says how to allow a blocked print window", async () => {
    output.print.mockReturnValue(false);
    render(<InvitedRuleView {...baseProps} />);

    await userEvent.click(screen.getAllByRole("button", { name: "Print" })[0]);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Allow pop-ups for this site, then choose Print again.",
    );
  });

  describe("Make a copy", () => {
    const openDialog = async () => {
      const user = userEvent.setup();
      const { rerender } = render(<InvitedRuleView {...baseProps} />);
      await user.click(
        screen.getAllByRole("button", { name: "Make a copy of this Rule" })[0],
      );
      return {
        user,
        dialog: within(screen.getByRole("dialog")),
        leave: () => rerender(<p>Another page</p>),
      };
    };

    it("says what comes with the copy, what stays and who sees it", async () => {
      const { dialog } = await openDialog();
      expect(
        dialog.getByText(
          "Your copy starts with Juniper Street Food Share’s one value and zero agreements word for word. Change anything that does not fit.",
        ),
      ).toBeInTheDocument();
      expect(
        dialog.getByText("1 value and 0 agreements with all their text"),
      ).toBeInTheDocument();
      expect(
        dialog.getByText("Stays with Juniper Street Food Share"),
      ).toBeInTheDocument();
      expect(
        dialog.getByText(
          "Only you can see your copy until you invite people or turn on a link. It is in your account, reader@example.com.",
        ),
      ).toBeInTheDocument();
    });

    it("asks for a name under the field", async () => {
      const { user, dialog } = await openDialog();
      const name = dialog.getByLabelText("What is your community called?");
      expect(name).toHaveFocus();
      await user.click(dialog.getByRole("button", { name: "Make a copy" }));
      expect(
        dialog.getByText("Add your community’s name to continue."),
      ).toBeInTheDocument();
      expect(name).toHaveFocus();
      expect(api.makeCopy).not.toHaveBeenCalled();

      api.makeCopy.mockResolvedValue({
        ok: false,
        error: "no",
        status: 500,
      });
      await user.type(name, " Cedar Tenants ");
      await user.click(dialog.getByRole("button", { name: "Make a copy" }));
      expect(api.makeCopy).toHaveBeenCalledWith(
        "rule-1",
        "Cedar Tenants",
        null,
      );
      expect(dialog.getByRole("alert")).toHaveTextContent(
        "Could not make a copy. Try again.",
      );
    });

    it("asks to log in again when the login has ended", async () => {
      const { user, dialog } = await openDialog();
      api.makeCopy.mockResolvedValue({ ok: false, error: "no", status: 401 });
      await user.type(
        dialog.getByLabelText("What is your community called?"),
        "Cedar Tenants",
      );
      await user.click(dialog.getByRole("button", { name: "Make a copy" }));
      const login = within(await screen.findByRole("dialog"));
      expect(
        await login.findByRole("textbox", { name: /email/i }),
      ).toBeInTheDocument();
      expect(
        login.queryByLabelText("What is your community called?"),
      ).not.toBeInTheDocument();
    });

    it.each([
      ["the login has ended", { ok: false, error: "no", status: 401 }],
      [
        "the copy is made",
        {
          ok: true,
          id: "rule-2",
          title: "Cedar Tenants",
          summary: null,
          document,
          copiedFromTitle: "Juniper Street Food Share",
          copiedNameHit: null,
        },
      ],
    ])(
      "stays open while it works, and after leaving opens nothing when %s",
      async (_name, answer) => {
        sessionStorage.clear();
        const { user, dialog, leave } = await openDialog();
        let respond = (_result: object) => {};
        api.makeCopy.mockReturnValue(
          new Promise((resolve) => {
            respond = resolve;
          }),
        );
        const confirm = dialog.getByRole("button", { name: "Make a copy" });
        await user.type(
          dialog.getByLabelText("What is your community called?"),
          "Cedar Tenants",
        );
        await user.click(confirm);
        await waitFor(() => expect(confirm).toHaveAccessibleName("Copying"));
        await user.keyboard("{Escape}");
        expect(confirm).toBeInTheDocument();

        leave();
        await act(async () => respond(answer));
        expect(screen.getByText("Another page")).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(nav.push).not.toHaveBeenCalled();
        expect(readLastPublishedRule()).toBeNull();
      },
    );

    it("makes one copy on a double press, and can try again after a failure", async () => {
      const { user, dialog } = await openDialog();
      api.makeCopy.mockResolvedValueOnce({
        ok: false,
        error: "no",
        status: 500,
      });
      await user.type(
        dialog.getByLabelText("What is your community called?"),
        "Cedar Tenants",
      );
      const confirm = dialog.getByRole("button", { name: "Make a copy" });
      await user.click(confirm);
      await dialog.findByText("Could not make a copy. Try again.");

      api.makeCopy.mockResolvedValue({
        ok: true,
        id: "rule-2",
        title: "Cedar Tenants",
        summary: null,
        document,
        copiedFromTitle: "Juniper Street Food Share",
        copiedNameHit: null,
      });
      expect(confirm).toHaveAccessibleName("Make a copy");
      await user.dblClick(confirm);
      expect(api.makeCopy).toHaveBeenCalledTimes(2);
      expect(nav.push).toHaveBeenCalledTimes(1);
      // Until the new page is here.
      await waitFor(() => expect(confirm).toHaveAccessibleName("Copying"));
    });
  });
});
