import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { axe } from "jest-axe";
import { renderWithProviders as render } from "../utils/test-utils";
import HelpTip from "../../app/components/controls/HelpTip";
import messages from "../../messages/en/index";

const TIP = "This is the share of members who have to agree.";

function setup() {
  return render(
    <div>
      <HelpTip name="Consensus level" tip={TIP}>
        <label htmlFor="field">Consensus level</label>
      </HelpTip>
      <input id="field" />
    </div>,
  );
}

const icon = () =>
  screen.getByRole("button", { name: "About Consensus level" });
const tip = () => screen.getByText(TIP);
/** jsdom has no pointer type, and the tip tells a mouse from a touch by it. */
const pointer = (type: string, pointerType: string) =>
  Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType });

afterEach(() => vi.restoreAllMocks());

describe("HelpTip", () => {
  it("says the field's name and then the tip", async () => {
    const { container } = setup();
    expect(icon()).toHaveAccessibleDescription(TIP);
    expect(screen.getByLabelText("Consensus level")).toBeInTheDocument();
    expect(tip()).not.toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("opens on hover and stays while the pointer is on the tip", () => {
    setup();
    fireEvent(icon(), pointer("pointerover", "mouse"));
    expect(tip()).toBeVisible();

    fireEvent(
      icon(),
      Object.assign(
        new MouseEvent("pointerout", { bubbles: true, relatedTarget: tip() }),
        { pointerType: "mouse" },
      ),
    );
    expect(tip()).toBeVisible();

    fireEvent(
      tip(),
      Object.assign(
        new MouseEvent("pointerout", {
          bubbles: true,
          relatedTarget: document.body,
        }),
        { pointerType: "mouse" },
      ),
    );
    expect(tip()).not.toBeVisible();
  });

  it("opens on keyboard focus and closes when focus moves on", async () => {
    const user = userEvent.setup();
    setup();
    await user.tab();
    expect(icon()).toHaveFocus();
    expect(tip()).toBeVisible();
    await user.tab();
    expect(tip()).not.toBeVisible();
  });

  it("stays after a press until a second press", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(icon());
    await user.unhover(icon());
    expect(tip()).toBeVisible();
    await user.click(icon());
    expect(tip()).not.toBeVisible();
  });

  it("closes on a press elsewhere, not on a press inside the tip", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(icon());
    await user.click(tip());
    expect(tip()).toBeVisible();
    await user.click(document.body);
    expect(tip()).not.toBeVisible();
  });

  it("closes on Escape before the dialog hears the key", async () => {
    const user = userEvent.setup();
    const dialogKeys = vi.fn();
    document.addEventListener("keydown", dialogKeys);
    setup();
    await user.click(icon());
    await user.keyboard("{Escape}");
    expect(tip()).not.toBeVisible();
    expect(dialogKeys).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(dialogKeys).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", dialogKeys);
  });

  describe("placement", () => {
    const rect = (left: number, top: number, width: number, height: number) =>
      ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
      }) as DOMRect;

    async function open(iconRect: DOMRect, dialogRect: DOMRect) {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function (this: Element) {
          if (this.getAttribute("role") === "dialog") return dialogRect;
          if (this.getAttribute("role") === "tooltip") {
            return rect(
              0,
              0,
              parseFloat((this as HTMLElement).style.width),
              80,
            );
          }
          return iconRect;
        },
      );
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
        1024,
      );
      render(
        <div role="dialog" aria-label="Card">
          <HelpTip name="Consensus level" tip={TIP}>
            Consensus level
          </HelpTip>
        </div>,
      );
      await userEvent.click(icon());
      return tip().style;
    }

    it("is 280 wide and 10 under the icon", async () => {
      const style = await open(rect(500, 200, 16, 16), rect(232, 40, 560, 700));
      expect(style).toMatchObject({
        width: "280px",
        left: "368px",
        top: "226px",
      });
    });

    it("stays 12 inside the dialog", async () => {
      const style = await open(rect(260, 200, 16, 16), rect(232, 40, 560, 700));
      expect(style.left).toBe("244px");
    });

    it("shrinks in a dialog narrower than the tip and its margins", async () => {
      const style = await open(rect(100, 200, 16, 16), rect(0, 0, 290, 700));
      expect(style).toMatchObject({ width: "266px", left: "12px" });
    });

    it("opens above when there is no room below", async () => {
      const style = await open(rect(500, 720, 16, 16), rect(232, 40, 560, 720));
      expect(style.top).toBe("630px");
    });
  });
});

describe("tips for the parts of a card", () => {
  const { partHelp, ...decks } = messages.create.customRule;

  it.each([
    "communication",
    "membership",
    "decisionApproaches",
    "conflictManagement",
  ] as const)("has one for every part of a %s card", (deck) => {
    expect(Object.keys(partHelp[deck]).sort()).toEqual(
      Object.keys(decks[deck].sectionHeadings).sort(),
    );
  });
});
