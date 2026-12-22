import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CreateFlowScreenView } from "../../app/(app)/create/screens/CreateFlowScreenView";
import { renderWithProviders as render, screen } from "../utils/test-utils";

describe("CreateFlowScreenView", () => {
  it("keeps only the current step in the DOM", () => {
    render(<CreateFlowScreenView screenId="community-structure" />);

    expect(
      screen.getByText("What kind of community are you, mainly?"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Choose up to six core values"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Select Accessibility" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: "How does your group decide, for small things and for big ones?",
      }),
    ).not.toBeInTheDocument();
    expect(document.querySelector("main")).not.toBeInTheDocument();
  });
});
