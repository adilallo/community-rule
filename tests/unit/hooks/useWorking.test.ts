import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useWorking } from "../../../app/hooks";

function request() {
  let finish = () => {};
  const action = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  return { action, finish: () => finish() };
}

describe("useWorking", () => {
  it("works until the request is over", async () => {
    const { result } = renderHook(() => useWorking());
    const { action, finish } = request();
    expect(result.current[0]).toBe(false);

    await act(async () => result.current[1](action));
    expect(result.current[0]).toBe(true);

    await act(async () => finish());
    expect(result.current[0]).toBe(false);
  });

  it("ignores a second run while it works", async () => {
    const { result } = renderHook(() => useWorking());
    const { action, finish } = request();
    await act(async () => result.current[1](action));
    const second = vi.fn();
    await act(async () => result.current[1](second));
    expect(second).not.toHaveBeenCalled();
    await act(async () => finish());
  });

  it("is ready again when Back brings the page from the browser's memory", async () => {
    const { result } = renderHook(() => useWorking());
    const { action, finish } = request();
    await act(async () => result.current[1](action));

    const back = new Event("pageshow") as Event & { persisted: boolean };
    back.persisted = true;
    act(() => {
      window.dispatchEvent(back);
    });
    expect(result.current[0]).toBe(false);

    const again = request();
    await act(async () => result.current[1](again.action));
    expect(again.action).toHaveBeenCalledOnce();
    expect(result.current[0]).toBe(true);
    await act(async () => {
      finish();
      again.finish();
    });
  });
});
