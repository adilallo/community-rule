import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAfterMotion } from "../../../app/hooks";
import { mockReducedMotion } from "../../utils/reducedMotion";

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useAfterMotion", () => {
  it("runs only the last of two calls", () => {
    const { result } = renderHook(() => useAfterMotion());
    const first = vi.fn();
    const second = vi.fn();
    result.current("wait", first);
    vi.advanceTimersByTime(60);
    result.current("wait", second);
    vi.advanceTimersByTime(60);
    expect(second).not.toHaveBeenCalled();
    vi.advanceTimersByTime(40);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("drops the call when the component leaves", () => {
    const { result, unmount } = renderHook(() => useAfterMotion());
    const callback = vi.fn();
    result.current("wait", callback);
    unmount();
    vi.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
  });

  it("runs at once with reduced motion", () => {
    mockReducedMotion(true);
    const { result } = renderHook(() => useAfterMotion());
    const callback = vi.fn();
    result.current("wait", callback);
    expect(callback).toHaveBeenCalledOnce();
  });
});
