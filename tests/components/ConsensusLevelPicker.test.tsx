import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { axe } from "jest-axe";
import { renderWithProviders as render } from "../utils/test-utils";
import ConsensusLevelPicker, {
  type ConsensusLevelPickerProps,
  type ConsensusValue,
} from "../../app/(app)/create/components/ConsensusLevelPicker";
import { pointOnArc } from "../../app/(app)/create/components/ConsensusLevelPicker/consensusArc";
import { arcPosition } from "../../lib/create/consensusShare";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.consensusPicker;

function setup(props: Partial<ConsensusLevelPickerProps> = {}) {
  const onChange = vi.fn<(_value: ConsensusValue) => void>();
  function Held() {
    const [value, setValue] = useState({
      level: props.level,
      words: props.words,
    });
    return (
      <ConsensusLevelPicker
        {...props}
        level={value.level}
        words={value.words}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  const view = render(<Held />);
  return { onChange, ...view };
}

const slider = () => screen.getByRole("slider", { name: "Consensus level" });
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const arc = () => screen.getByTestId("consensus-arc");
const press = (key: string) => fireEvent.keyDown(slider(), { key });
/** jsdom drops the place and button of a pointer event, so a mouse one stands in. */
const pointer = (target: Element, type: string, level: number) => {
  const { x, y } = pointOnArc(arcPosition(level), 96);
  fireEvent(
    target,
    new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }),
  );
};
/** jsdom's files cannot be read, so each one brings its own bytes. */
const file = (content: string | Uint8Array, name = "words.txt") => {
  const bytes =
    typeof content === "string" ? new TextEncoder().encode(content) : content;
  return Object.assign(new File([bytes as BlobPart], name), {
    arrayBuffer: async () => bytes,
  });
};
const choose = (chosen: File) =>
  fireEvent.change(screen.getByTestId("consensus-file"), {
    target: { files: [chosen] },
  });

describe("ConsensusLevelPicker", () => {
  describe("where it starts", () => {
    it.each([
      [undefined, 75, "Three quarters, 9 of 12 vote yes"],
      [51, 51, "More than half, 7 of 12 vote yes"],
      [67, 67, "Two thirds, 8 of 12 vote yes"],
      [72, 72, "72 percent, 9 of 12 vote yes"],
      [100, 100, "Everyone, 12 of 12 vote yes"],
      [0, 0, "No set share"],
    ])("a card at %s reads %i, “%s”", (level, now, text) => {
      const { onChange } = setup({ level });
      expect(slider()).toHaveAttribute("aria-valuenow", String(now));
      expect(slider()).toHaveAttribute("aria-valuetext", text);
      expect(onChange).not.toHaveBeenCalled();
    });

    it("writes the sentence of the level when the card has none", () => {
      setup();
      expect(box()).toHaveValue(
        "At least three quarters of the active members who vote",
      );
    });

    it("counts objections where silence is a yes", () => {
      setup({ level: 0, silenceCountsAsYes: true });
      expect(slider()).toHaveAttribute(
        "aria-valuetext",
        "Everyone, 1 objection stops it",
      );
      expect(box()).toHaveValue(
        "Every active member. Silence counts as consent.",
      );
      press("PageDown");
      expect(slider()).toHaveAttribute(
        "aria-valuetext",
        "Three quarters, 4 objections stop it",
      );
      expect(box()).toHaveValue(
        "At least three quarters of active members. Silence counts as consent.",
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
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ level: next }),
      );
    });

    it("has eleven stops from more than half to everyone", () => {
      const { onChange } = setup({ level: 51 });
      for (let step = 0; step < 12; step += 1) press("ArrowRight");
      expect(onChange.mock.calls.map(([value]) => value.level)).toEqual([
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
      expect(onChange).toHaveBeenLastCalledWith({
        level: 85,
        words: "At least 85 percent of the active members who vote",
      });
      expect(slider()).toHaveFocus();
    });

    it("follows a drag until it is let go", () => {
      const { onChange } = setup({ level: 72 });
      pointer(slider(), "pointerdown", 72);
      expect(onChange).not.toHaveBeenCalled();
      pointer(slider(), "pointermove", 90);
      expect(slider()).toHaveAttribute("aria-valuenow", "90");
      pointer(slider(), "pointermove", 51);
      expect(slider()).toHaveAttribute("aria-valuenow", "51");
      pointer(slider(), "pointerup", 51);
      pointer(slider(), "pointermove", 100);
      expect(slider()).toHaveAttribute("aria-valuenow", "51");
    });

    it("holds the box and the line still during a drag", () => {
      setup({ level: 75, words: "We talk until it feels right." });
      Object.defineProperty(box(), "offsetHeight", { value: 90 });
      pointer(arc(), "pointerdown", 85);
      expect(box()).toHaveStyle({ minHeight: "90px", maxHeight: "90px" });
      expect(screen.getByText(copy.noShareFound)).toBeInTheDocument();
      pointer(arc(), "pointerup", 85);
      expect(box().style.maxHeight).toBe("");
      expect(screen.queryByText(copy.noShareFound)).not.toBeInTheDocument();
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
      ["More than half", 51],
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

  describe("the words", () => {
    it("changes only the share, and gives the first words back", () => {
      const words = "At least 72 percent of us, counted by hand.";
      setup({ level: 72, words });
      press("End");
      expect(box()).toHaveValue("All of us, counted by hand.");
      press("Home");
      expect(box()).toHaveValue("More than half of us, counted by hand.");
      press("PageUp");
      expect(box()).toHaveValue("At least two thirds of us, counted by hand.");
    });

    it("moves to the first share a person types, and keeps their words", async () => {
      const { onChange } = setup();
      await userEvent.clear(box());
      await userEvent.type(box(), "72 percent of us, or half by post");
      expect(onChange).toHaveBeenLastCalledWith({
        level: 72,
        words: "72 percent of us, or half by post",
      });
      expect(slider()).toHaveAttribute("aria-valuenow", "72");
    });

    it.each([
      ["We talk it over", copy.noShareFound],
      ["Half of us", copy.shareTooLow],
    ])("stays where it is for “%s” and says why", (words, line) => {
      const { onChange } = setup({ level: 67 });
      fireEvent.change(box(), { target: { value: words } });
      expect(onChange).toHaveBeenLastCalledWith({ level: 67, words });
      expect(screen.getByText(line)).toHaveAttribute("role", "status");
      expect(box()).toHaveAccessibleDescription(line);
    });

    it("does not give a card a level for words without one", () => {
      const { onChange } = setup();
      fireEvent.change(box(), { target: { value: "We talk it over" } });
      expect(onChange).toHaveBeenLastCalledWith({
        level: undefined,
        words: "We talk it over",
      });
    });

    it("goes back to no set share when a person writes it", () => {
      const { onChange } = setup({ level: 75 });
      fireEvent.change(box(), { target: { value: "No set share" } });
      expect(onChange).toHaveBeenLastCalledWith({
        level: 0,
        words: "No set share",
      });
    });
  });

  describe("upload", () => {
    it.each(["words.txt", "words.md", "Words.MARKDOWN"])(
      "puts the words of %s in the box, and takes them out again",
      async (name) => {
        const { onChange } = setup({ level: 67, words: "Two thirds of us" });
        choose(file("At least 80 percent of us\r\nby show of hands\n", name));
        await waitFor(() =>
          expect(box()).toHaveValue(
            "At least 80 percent of us\nby show of hands",
          ),
        );
        expect(slider()).toHaveAttribute("aria-valuenow", "80");
        expect(
          screen.getByText(`The words from ${name} are in the box.`),
        ).toBeInTheDocument();

        press("End");
        await userEvent.click(
          screen.getByRole("button", { name: "Undo upload" }),
        );
        expect(onChange).toHaveBeenLastCalledWith({
          level: 67,
          words: "Two thirds of us",
        });
        expect(box()).toHaveFocus();
        expect(
          screen.queryByRole("button", { name: "Undo upload" }),
        ).not.toBeInTheDocument();
      },
    );

    it.each([
      ["another kind of file", file("a", "a.pdf"), copy.upload.wrongType],
      [
        "a file over 200 KB",
        file("a".repeat(200 * 1024 + 1)),
        copy.upload.tooLarge,
      ],
      ["an empty file", file(" \n"), copy.upload.empty],
      [
        "a file that is not text",
        file(new Uint8Array([0xff, 0xfe, 0x41, 0x00])),
        copy.upload.unreadable,
      ],
      ["a file with a zero byte", file("a\0b"), copy.upload.unreadable],
    ])("refuses %s and keeps the words", async (_name, chosen, line) => {
      const { onChange } = setup();
      choose(chosen);
      expect(await screen.findByText(line)).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("says so when it keeps only the first 8,000 characters", async () => {
      setup();
      choose(file("a".repeat(8001)));
      expect(
        await screen.findByText(/We kept the first 8,000 characters\./),
      ).toBeInTheDocument();
      expect(box().value).toHaveLength(8000);
    });
  });

  it("is one slider and one box to a screen reader", async () => {
    const { container } = setup();
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect((await axe(container)).violations).toEqual([]);
  });
});
