import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import HeroBanner from "../../app/components/sections/HeroBanner";
import {
  fetchListedPublishedRules,
  fetchPublishedRuleDetail,
} from "../../lib/create/api";
import {
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchListedPublishedRules: vi.fn(async () => null),
  fetchPublishedRuleDetail: vi.fn(async () => null),
}));

type Section = {
  categoryName: string;
  entries: Array<{ title: string; body: string }>;
};

const PARTS = (buildAdoptedTeamRule().document.sections as Section[]).flatMap(
  (section) =>
    section.entries.map((entry) => ({
      title: entry.title,
      body: entry.body,
    })),
);

describe("the team's Rule chips on Home", () => {
  it.each(PARTS)(
    "opens $title with its own text and gives focus back",
    async ({ title, body }) => {
      render(<HeroBanner title="Test" />);
      const user = userEvent.setup();
      const chip = screen.getByRole("button", { name: `Open ${title}` });
      chip.focus();
      await user.keyboard("{Enter}");
      expect(screen.getByRole("dialog", { name: title })).toHaveTextContent(
        body,
      );
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(chip).toHaveFocus();
    },
  );
});

describe("the team's whole Rule on Home", () => {
  const OPEN_RULE = `Open ${TEAM_RULE_TITLE}’s Rule`;

  beforeEach(() => {
    render(<HeroBanner title="Test" />);
  });

  it("opens from the Rule's name", async () => {
    const name = screen.getByRole("button", { name: OPEN_RULE });
    expect(name).toHaveTextContent(TEAM_RULE_TITLE);
    await userEvent.click(name);
    expect(
      screen.getByRole("dialog", { name: TEAM_RULE_TITLE }),
    ).toBeInTheDocument();
  });

  it("does nothing on a press between two chips", async () => {
    const card = screen.getByRole("article");
    await userEvent.click(card);
    await userEvent.click(screen.getByText("Values"));
    await userEvent.click(
      screen.getByRole("button", { name: "Open Transparency" }).parentElement!,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves focus into the Rule and keeps it there", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: OPEN_RULE }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it("closes with Escape and gives focus back to the name", async () => {
    const user = userEvent.setup();
    const name = screen.getByRole("button", { name: OPEN_RULE });
    name.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("closes with the back button", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: OPEN_RULE }));
    await user.click(screen.getByRole("button", { name: "Back to Home" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

it("shows the adopted text when the stored Rule has only a title for a part", async () => {
  const rule = {
    id: "stored",
    title: TEAM_RULE_TITLE,
    document: {
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Transparency", body: "" }],
        },
      ],
    },
  };
  vi.mocked(fetchListedPublishedRules).mockResolvedValueOnce([rule] as never);
  vi.mocked(fetchPublishedRuleDetail).mockResolvedValueOnce({ rule } as never);
  render(<HeroBanner title="Test" />);
  await vi.waitFor(() => expect(fetchPublishedRuleDetail).toHaveBeenCalled());
  await userEvent.click(
    screen.getByRole("button", { name: "Open Transparency" }),
  );
  expect(
    screen.getByRole("dialog", { name: "Transparency" }),
  ).toHaveTextContent(PARTS[0].body);
});
