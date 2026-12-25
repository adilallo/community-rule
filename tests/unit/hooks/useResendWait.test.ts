import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useResendWait } from "../../../app/hooks/useResendWait";

describe("useResendWait", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("waits a minute from the last link", () => {
    const { result } = renderHook(() => useResendWait());
    expect(result.current.waiting).toBe(false);

    act(() => result.current.startWait());
    act(() => vi.advanceTimersByTime(40_000));
    expect(result.current.waiting).toBe(true);

    act(() => result.current.startWait());
    act(() => vi.advanceTimersByTime(40_000));
    expect(result.current.waiting).toBe(true);

    act(() => vi.advanceTimersByTime(20_000));
    expect(result.current.waiting).toBe(false);
  });
});
