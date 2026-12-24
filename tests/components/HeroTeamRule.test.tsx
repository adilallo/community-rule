import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import HeroBanner from "../../app/components/sections/HeroBanner";
import { buildAdoptedTeamRule } from "../../lib/create/teamRule";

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
  it.each(PARTS)("opens $title with its own text and gives focus back", async ({
    title,
    body,
  }) => {
    render(<HeroBanner title="Test" />);
    const user = userEvent.setup();
    const chip = screen.getByRole("button", { name: `Open ${title}` });
    chip.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: title })).toHaveTextContent(body);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
  });
});
