import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { CommunityStructureSelectScreen } from "../../app/(app)/create/screens/select/CommunityStructureSelectScreen";

describe("CommunityStructureSelectScreen", () => {
  it("does not render dummy help icons", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(
      screen.getByText("What kind of community are you, mainly?"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Anything else that fits?").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Where you work").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("How long your community has existed").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/Your answers decide which agreements we show first/i),
    ).toBeInTheDocument();
    expect(screen.queryByAltText("Help")).not.toBeInTheDocument();
    expect(screen.getAllByText("Pick one").length).toBeGreaterThanOrEqual(2);
  });

  it("gives structure chips Select/Deselect accessible names", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(
      screen.getByRole("radio", { name: "Select Worker co-op" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select Worker co-op" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select Local" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Select Just starting" }),
    ).toBeInTheDocument();
  });

  it("names each chip group by its question and says Pick one for single answers", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(
      screen.getByRole("radiogroup", {
        name: "What kind of community are you, mainly? Pick one",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Anything else that fits?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Where you work" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", {
        name: "How long your community has existed. Pick one",
      }),
    ).toBeInTheDocument();
  });

  it("names kind add chips by what they add", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(
      screen.getByRole("button", { name: "Add your own: What kind of community are you, mainly?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add your own: Anything else that fits?" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add option" }),
    ).not.toBeInTheDocument();
  });

  it("offers Tenant union or housing, Collective, and Other on the main kind list", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);
    expect(
      screen.getByRole("radio", { name: "Select Tenant union or housing" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Select Collective" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Select Other" }),
    ).toBeInTheDocument();
  });
});
