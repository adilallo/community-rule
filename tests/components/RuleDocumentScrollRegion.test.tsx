import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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

  describe("keys pressed before anything in the Rule has focus", () => {
    const setup = (Around: "main" | "div" = "main") => {
      render(
        <Around tabIndex={-1} role={Around === "div" ? "dialog" : undefined}>
          <button type="button">Share</button>
          <RuleDocumentScrollRegion label="Garden coop’s Rule">
            <a href="#values">Values</a>
          </RuleDocumentScrollRegion>
        </Around>,
      );
      const region = screen.getByRole("region", { name: "Garden coop’s Rule" });
      region.style.overflowY = "auto";
      Object.defineProperty(region, "clientHeight", { value: 800 });
      Object.defineProperty(region, "scrollHeight", { value: 4000 });
      region.scrollBy = vi.fn() as typeof region.scrollBy;
      return region;
    };

    it.each([
      [{ key: "PageDown" }, 700],
      [{ key: "PageUp" }, -700],
      [{ key: " " }, 700],
      [{ key: " ", shiftKey: true }, -700],
      [{ key: "ArrowDown" }, 40],
      [{ key: "End" }, 4000],
      [{ key: "Home" }, -4000],
    ])("%o scrolls the Rule", (init, top) => {
      const region = setup();
      expect(fireEvent.keyDown(document.body, init)).toBe(false);
      expect(region.scrollBy).toHaveBeenCalledWith({ top });
      expect(region).not.toHaveFocus();
    });

    it("scrolls after skip-to-content too", () => {
      const region = setup();
      screen.getByRole("main").focus();
      fireEvent.keyDown(screen.getByRole("main"), { key: "PageDown" });
      expect(region.scrollBy).toHaveBeenCalledOnce();
    });

    it("scrolls from a header button, where a closed dialog leaves focus", () => {
      const region = setup();
      const share = screen.getByRole("button", { name: "Share" });
      share.focus();
      expect(fireEvent.keyDown(share, { key: "PageDown" })).toBe(false);
      expect(region.scrollBy).toHaveBeenCalledWith({ top: 700 });
    });

    it("scrolls a Rule that is itself a dialog", () => {
      const region = setup("div");
      const share = screen.getByRole("button", { name: "Share" });
      share.focus();
      expect(fireEvent.keyDown(share, { key: "End" })).toBe(false);
      expect(region.scrollBy).toHaveBeenCalledWith({ top: 4000 });
    });

    it.each(["dialog", "menu", "listbox"])(
      "leaves the keys to an open %s",
      (role) => {
        const region = setup();
        const share = screen.getByRole("button", { name: "Share" });
        share.parentElement!.insertAdjacentHTML(
          "afterbegin",
          `<div role="${role}"><button>Inside</button></div>`,
        );
        const inside = screen.getByText("Inside");
        inside.focus();
        expect(fireEvent.keyDown(inside, { key: "End" })).toBe(true);
        expect(region.scrollBy).not.toHaveBeenCalled();
      },
    );

    it("leaves other keys, shortcuts and a focused control alone", () => {
      const region = setup();
      fireEvent.keyDown(document.body, { key: "a" });
      fireEvent.keyDown(document.body, { key: "ArrowDown", metaKey: true });
      const share = screen.getByRole("button", { name: "Share" });
      share.focus();
      expect(fireEvent.keyDown(share, { key: " " })).toBe(true);
      region.focus();
      expect(fireEvent.keyDown(region, { key: "PageDown" })).toBe(true);
      expect(region.scrollBy).not.toHaveBeenCalled();
    });
  });
});
