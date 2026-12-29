import { act, renderHook } from "@testing-library/react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useShownAfterDialog } from "../../../app/(app)/create/hooks/useShownAfterDialog";
import { mockReducedMotion } from "../../utils/reducedMotion";

const setup = () =>
  renderHook(
    ({ value, isOpen }) => useShownAfterDialog(value, isOpen),
    { initialProps: { value: "old", isOpen: false } },
  );
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("useShownAfterDialog", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    mockReducedMotion(true);
  });

  it("shows the new value a moment after the dialog closes", () => {
    const { result, rerender } = setup();
    rerender({ value: "old", isOpen: true });
    rerender({ value: "new", isOpen: false });
    wait(99);
    expect(result.current).toBe("old");
    wait(1);
    expect(result.current).toBe("new");
  });

  it("follows changes at once while no dialog is open", () => {
    const { result, rerender } = setup();
    rerender({ value: "new", isOpen: false });
    expect(result.current).toBe("new");
  });

  it("holds again when another dialog opens before the moment is over", () => {
    const { result, rerender } = setup();
    rerender({ value: "old", isOpen: true });
    rerender({ value: "new", isOpen: false });
    wait(50);
    rerender({ value: "new", isOpen: true });
    rerender({ value: "newer", isOpen: true });
    wait(1000);
    expect(result.current).toBe("new");
    rerender({ value: "newer", isOpen: false });
    wait(100);
    expect(result.current).toBe("newer");
  });

  // React draws a click before updates that still wait, which `rerender` alone
  // does not.
  it.each(["first", "second"])(
    "holds for the %s dialog when it opens after the wait",
    (dialog) => {
      const { result, rerender } = setup();
      const click = (value: string, isOpen: boolean) =>
        act(() => flushSync(() => rerender({ value, isOpen })));
      wait(1000);
      if (dialog === "second") {
        click("older", true);
        click("old", false);
        wait(1000);
      }
      click("old", true);
      click("new", false);
      expect(result.current).toBe("old");
      wait(100);
      expect(result.current).toBe("new");
    },
  );

  it("shows it with the closing dialog when motion is reduced", () => {
    mockReducedMotion(true);
    const { result, rerender } = setup();
    rerender({ value: "old", isOpen: true });
    rerender({ value: "new", isOpen: false });
    expect(result.current).toBe("new");
  });
});
