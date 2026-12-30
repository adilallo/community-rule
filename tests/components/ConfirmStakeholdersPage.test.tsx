import { describe, it, expect, vi, beforeEach } from "vitest";
import { render as renderBare, waitFor, within } from "@testing-library/react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { renderToString } from "react-dom/server";
import { useEffect, type ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders, screen } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { ConfirmStakeholdersScreen } from "../../app/(app)/create/screens/select/ConfirmStakeholdersScreen";
import { CreateFlowFinishingProvider } from "../../app/(app)/create/context/CreateFlowFinishingContext";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { fetchRuleStakeholders } from "../../lib/create/api";
import messages from "../../messages/en/index";
import type { CreateFlowState } from "../../app/(app)/create/types";

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchRuleStakeholders: vi.fn(async () => []),
    fetchAuthSession: vi.fn(async () => ({
      user: { id: "u1", email: "maya@example.org" },
    })),
  };
});

/** The wizard turns storage on once it knows who someone is. Add waits for that. */
const render = (ui: ReactElement) =>
  renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>{ui}</CreateFlowProvider>,
  );

function SeedCreateFlow({ patch }: { patch: Partial<CreateFlowState> }) {
  const { updateState } = useCreateFlow();
  useEffect(() => {
    updateState(patch);
  }, [patch, updateState]);
  return null;
}

const SEED_ONE_PERSON = { stakeholderEmails: ["rosa@example.org"] };
const SEED_RULE_ON_LIST = { editingPublishedRuleId: "rule-1" };
const LONG_MESSAGE = { inviteMessage: "a".repeat(499) };
const SEED_RULE: Partial<CreateFlowState> = {
  title: "Riverside Food Shelf",
  communityContext: "We share food every Sunday.",
  selectedMembershipMethodIds: ["open-admission"],
  membershipMethodDetailsById: {
    "open-admission": {
      eligibility: "Anyone who shares the work belongs.",
      joiningProcess: "Work two Sunday shares, then ask to join.",
      expectations: "",
    },
  },
};

/** The page as the server drew it, typed into, then brought to life. */
function openTyped(typed: string) {
  const page = (
    <MessagesProvider messages={messages}>
      <CreateFlowProvider enableLocalDraftMirroring>
        <ConfirmStakeholdersScreen />
      </CreateFlowProvider>
    </MessagesProvider>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const field = screen.getByRole<HTMLInputElement>("textbox", {
    name: /Add people by email/i,
  });
  field.value = typed;
  field.focus();
  renderBare(page, { container, hydrate: true });
  expect(screen.getByRole("textbox", { name: /Add people/i })).toBe(field);
  return field;
}

describe("ConfirmStakeholdersScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("renders the invite heading and email field", () => {
    render(<ConfirmStakeholdersScreen />);
    expect(
      screen.getByRole("heading", {
        name: /^Invite people to\sread\syour\sRule$/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Everyone you add gets a private link by email. They can read the Rule but not edit it.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Every Rule starts private. Only the people you invite can read it until you turn on a link that anyone can open.",
      ),
    ).toBeInTheDocument();
  });

  it("turns autocomplete off and uses 16px text on Add people by email", () => {
    render(<ConfirmStakeholdersScreen />);
    const field = screen.getByRole("textbox", {
      name: /Add people by email/i,
    });
    expect(field).toHaveAttribute("autocomplete", "off");
    expect(field).toHaveClass("field", "h-11");
  });

  it.each(["Add people by email", "Message to everyone"])(
    "draws the label %s at 16 medium",
    (words) => {
      render(<ConfirmStakeholdersScreen />);
      const labels = screen.getAllByText(words, { selector: "label" });
      for (const label of labels) {
        expect(label).toHaveClass("text-medium-label");
        expect(label).not.toHaveClass("sr-only");
      }
    },
  );

  it("does not show the old draft toast", () => {
    render(<ConfirmStakeholdersScreen />);
    expect(
      screen.queryByText(
        /Congratulations! You've drafted your CommunityRule!/i,
      ),
    ).not.toBeInTheDocument();
  });

  it("adds an email and shows the owner as You", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    expect(await screen.findByText("maya@example.org")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("Only you so far.")).toBeInTheDocument();
    expect(screen.queryByText(/private link to read/)).not.toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: /Add people by email/i }),
      "rosa@example.org",
    );
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(
      screen.getByText("One person will get an email with a private link to read the Rule."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Remove maya@example.org/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Remove rosa@example.org/i }),
    ).toBeInTheDocument();
  });

  it("keeps a pasted invalid address in the field and reports what was added", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    const field = await screen.findByRole("textbox", {
      name: /Add people by email/i,
    });
    field.focus();
    await user.paste("rosa@example.org, jo@example, sam@example.org");
    expect(await screen.findByText("rosa@example.org")).toBeInTheDocument();
    expect(screen.getByText("sam@example.org")).toBeInTheDocument();
    expect(field).toHaveValue("jo@example");
    expect(
      screen.getByText(
        /Added two people from your list\. One is not an email address\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Not an email address. Fix it and select Add, or clear it.",
      ),
    ).toBeInTheDocument();
  });

  const field = () =>
    screen.getByRole("textbox", { name: /Add people by email/i });
  const addButton = () => screen.getByRole("button", { name: "Add" });

  it("stops the field, Add and the paste result together, apart from the names", async () => {
    const user = userEvent.setup();
    render(
      <>
        <SeedCreateFlow patch={SEED_ONE_PERSON} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    const field = screen.getByRole("textbox", { name: /Add people by email/i });
    await user.type(field, "kai@example.org, not-an-address{Enter}");

    const stopped = field.closest<HTMLElement>(".tall\\:sticky");
    expect(stopped).toHaveClass(
      "tall:top-0",
      "tall:lg:-top-[var(--space-1000)]",
      "bg-[var(--color-surface-default-primary)]",
    );
    expect(stopped).toContainElement(
      screen.getByRole("button", { name: "Add" }),
    );
    const result = within(stopped!).getByRole("status");
    expect(result).toHaveTextContent(/Added one person from your list/);
    expect(result.querySelector("svg")?.parentElement).toHaveClass(
      "text-[color:var(--color-content-default-primary)]",
    );
    expect(stopped).not.toContainElement(screen.getByText("rosa@example.org"));
  });

  it("splits a typed list the way a pasted one is split", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    await user.type(
      field(),
      "rosa@example.org, jo@example; dev smith@example.org{Enter}",
    );
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(field()).toHaveValue("jo@example, dev smith@example.org");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Added one person from your list. Two are not email addresses.",
    );
    expect(screen.queryByText("smith@example.org")).not.toBeInTheDocument();
  });

  it("says how many repeats were left out", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    field().focus();
    await user.paste(
      "rosa@example.org, ROSA@example.org, maya@example.org, sam@example.org",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Added two people from your list. Two were already on the list.",
    );
    expect(field()).toHaveValue("");
  });

  it("keeps what was already typed when a list is pasted after it", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    await user.type(field(), "ana@example.org");
    await user.paste("rosa@example.org, sam@example.org");
    expect(screen.getByText("ana@example.org")).toBeInTheDocument();
    expect(screen.getByText("sam@example.org")).toBeInTheDocument();
  });

  it("adds a named address without the name", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    field().focus();
    await user.paste("Rosa Test <rosa@example.org>");
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("takes 300 people besides the owner and keeps the next one in the field", async () => {
    const user = userEvent.setup();
    const patch = {
      stakeholderEmails: Array.from(
        { length: 299 },
        (_, i) => `person${i}@example.org`,
      ),
    };
    render(
      <>
        <SeedCreateFlow patch={patch} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("maya@example.org");
    field().focus();
    await user.paste("rosa@example.org, sam@example.org");
    expect(
      screen.getByText("300 people will get an email with a private link to read the Rule."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("sam@example.org");
    expect(
      screen.getByText(
        "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
      ),
    ).toBeInTheDocument();
  });

  it("gives a refused address in a restored draft none of the 300 places", async () => {
    const user = userEvent.setup();
    const patch = {
      stakeholderEmails: [
        "<dev@example.org>",
        ...Array.from({ length: 299 }, (_, i) => `person${i}@example.org`),
      ],
    };
    render(
      <>
        <SeedCreateFlow patch={patch} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("maya@example.org");
    expect(
      screen.getByText("299 people will get an email with a private link to read the Rule."),
    ).toBeInTheDocument();
    field().focus();
    await user.paste("rosa@example.org");
    await user.click(addButton());
    expect(field()).toHaveValue("");
    expect(
      screen.getByText("300 people will get an email with a private link to read the Rule."),
    ).toBeInTheDocument();

    await user.type(field(), "sam@example.org{Enter}");
    expect(field()).toHaveValue("sam@example.org");
    expect(
      screen.getByText(
        "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
      ),
    ).toBeInTheDocument();
  });

  it("promises no link when every address on the list is refused", async () => {
    const patch = { stakeholderEmails: ["<dev@example.org>"] };
    render(
      <>
        <SeedCreateFlow patch={patch} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("<dev@example.org>");
    expect(
      screen.queryByText(/private link to read the Rule/),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Only you so far.")).toBeInTheDocument();
  });

  it("turns Add on with any text and returns to the field once it is empty", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    expect(addButton()).toBeDisabled();

    await user.type(field(), "  ");
    expect(addButton()).toBeDisabled();

    await user.type(field(), "rosa");
    await user.click(addButton());
    expect(
      screen.getByText(
        "Not an email address. Fix it and select Add, or clear it.",
      ),
    ).toBeInTheDocument();

    await user.type(field(), "@example.org");
    await user.tab();
    expect(addButton()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
    expect(addButton()).toBeDisabled();
    expect(field()).toHaveFocus();
  });

  it("moves focus to the next Remove, then to the field", async () => {
    const user = userEvent.setup();
    render(<ConfirmStakeholdersScreen />);
    await screen.findByText("maya@example.org");
    field().focus();
    await user.paste("rosa@example.org, sam@example.org");
    await user.type(field(), "ana@example.org{Enter}");
    await user.click(
      screen.getByRole("button", { name: "Remove ana@example.org" }),
    );
    expect(
      screen.getByRole("button", { name: "Remove rosa@example.org" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(field()).toHaveFocus();
  });

  it.each(["Enter", "Add"])(
    "keeps an address typed before the page was ready and adds it with %s",
    async (way) => {
      const user = userEvent.setup();
      const field = openTyped("rosa@example.org");
      expect(await screen.findByText("maya@example.org")).toBeInTheDocument();
      expect(field).toHaveValue("rosa@example.org");
      expect(screen.queryByText("rosa@example.org")).not.toBeInTheDocument();
      const add = screen.getByRole("button", { name: "Add" });
      expect(add).toBeEnabled();

      if (way === "Enter") await user.type(field, "{Enter}");
      else await user.click(add);
      expect(screen.getByText("rosa@example.org")).toBeInTheDocument();
      expect(field).toHaveValue("");
      expect(add).toBeDisabled();
    },
  );

  it("leaves Add off when nothing was typed before the page was ready", async () => {
    const field = openTyped("");
    expect(await screen.findByText("maya@example.org")).toBeInTheDocument();
    expect(field).toHaveValue("");
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("holds the list still while the Rule is being finished", async () => {
    render(
      <>
        <SeedCreateFlow patch={SEED_ONE_PERSON} />
        <CreateFlowFinishingProvider finishing>
          <ConfirmStakeholdersScreen />
        </CreateFlowFinishingProvider>
      </>,
    );
    expect(
      await screen.findByRole("button", { name: "Remove rosa@example.org" }),
    ).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(addButton()).toBeDisabled();
  });

  it.each([
    ["before the address in two columns", true],
    ["after the list in one", false],
  ])("asks for a message to everyone %s", async (_, twoColumns) => {
    const { matchMedia } = window;
    window.matchMedia = (query) => ({
      ...matchMedia(query),
      matches: twoColumns,
    });
    try {
      render(<ConfirmStakeholdersScreen />);
      const message = screen.getByRole("textbox", {
        name: "Message to everyone Optional",
      });
      expect(message).toHaveAccessibleDescription(
        "It goes at the top of the invitation email.",
      );
      const order = field().compareDocumentPosition(message);
      expect(order).toBe(
        twoColumns
          ? Node.DOCUMENT_POSITION_PRECEDING
          : Node.DOCUMENT_POSITION_FOLLOWING,
      );
      await userEvent.type(message, "Come on{Enter}Sunday");
      expect(message).toHaveValue("Come on\nSunday");
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  it("puts each new person in the first row under You", async () => {
    const user = userEvent.setup();
    render(
      <>
        <SeedCreateFlow patch={SEED_ONE_PERSON} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("maya@example.org");
    await user.type(field(), "sam@example.org{Enter}");
    const added = screen.getByText("sam@example.org");
    const before = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(before(screen.getByText("maya@example.org"), added)).toBe(true);
    expect(before(added, screen.getByText("rosa@example.org"))).toBe(true);
    expect(added.closest(".motion-fade")).not.toBeNull();
    expect(
      screen.getByText("rosa@example.org").closest(".motion-fade"),
    ).toBeNull();
  });

  it("shows everyone, however many there are", async () => {
    const patch = {
      stakeholderEmails: Array.from(
        { length: 30 },
        (_, i) => `person${i}@example.org`,
      ),
    };
    render(
      <>
        <SeedCreateFlow patch={patch} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("maya@example.org");
    expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(
      30,
    );
    expect(screen.queryByRole("button", { name: /show/i })).toBeNull();
  });

  it("lists You and an invitation to the same address apart", async () => {
    vi.mocked(fetchRuleStakeholders).mockResolvedValueOnce([
      {
        id: "s1",
        email: "maya@example.org",
        invitedAt: "2026-12-01T10:00:00.000Z",
        acceptedAt: "2026-12-01T11:00:00.000Z",
        status: "accepted",
      },
    ]);
    vi.mocked(useSearchParams).mockReturnValue(
      new URLSearchParams("manageStakeholders=1") as ReadonlyURLSearchParams,
    );
    const errors = vi.spyOn(console, "error");
    render(
      <>
        <SeedCreateFlow patch={SEED_RULE_ON_LIST} />
        <ConfirmStakeholdersScreen />
      </>,
    );

    await waitFor(() =>
      expect(screen.getAllByText("maya@example.org")).toHaveLength(2),
    );
    expect(
      screen.getAllByRole("button", { name: /Remove maya@example.org/i }),
    ).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    vi.mocked(useSearchParams).mockImplementation(
      () => new URLSearchParams() as ReadonlyURLSearchParams,
    );
  });

  it("says a message is too long before it stops taking more", async () => {
    render(
      <>
        <SeedCreateFlow patch={LONG_MESSAGE} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    const message = screen.getByRole("textbox", { name: /^Message/ });
    await waitFor(() => expect(message).toHaveValue("a".repeat(499)));
    await userEvent.type(message, "a");
    expect(message).toBeValid();
    await userEvent.type(message, "a");
    expect(message).toBeInvalid();
    expect(message).toHaveValue("a".repeat(501));
    expect(message).toHaveAccessibleDescription("Use 500 characters or fewer.");
    expect(message).toHaveAttribute("maxlength", "8000");
  });

  it("previews the start of the Rule and nothing in it can be pressed", async () => {
    render(
      <>
        <SeedCreateFlow patch={SEED_RULE} />
        <ConfirmStakeholdersScreen />
      </>,
    );
    await screen.findByText("Riverside Food Shelf");
    const caption = screen.getByText("What people will see");
    const preview = within(caption.parentElement as HTMLElement);
    expect(
      preview.getByText("Riverside Food Shelf").previousElementSibling?.tagName,
    ).toBe("svg");
    expect(
      preview.getByText("We share food every Sunday."),
    ).toBeInTheDocument();
    expect(preview.getByText("Membership")).toBeInTheDocument();
    expect(preview.getByText("Open admission")).toBeInTheDocument();
    expect(preview.queryByRole("button")).not.toBeInTheDocument();
    expect(preview.queryByRole("link")).not.toBeInTheDocument();
  });
});
