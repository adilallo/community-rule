import { beforeEach, describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  act,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import HeroBanner from "../../app/components/sections/HeroBanner";
import { TEAM_RULE_SECTIONS, TEAM_RULE_TITLE } from "../../lib/create/teamRule";

const PARTS = TEAM_RULE_SECTIONS.flatMap((section) => section.entries);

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
    expect(
      screen.getByRole("heading", { level: 2, name: TEAM_RULE_TITLE }),
    ).toContainElement(name);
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

describe("the team's Rule from the database", () => {
  const stored = (body: string) =>
    Promise.resolve([
      { categoryName: "Values", entries: [{ title: "Transparency", body }] },
    ]);

  it("takes the place of the built-in copy", async () => {
    render(
      <HeroBanner title="Test" storedRuleSections={stored("Newer words.")} />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Open Transparency" }),
    );
    expect(await screen.findByText("Newer words.")).toBeInTheDocument();
  });

  it("falls back to the adopted text for a part stored without any", async () => {
    render(<HeroBanner title="Test" storedRuleSections={stored("")} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Open Transparency" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Transparency" }),
    ).toHaveTextContent(PARTS[0].body);
  });

  it("keeps the built-in text when the team's Rule is not stored", async () => {
    render(
      <HeroBanner title="Test" storedRuleSections={Promise.resolve(null)} />,
    );
    await act(async () => {});
    await userEvent.click(
      screen.getByRole("button", { name: `Open ${PARTS[0].title}` }),
    );
    expect(
      screen.getByRole("dialog", { name: PARTS[0].title }),
    ).toHaveTextContent(PARTS[0].body);
  });
});
