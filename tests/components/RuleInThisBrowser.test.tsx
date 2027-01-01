import { describe, expect, it } from "vitest";
import { RuleInThisBrowser } from "../../app/(marketing)/_components/RuleInThisBrowser";
import { renderWithProviders, screen } from "../utils/test-utils";

describe("the finished Rule on Home", () => {
  it("names the community and opens its Rule, without announcing itself", () => {
    renderWithProviders(
      <RuleInThisBrowser
        rule={{ id: "r 1", title: "Oak Street Garden" }}
        description="Saved here."
        openLabel="Open your Rule"
      />,
    );
    expect(screen.getByText("Oak Street Garden")).toBeInTheDocument();
    expect(screen.getByText("Saved here.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open your Rule" }),
    ).toHaveAttribute("href", "/create/completed?ruleId=r+1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
