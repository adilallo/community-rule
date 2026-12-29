import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";
import { TemplateChipDetailModal } from "../../app/components/cards/TemplateReviewCard/TemplateChipDetailModal";
import type { TemplateChipDetail } from "../../lib/create/templateReviewMapping";
import communication from "../../messages/en/create/customRule/communication.json";
import membership from "../../messages/en/create/customRule/membership.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisions from "../../messages/en/create/customRule/decisionApproaches.json";

const open = (
  groupKey: TemplateChipDetail["groupKey"],
  chipLabel: string,
  onClose = vi.fn(),
) => {
  render(
    <TemplateChipDetailModal
      isOpen
      onClose={onClose}
      detail={{
        chipId: "chip",
        chipLabel,
        categoryName: "",
        groupKey,
        body: "Placeholder from the template",
      }}
    />,
  );
  return within(screen.getByRole("dialog", { name: chipLabel }));
};

describe("TemplateChipDetailModal", () => {
  it("shows every part of a card in full, with no box to scroll or edit", () => {
    const card = communication.methods.find(({ id }) => id === "loomio")!;
    const dialog = open("communication", card.label);
    expect(dialog.getByText(card.supportText)).toBeInTheDocument();
    expect(dialog.getAllByRole("term").map((el) => el.textContent)).toEqual([
      communication.sectionHeadings.corePrinciple,
      communication.sectionHeadings.logisticsAdmin,
      communication.sectionHeadings.codeOfConduct,
    ]);
    expect(
      dialog.getAllByRole("definition").map((el) => el.textContent),
    ).toEqual([
      card.sections.corePrinciple,
      card.sections.logisticsAdmin,
      card.sections.codeOfConduct,
    ]);
    expect(dialog.queryByRole("textbox")).not.toBeInTheDocument();
    expect(dialog.queryByText(/\/8000/)).not.toBeInTheDocument();
  });

  it("lists what a decision card covers", () => {
    const card = decisions.methods[0];
    const dialog = open("decisionApproaches", card.label);
    expect(
      dialog.getByText(card.sections.applicableScope.join(", ")),
    ).toBeInTheDocument();
  });

  it("puts the consensus level after what a decision card covers, in words", () => {
    const h = decisions.sectionHeadings;
    const dialog = open("decisionApproaches", "Consensus decision-making");
    expect(dialog.getAllByRole("term").map((el) => el.textContent)).toEqual([
      h.corePrinciple,
      h.applicableScope,
      h.consensusLevel,
      h.stepByStepInstructions,
      h.objectionsDeadlocks,
    ]);
    expect(dialog.getAllByRole("definition")[2]).toHaveTextContent(
      "All of the active members who vote",
    );
  });

  it.each([
    ["Rotating roles", "No number set"],
    ["Lazy consensus", decisions.consensusLevelDisplay.lazyConsensus],
    ["Supermajority rule", decisions.consensusLevelDisplay.supermajorityShare],
  ])("reads the consensus level of %s", (label, words) => {
    const dialog = open("decisionApproaches", label);
    expect(dialog.getAllByRole("definition")[2].textContent).toBe(words);
  });

  it("shows a value's meaning and signals", () => {
    const value = coreValues.values[0] as {
      label: string;
      meaning: string;
      signals: string;
    };
    const dialog = open("coreValues", value.label);
    expect(dialog.getByText(value.meaning)).toBeInTheDocument();
    expect(dialog.getByText(value.signals)).toBeInTheDocument();
    expect(dialog.queryByText(/^Edit or add/)).not.toBeInTheDocument();
  });

  it.each([
    ["coreValues", coreValues.values[0], "text-small-paragraph"],
    ["communication", communication.methods[0], "text-medium-paragraph"],
  ] as const)("sets the text of %s in its own size", (group, card, size) => {
    const dialog = open(group, (card as { label: string }).label);
    for (const text of dialog.getAllByRole("definition")) {
      expect(text).toHaveClass(size);
    }
  });

  it("finds a card by the title and deck it had before", () => {
    const card = membership.methods.find(({ id }) => id === "vouching")!;
    open("membership", "Peer Sponsorship");
    expect(screen.getByText(card.supportText)).toBeInTheDocument();
  });

  it("finds a card that has moved to another deck", () => {
    const card = communication.methods.find(({ id }) => id === "loomio")!;
    open("decisionApproaches", "Collaborative Platforms");
    expect(screen.getByText(card.supportText)).toBeInTheDocument();
  });

  it("says so when there is no text for the card, and closes", async () => {
    const onClose = vi.fn();
    const dialog = open("membership", "A card nobody wrote", onClose);
    expect(dialog.queryByRole("term")).not.toBeInTheDocument();
    expect(
      dialog.queryByText("Placeholder from the template"),
    ).not.toBeInTheDocument();
    const buttons = dialog.getAllByRole("button", { name: "Close" });
    await userEvent.click(buttons[buttons.length - 1]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
