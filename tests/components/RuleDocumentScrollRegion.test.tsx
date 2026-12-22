import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { RuleDocumentScrollRegion } from "../../app/components/type/CommunityRule/RuleDocumentScrollRegion";

describe("RuleDocumentScrollRegion", () => {
  it("does not steal first focus from skip-to-content or the page title", () => {
    render(
      <>
        <a href="#main">Skip to content</a>
        <h1>Finished Rule</h1>
        <RuleDocumentScrollRegion label="Garden coop’s Rule">
          Rule body
        </RuleDocumentScrollRegion>
      </>,
    );
    const region = screen.getByRole("region", { name: "Garden coop’s Rule" });
    expect(region).not.toHaveAttribute("autofocus");
    expect(region).not.toHaveFocus();
    expect(screen.getByRole("link", { name: "Skip to content" })).not.toHaveFocus();
  });

  it("stays in the tab order so keyboard can scroll the Rule after a user action", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <RuleDocumentScrollRegion label="Garden coop’s Rule">
          Rule body
        </RuleDocumentScrollRegion>
      </>,
    );
    const region = screen.getByRole("region", { name: "Garden coop’s Rule" });
    expect(region).toHaveAttribute("tabindex", "0");
    await user.tab();
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
    await user.tab();
    expect(region).toHaveFocus();
  });
});
