import { useState } from "react";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { axe } from "jest-axe";
import { renderWithProviders as render } from "../utils/test-utils";
import ConsensusLevelPicker, {
  type ConsensusLevelPickerProps,
} from "../../app/(app)/create/components/ConsensusLevelPicker";
import {
  ARC_RADIUS,
  pointOnArc,
} from "../../app/(app)/create/components/ConsensusLevelPicker/consensusArc";
import { arcPosition } from "../../lib/create/consensusShare";
import { mockReducedMotion } from "../utils/reducedMotion";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.consensusPicker;

function setup(props: Partial<ConsensusLevelPickerProps> = {}) {
  const onChange = vi.fn<(_level: number) => void>();
  function Held() {
    const [level, setLevel] = useState(props.level);
    return (
      <ConsensusLevelPicker
        {...props}
        level={level}
        onChange={(next) => {
          onChange(next);
          setLevel(next);
        }}
      />
    );
  }
  const view = render(<Held />);
  return { onChange, ...view };
}

const slider = () => screen.getByRole("slider", { name: "Consensus level" });
const field = () => screen.getByRole<HTMLInputElement>("textbox");
const arc = () => screen.getByTestId("consensus-arc");
const press = (key: string) => fireEvent.keyDown(slider(), { key });
const typeLevel = async (text: string) => {
  await userEvent.clear(field());
  await userEvent.type(field(), text);
};
/** jsdom drops the place and button of a pointer event, so a mouse one stands in. */
const pointer = (target: Element, type: string, level: number) => {
  const { x, y } = pointOnArc(arcPosition(level), ARC_RADIUS);
  fireEvent(
    target,
    new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }),
  );
};

describe("ConsensusLevelPicker", () => {
  describe("where it starts", () => {
    it.each([
      [undefined, 75, "Three quarters agree, 9 of 12 say yes", "75"],
      [51, 51, "More than half agree, 7 of 12 say yes", "51"],
      [67, 67, "Two thirds agree, 8 of 12 say yes", "67"],
      [72, 72, "72 percent agree, 9 of 12 say yes", "72"],
      [100, 100, "Everyone who votes agrees, 12 of 12 say yes", "100"],
      [0, 0, "No number set", ""],
    ])("a card at %s reads %i, “%s”", (level, now, text, number) => {
      const { onChange } = setup({ level });
      expect(slider()).toHaveAttribute("aria-valuenow", String(now));
      expect(slider()).toHaveAttribute("aria-valuetext", text);
      expect(field()).toHaveValue(number);
      expect(onChange).not.toHaveBeenCalled();
    });

    it("shows half or less, which an older card can hold, as no number", () => {
      setup({ level: 40 });
      expect(slider()).toHaveAttribute("aria-valuetext", "No number set");
      expect(field()).toHaveValue("");
    });

    it("says how many yes votes pass a proposal and how many no votes stop it", () => {
      setup({ level: 67 });
      expect(
        screen.getByText(
          "If 12 vote yes or no, 8 must say yes. 5 no votes stop it.",
          { selector: "p" },
        ),
      ).toBeInTheDocument();
    });

    it("counts objections where silence is a yes", () => {
      setup({ level: 67, silenceCountsAsYes: true });
      expect(slider()).toHaveAttribute(
        "aria-valuetext",
        "Two thirds agree, 8 of 12 yes or silent",
      );
      expect(
        screen.getByText(
          "If 12 are asked, 5 objections stop it. Saying nothing counts as a yes.",
          { selector: "p" },
        ),
      ).toBeInTheDocument();
      expect(field()).toHaveAccessibleName(
        "How many of us have to agree? percent of the members we ask",
      );
    });

    it("counts with the size of the group", () => {
      setup({ level: 67, people: 30 });
      expect(slider()).toHaveAttribute(
        "aria-valuetext",
        "Two thirds agree, 20 of 30 say yes",
      );
    });
  });

  describe("keys", () => {
    it.each([
      [72, "ArrowRight", 75],
      [72, "ArrowUp", 75],
      [72, "ArrowLeft", 70],
      [72, "ArrowDown", 70],
      [72, "PageUp", 75],
      [72, "PageDown", 67],
      [72, "Home", 51],
      [72, "End", 100],
      [0, "ArrowRight", 51],
      [0, "End", 100],
    ])("from %i, %s goes to %i", (level, key, next) => {
      const { onChange } = setup({ level });
      press(key);
      expect(onChange).toHaveBeenLastCalledWith(next);
      expect(field()).toHaveValue(String(next));
    });

    it("has eleven stops from more than half to everyone", () => {
      const { onChange } = setup({ level: 51 });
      for (let step = 0; step < 12; step += 1) press("ArrowRight");
      expect(onChange.mock.calls.map(([level]) => level)).toEqual([
        55, 60, 67, 70, 75, 80, 85, 90, 95, 100,
      ]);
    });

    it("saves nothing when the picker cannot go further", () => {
      const { onChange } = setup({ level: 100 });
      press("ArrowRight");
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("pressing and dragging", () => {
    it("goes to the stop nearest to a press on the arc", () => {
      const { onChange } = setup();
      pointer(arc(), "pointerdown", 84);
      expect(onChange).toHaveBeenLastCalledWith(85);
      expect(slider()).toHaveFocus();
    });

    it("follows a drag until it is let go, and keeps 72 when only held", () => {
      const { onChange } = setup({ level: 72 });
      pointer(slider(), "pointerdown", 72);
      expect(onChange).not.toHaveBeenCalled();
      pointer(slider(), "pointermove", 90);
      expect(slider()).toHaveAttribute("aria-valuenow", "90");
      expect(field()).toHaveValue("90");
      pointer(slider(), "pointermove", 51);
      expect(slider()).toHaveAttribute("aria-valuenow", "51");
      pointer(slider(), "pointerup", 51);
      pointer(slider(), "pointermove", 100);
      expect(slider()).toHaveAttribute("aria-valuenow", "51");
    });

    it("does not let a touch on the arc scroll the page", () => {
      setup();
      for (const target of [arc(), slider()]) {
        const touch = new Event("touchstart", {
          bubbles: true,
          cancelable: true,
        });
        target.dispatchEvent(touch);
        expect(touch.defaultPrevented).toBe(true);
      }
    });

    it.each([
      ["Over half", 51],
      ["2/3", 67],
      ["3/4", 75],
      ["Everyone", 100],
    ])("goes to %s when its label is pressed", (label, level) => {
      setup({ level: 60 });
      fireEvent.click(screen.getByText(label));
      expect(slider()).toHaveAttribute("aria-valuenow", String(level));
      expect(slider()).toHaveFocus();
    });
  });

  describe("the number", () => {
    it("moves the handle to its true place, also between two stops", async () => {
      const { onChange } = setup();
      await typeLevel("72");
      expect(onChange).toHaveBeenLastCalledWith(72);
      expect(slider()).toHaveAttribute("aria-valuenow", "72");
      const { x } = pointOnArc(0.72, ARC_RADIUS);
      expect(parseFloat(slider().style.left)).toBeCloseTo((x / 344) * 100, 1);
    });

    it.each(["50", "7", "0", "101", "7.5", "ab"])(
      "leaves the handle for “%s” and brings the last good number back",
      async (text) => {
        const { onChange } = setup({ level: 67 });
        await typeLevel(text);
        expect(field()).toHaveValue(text);
        expect(slider()).toHaveAttribute("aria-valuenow", "67");
        await userEvent.tab();
        expect(field()).toHaveValue("67");
        expect(onChange).not.toHaveBeenCalled();
      },
    );

    it("goes back to the last number when a card that needs one is emptied", async () => {
      const { onChange } = setup({ level: 67 });
      await userEvent.clear(field());
      await userEvent.tab();
      expect(field()).toHaveValue("67");
      expect(onChange).not.toHaveBeenCalled();
      expect(field()).toHaveAccessibleDescription(copy.field.range);
    });

    it("can be emptied again on a card that started with none", async () => {
      const { onChange } = setup({ level: 0 });
      expect(field()).toHaveAccessibleDescription(copy.field.rangeOrEmpty);
      await typeLevel("80");
      expect(onChange).toHaveBeenLastCalledWith(80);
      await userEvent.clear(field());
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(0);
      expect(field()).toHaveValue("");
      expect(slider()).toHaveAttribute("aria-valuetext", "No number set");
    });

    it("can be emptied when the library card has no number, though this one has", async () => {
      const { onChange } = setup({ level: 80, canBeEmpty: true });
      await userEvent.clear(field());
      expect(slider()).toHaveAttribute("aria-valuenow", "80");
      await userEvent.tab();
      expect(onChange.mock.calls).toEqual([[0]]);
    });

    it("keeps the arc, title and sentence through an empty field and one digit", async () => {
      const { onChange } = setup({ level: 80, canBeEmpty: true });
      const showsEighty = () => {
        expect(slider()).toHaveAttribute(
          "aria-valuetext",
          "80 percent agree, 10 of 12 say yes",
        );
        expect(screen.getByText("80 percent agree")).toBeInTheDocument();
        expect(screen.getByText("10 of 12")).toBeInTheDocument();
        expect(field()).toHaveAccessibleDescription(copy.field.rangeOrEmpty);
        expect(field()).not.toHaveAttribute("aria-invalid", "true");
      };
      await userEvent.clear(field());
      showsEighty();
      await userEvent.type(field(), "6");
      showsEighty();
      await userEvent.tab();
      expect(field()).toHaveValue("80");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("keeps the number when the handle is taken hold of from an empty field", async () => {
      const { onChange } = setup({ level: 80, canBeEmpty: true });
      await userEvent.clear(field());
      pointer(slider(), "pointerdown", 80);
      expect(slider()).toHaveFocus();
      expect(field()).toHaveValue("80");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("asks for a number keyboard and reads the words beside the field", () => {
      setup();
      expect(field()).toHaveAttribute("inputmode", "numeric");
      expect(field()).toHaveAccessibleName(
        "How many of us have to agree? percent of the members who vote",
      );
    });
  });

  describe("how the handle gets there", () => {
    const placeFor = (level: number) =>
      (pointOnArc(arcPosition(level), ARC_RADIUS).x / 344) * 100;
    const place = () => parseFloat(slider().style.left);
    const fadingSeats = () =>
      document.querySelectorAll("circle.motion-change").length;

    beforeEach(() => mockReducedMotion(false));
    afterEach(() => mockReducedMotion(true));

    it("travels along the arc after a press on a label, while the words change at once", async () => {
      setup({ level: 51 });
      const places: number[] = [];
      const watcher = new MutationObserver(() => places.push(place()));
      watcher.observe(slider(), { attributeFilter: ["style"] });
      fireEvent.click(screen.getByText("Everyone"));
      expect(place()).toBeCloseTo(placeFor(51), 1);
      expect(slider()).toHaveAttribute("aria-valuenow", "100");
      expect(screen.getByText("12 of 12")).toBeInTheDocument();
      await waitFor(() => expect(place()).toBeCloseTo(placeFor(100), 1));
      watcher.disconnect();
      expect(places.length).toBeGreaterThan(2);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    });

    it("goes on from where it is when another label is pressed", async () => {
      setup({ level: 51 });
      fireEvent.click(screen.getByText("Everyone"));
      await waitFor(() => expect(place()).toBeGreaterThan(placeFor(60)));
      const between = place();
      expect(between).toBeLessThan(placeFor(100));
      fireEvent.click(screen.getByText("Over half"));
      expect(place()).toBeCloseTo(between, 1);
      await waitFor(() => expect(place()).toBeCloseTo(placeFor(51), 1));
    });

    it("jumps there with reduced motion", () => {
      mockReducedMotion(true);
      setup({ level: 51 });
      fireEvent.click(screen.getByText("Everyone"));
      expect(place()).toBeCloseTo(placeFor(100), 1);
    });

    it("is under the finger at once, also when it was still traveling", () => {
      setup({ level: 51 });
      fireEvent.click(screen.getByText("Everyone"));
      pointer(arc(), "pointerdown", 67);
      expect(place()).toBeCloseTo(placeFor(67), 1);
      pointer(arc(), "pointermove", 80);
      expect(place()).toBeCloseTo(placeFor(80), 1);
      expect(fadingSeats()).toBe(0);
      pointer(arc(), "pointerup", 80);
      expect(fadingSeats()).toBe(12);
    });

    it("is at a typed number and at an arrow key's stop at once", async () => {
      setup({ level: 51 });
      await typeLevel("90");
      expect(place()).toBeCloseTo(placeFor(90), 1);
      press("End");
      expect(place()).toBeCloseTo(placeFor(100), 1);
      expect(fadingSeats()).toBe(12);
    });
  });

  it("is one slider and one field to a screen reader", async () => {
    const { container } = setup();
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    // The tip beside the question.
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect((await axe(container)).violations).toEqual([]);
  });
});
