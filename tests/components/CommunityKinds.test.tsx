import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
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
    await userEvent.click(group.getByRole("radio", { name: `Select ${first}` }));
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
