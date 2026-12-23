import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import {
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import RuleDetailError from "../../app/(marketing)/rules/[id]/error";

describe("Rule page error screen", () => {
  it("says something went wrong without calling the Rule missing", () => {
    render(<RuleDetailError />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong on our end. Try again later.",
    );
    expect(document.title).toBe(
      "Something went wrong on our end. Try again later.",
    );
    expect(screen.queryByText(/not found/i)).not.toBeInTheDocument();
  });
});
