import { useLayoutEffect, type ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import { ConflictManagementScreen } from "../../app/(app)/create/screens/card/ConflictManagementScreen";
import { MembershipMethodsScreen } from "../../app/(app)/create/screens/card/MembershipMethodsScreen";
import { DecisionApproachesScreen } from "../../app/(app)/create/screens/right-rail/DecisionApproachesScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";

const ordering = vi.hoisted(() => ({ ready: true }));

vi.mock(
  "../../app/(app)/create/hooks/useMethodCardDeckOrdering",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("../../app/(app)/create/hooks/useMethodCardDeckOrdering")
      >();
    return {
      ...original,
      useMethodCardDeckOrdering: (
        ...args: Parameters<typeof original.useMethodCardDeckOrdering>
      ) => ({
        ...original.useMethodCardDeckOrdering(...args),
        recommendationsReady: ordering.ready,
      }),
    };
  },
);

const TEMPLATE: CreateFlowState = {
  pendingTemplateAction: { slug: "consensus", mode: "customize" },
};

function Deck({
  Screen,
  draft,
}: {
  Screen: ComponentType;
  draft: CreateFlowState;
}) {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(draft);
  }, [replaceState, draft]);
  return <Screen />;
}

function expectOnlyATitle() {
  const title = screen.getByRole("heading", { level: 1 });
  expect(title.parentElement?.textContent).toBe(title.textContent);
  expect(screen.queryByRole("button", { name: "add your own" })).toBeNull();
}

afterEach(() => {
  ordering.ready = true;
  sessionStorage.clear();
});

describe.each([
  ["communication", CommunicationMethodsScreen],
  ["membership", MembershipMethodsScreen],
  ["decisions", DecisionApproachesScreen],
  ["conflict", ConflictManagementScreen],
])("the %s deck", (_name, Screen) => {
  it.each([
    ["its own path", {}],
    ["a template", TEMPLATE],
  ])("has nothing under its title on %s", async (_path, draft) => {
    const user = userEvent.setup();
    render(<Deck Screen={Screen} draft={draft} />);
    expectOnlyATitle();
    const seeAll = screen.queryByRole("button", { name: /^See all/ });
    if (seeAll) await user.click(seeAll);
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expectOnlyATitle();
  });

  it("has nothing under its title while its agreements load", () => {
    ordering.ready = false;
    render(<Deck Screen={Screen} draft={{}} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expectOnlyATitle();
  });

  it("opens a new agreement of the community's own from Write one", async () => {
    const user = userEvent.setup();
    render(<Deck Screen={Screen} draft={{}} />);
    await user.click(screen.getByRole("button", { name: /^See all/ }));
    expect(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Write one" }));

    const dialog = within(await screen.findByRole("dialog"));
    expect(
      dialog.getByRole("heading", { name: "Your own agreement" }),
    ).toBeInTheDocument();
    expect(
      dialog.getByRole("textbox", { name: "Name this agreement" }),
    ).toHaveValue("");
  });
});
