import { describe, it, expect } from "vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { InformationalScreen } from "../../app/(app)/create/screens/informational/InformationalScreen";

describe("InformationalScreen", () => {
  it("renders without crashing", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByRole("heading", {
        name: "Write your community’s Rule",
      }),
    ).toBeInTheDocument();
  });

  it("renders lockup description", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByText(
        /you don’t need an account to write or finish it/i,
      ),
    ).toBeInTheDocument();
  });

  it("does not offer a workshop link until a destination exists", () => {
    render(<InformationalScreen />);
    expect(screen.queryByRole("link", { name: "workshop" })).not.toBeInTheDocument();
  });

  it("renders first numbered list item title", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByText("Tell us about your community"),
    ).toBeInTheDocument();
  });
});
