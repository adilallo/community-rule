import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  forgetStoredDraft,
  renderWithProviders,
  renderWithStoredDraft,
} from "../utils/test-utils";
import { CommunityStructureSelectScreen } from "../../app/(app)/create/screens/select/CommunityStructureSelectScreen";

const others = () =>
  within(screen.getByRole("group", { name: "Anything else that fits?" }));

describe("Community type", () => {
  it.each(["Tenant union or housing", "Collective"])(
    "offers %s as another kind",
    (name) => {
      renderWithProviders(<CommunityStructureSelectScreen />);
      expect(
        others().getByRole("button", { name: `Select ${name}` }),
      ).toBeInTheDocument();
    },
  );

  it("does not offer Other as another kind", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    expect(
      others().queryByRole("button", { name: "Select Other" }),
    ).not.toBeInTheDocument();
  });

  it("makes a typed main kind the one answer", async () => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    const main = within(
      screen.getByRole("radiogroup", {
        name: "What kind of community are you, mainly? Pick one",
      }),
    );
    await userEvent.click(main.getByRole("radio", { name: "Select DAO" }));
    await userEvent.click(main.getByRole("button", { name: /^Add your own/ }));
    await userEvent.type(screen.getByRole("textbox"), "Book club{Enter}");
    expect(
      await main.findByRole("radio", { name: "Deselect Book club" }),
    ).toBeChecked();
    expect(main.getAllByRole("radio", { checked: true })).toHaveLength(1);
  });

  it("picks a typed kind and keeps focus near it", async () => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    await userEvent.click(
      screen.getByRole("button", {
        name: "Add your own: Anything else that fits?",
      }),
    );
    await userEvent.type(screen.getByRole("textbox"), "Book club{Enter}");
    expect(
      await others().findByRole("button", { name: "Deselect Book club" }),
    ).toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
  });

  it.each([
    ["What kind of community are you, mainly? Pick one", "DAO", "Collective"],
    [
      "How long your community has existed. Pick one",
      "Just starting",
      "Established",
    ],
  ])("keeps the answer to %s on a second press", async (name, first, next) => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    const group = within(screen.getByRole("radiogroup", { name }));
    await userEvent.click(
      group.getByRole("radio", { name: `Select ${first}` }),
    );
    await userEvent.click(
      group.getByRole("radio", { name: `Deselect ${first}` }),
    );
    expect(group.getByRole("radio", { checked: true })).toHaveAccessibleName(
      `Deselect ${first}`,
    );
    await userEvent.click(group.getByRole("radio", { name: `Select ${next}` }));
    expect(group.getByRole("radio", { checked: true })).toHaveAccessibleName(
      `Deselect ${next}`,
    );
  });
});

describe("A business and a nonprofit", () => {
  const BUSINESS = "For-profit business";
  const NONPROFIT = "Nonprofit";
  const BOTH_WAYS = [
    [BUSINESS, NONPROFIT],
    [NONPROFIT, BUSINESS],
  ] as const;

  const main = (name: string) =>
    within(
      screen.getByRole("radiogroup", {
        name: "What kind of community are you, mainly? Pick one",
      }),
    ).getByRole("radio", { name: new RegExp(`^(Select|Deselect) ${name}$`) });
  const below = (name: string) =>
    others().getByRole("button", {
      name: new RegExp(`^(Select|Deselect) ${name}$`),
    });
  const isTickedBelow = (name: string) =>
    below(name).getAttribute("aria-pressed") === "true";
  const isTicked = (name: string) =>
    main(name).getAttribute("aria-checked") === "true" || isTickedBelow(name);
  const isGray = (name: string) =>
    below(name).getAttribute("aria-disabled") === "true";

  const openDraft = (draft: object) => {
    localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
    renderWithStoredDraft(<CommunityStructureSelectScreen />);
  };
  const savedKinds = () =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "{}")
      .selectedOrganizationTypeIds;

  afterEach(forgetStoredDraft);

  it.each(BOTH_WAYS)(
    "with %s as the main kind, %s is gray and does nothing",
    async (mainKind, other) => {
      renderWithProviders(<CommunityStructureSelectScreen />);
      expect(isGray(other)).toBe(false);
      await userEvent.click(main(mainKind));
      expect(isGray(other)).toBe(true);
      expect(isGray(mainKind)).toBe(false);

      await userEvent.click(below(other));
      // Focus stays possible, or a screen reader's user never meets the chip.
      below(other).focus();
      expect(below(other)).toHaveFocus();
      await userEvent.keyboard("{Enter} ");
      expect(isTickedBelow(other)).toBe(false);
      expect(main(mainKind)).toBeChecked();
    },
  );

  it.each(BOTH_WAYS)(
    "%s as the new main kind unticks %s below",
    async (mainKind, other) => {
      renderWithProviders(<CommunityStructureSelectScreen />);
      await userEvent.click(main("DAO"));
      await userEvent.click(below(other));
      await userEvent.click(below("Collective"));
      expect(isTickedBelow(other)).toBe(true);
      await userEvent.click(main(mainKind));
      expect(isTickedBelow(other)).toBe(false);
      expect(isGray(other)).toBe(true);
      expect(isTickedBelow("Collective")).toBe(true);

      await userEvent.click(main("DAO"));
      expect(isGray(other)).toBe(false);
      await userEvent.click(below(other));
      expect(isTickedBelow(other)).toBe(true);
    },
  );

  it.each(BOTH_WAYS)("%s below unticks %s below", async (next, before) => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    await userEvent.click(below(before));
    await userEvent.click(below(next));
    expect(isTickedBelow(next)).toBe(true);
    expect(isTickedBelow(before)).toBe(false);
    expect(isGray(before)).toBe(false);
  });

  it("never ticks both, whatever is pressed in whatever order", () => {
    const presses = [
      () => main(BUSINESS),
      () => main(NONPROFIT),
      () => main("DAO"),
      () => below(BUSINESS),
      () => below(NONPROFIT),
    ];
    const seen = new Set<string>();
    for (let order = 0; order < presses.length ** 3; order += 1) {
      renderWithProviders(<CommunityStructureSelectScreen />);
      for (let rest = order, turn = 0; turn < 3; turn += 1) {
        fireEvent.click(presses[rest % presses.length]());
        rest = Math.floor(rest / presses.length);
        const ticked = [BUSINESS, NONPROFIT].map(isTicked);
        expect(ticked, `order ${order}`).not.toEqual([true, true]);
        seen.add(ticked.join());
      }
      cleanup();
    }
    expect([...seen].sort()).toEqual([
      "false,false",
      "false,true",
      "true,false",
    ]);
  }, 60_000);

  it.each([
    ["forProfit", "nonprofit", BUSINESS, NONPROFIT],
    ["nonprofit", "forProfit", NONPROFIT, BUSINESS],
  ])(
    "opens a draft with %s before %s with the first alone",
    async (first, second, kept, dropped) => {
      openDraft({ selectedOrganizationTypeIds: [first, "collective", second] });
      expect(main(kept)).toBeChecked();
      expect(isTicked(dropped)).toBe(false);
      expect(isGray(dropped)).toBe(true);
      expect(isTickedBelow("Collective")).toBe(true);

      await userEvent.click(below("DAO"));
      expect(savedKinds()).toEqual([first, "dao", "collective"]);
    },
  );

  it("keeps both in a finished Rule until its kind is changed", async () => {
    openDraft({
      editingPublishedRuleId: "rule-1",
      selectedOrganizationTypeIds: ["forProfit", "nonprofit"],
    });
    expect(main(BUSINESS)).toBeChecked();
    expect(isTickedBelow(NONPROFIT)).toBe(true);
    expect(isGray(NONPROFIT)).toBe(false);

    await userEvent.click(below("Collective"));
    await userEvent.click(main(BUSINESS));
    expect(main(BUSINESS)).toBeChecked();
    expect(isTickedBelow(NONPROFIT)).toBe(true);

    await userEvent.click(main(NONPROFIT));
    expect(isTicked(BUSINESS)).toBe(false);
    expect(isGray(BUSINESS)).toBe(true);
  });
});
