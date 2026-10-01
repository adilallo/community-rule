import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { CommunityStructureSelectScreen } from "../../app/(app)/create/screens/select/CommunityStructureSelectScreen";

describe("CommunityStructureSelectScreen", () => {
  it("does not render dummy help icons", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(screen.getByText("Organization Type")).toBeInTheDocument();
    expect(screen.getByText("Scale")).toBeInTheDocument();
    expect(screen.getByText("Maturity")).toBeInTheDocument();
    expect(
      screen.getByText(/Choose tags that describe your community/i),
    ).toBeInTheDocument();
    expect(screen.queryByAltText("Help")).not.toBeInTheDocument();
  });

  it("gives structure chips Select/Deselect accessible names", () => {
    renderWithProviders(<CommunityStructureSelectScreen />);

    expect(
      screen.getByRole("button", { name: "Select Worker cooperative" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select Local" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select Early stage" }),
    ).toBeInTheDocument();
  });
});
