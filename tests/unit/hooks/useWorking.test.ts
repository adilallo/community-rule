import { act, renderHook } from "@testing-library/react";
import { startTransition } from "react";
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

    await act(async () => void result.current[1](action));
    expect(result.current[0]).toBe(true);

    await act(async () => finish());
    expect(result.current[0]).toBe(false);
  });

  it("ignores a second run while it works", async () => {
    const { result } = renderHook(() => useWorking());
    const { action, finish } = request();
    await act(async () => void result.current[1](action));
    const second = vi.fn();
    await act(async () => void result.current[1](second));
    expect(second).not.toHaveBeenCalled();
    await act(async () => finish());
  });

  it("is ready again when Back brings the page from the browser's memory", async () => {
    const { result } = renderHook(() => useWorking());
    const { action, finish } = request();
    await act(async () => void result.current[1](action));

    const back = new Event("pageshow") as Event & { persisted: boolean };
    back.persisted = true;
    act(() => {
      window.dispatchEvent(back);
    });
    expect(result.current[0]).toBe(false);

    const again = request();
    await act(async () => void result.current[1](again.action));
    expect(again.action).toHaveBeenCalledOnce();
    await act(async () => finish());
    expect(result.current[0]).toBe(true);
    await act(async () => again.finish());
    expect(result.current[0]).toBe(false);
  });

  it("does not wait for another button's request or page change", async () => {
    const failing = renderHook(() => useWorking()).result;
    const slow = renderHook(() => useWorking()).result;
    const short = request();
    const long = request();
    const page = request();
    await act(async () => {
      startTransition(page.action);
      void slow.current[1](long.action);
      void failing.current[1](short.action);
    });
    expect(failing.current[0]).toBe(true);

    await act(async () => short.finish());
    expect(failing.current[0]).toBe(false);
    expect(slow.current[0]).toBe(true);

    await act(async () => {
      long.finish();
      page.finish();
    });
    expect(slow.current[0]).toBe(false);
  });

  it("works from the request until the page it opens shows", async () => {
    const seen: boolean[] = [];
    const { result } = renderHook(() => {
      const hook = useWorking();
      seen.push(hook[0]);
      return hook;
    });
    const save = request();
    const page = request();
    await act(
      async () =>
        void result.current[1](async () => {
          await save.action();
          result.current[2](page.action);
        }),
    );
    await act(async () => save.finish());
    expect(result.current[0]).toBe(true);

    const second = vi.fn();
    act(() => result.current[2](second));
    expect(second).not.toHaveBeenCalled();

    await act(async () => page.finish());
    expect(result.current[0]).toBe(false);
    expect(seen.join()).toMatch(/^(false,)+(true,)+false(,false)*$/);
  });
});
