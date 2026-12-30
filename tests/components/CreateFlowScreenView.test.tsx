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
      screen.queryByRole("heading", { name: /^Choose up to six/ }),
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

  it("drops the previous step when the screen id changes", () => {
    const { rerender } = render(
      <CreateFlowScreenView screenId="community-structure" />,
    );
    expect(
      screen.getByText("What kind of community are you, mainly?"),
    ).toBeInTheDocument();

    rerender(<CreateFlowScreenView screenId="community-name" />);

    expect(
      screen.queryByText("What kind of community are you, mainly?"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("What is your community called?"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("main")).toHaveLength(0);
  });

  it("does not leave home page mains or buttons in the tree after opening create", () => {
    const { rerender } = render(
      <main>
        <h1>CommunityRule</h1>
        <button type="button">Create rule</button>
      </main>,
    );
    expect(
      screen.getByRole("button", { name: "Create rule" }),
    ).toBeInTheDocument();

    rerender(<CreateFlowScreenView screenId="informational" />);

    expect(
      screen.queryByRole("button", { name: "Create rule" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "CommunityRule" }),
    ).not.toBeInTheDocument();
    expect(document.querySelector("main")).not.toBeInTheDocument();
    expect(
      document.querySelectorAll("main[hidden], main[aria-hidden='true']"),
    ).toHaveLength(0);
  });
});
