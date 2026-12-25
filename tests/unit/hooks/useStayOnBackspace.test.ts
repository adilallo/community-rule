import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useStayOnBackspace } from "../../../app/hooks";

/** `false` when the browser's own action was stopped. */
const press = (html: string, key = "Backspace") => {
  document.body.innerHTML = html;
  return fireEvent.keyDown(document.body.firstElementChild!, { key });
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useStayOnBackspace", () => {
  it.each([
    "<input readonly>",
    "<textarea readonly></textarea>",
    "<button></button>",
    "<select></select>",
    '<input type="checkbox">',
  ])("stops Backspace on %s", (html) => {
    renderHook(() => useStayOnBackspace(true));
    expect(press(html)).toBe(false);
  });

  it.each(["<input>", '<input type="email">', "<textarea></textarea>"])(
    "leaves Backspace alone in %s",
    (html) => {
      renderHook(() => useStayOnBackspace(true));
      expect(press(html)).toBe(true);
    },
  );

  it("leaves other keys alone, and Backspace when nothing is being sent", () => {
    const { rerender } = renderHook(
      ({ active }) => useStayOnBackspace(active),
      { initialProps: { active: true } },
    );
    expect(press("<button></button>", "Tab")).toBe(true);
    rerender({ active: false });
    expect(press("<button></button>")).toBe(true);
  });
});
