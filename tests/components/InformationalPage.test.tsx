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

  it("says an account is not required, without a contraction", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByText(
        /you do not need an account to write or finish it/i,
      ),
    ).toBeInTheDocument();
  });

  it("lists what each of the three steps covers", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByText("Tell us about your community"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Start with its name, what kind of community it is, what it does and how big it is/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Look over your Rule. Then invite members to read it and finish.",
      ),
    ).toBeInTheDocument();
  });

  it("offers the workshop kit in a new tab", () => {
    render(<InformationalScreen />);
    expect(
      screen.getByText(
        /Rather write it together, in the room\? The workshop kit takes your community through the same questions over five short meetings/,
      ),
    ).toBeInTheDocument();
    const kitLink = screen.getByRole("link", {
      name: "Get the workshop kit, opens in a new tab",
    });
    expect(kitLink).toHaveAttribute("href", "/kit");
    expect(kitLink).toHaveAttribute("target", "_blank");
    expect(kitLink).toHaveTextContent("Get the workshop kit");
  });
});
