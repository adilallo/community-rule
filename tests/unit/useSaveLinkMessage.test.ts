import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useSaveLinkMessage } from "../../app/(app)/create/hooks/useSaveLinkMessage";

type Send = Parameters<typeof useSaveLinkMessage>[0]["send"];

const send = vi.fn<Send>();
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function open() {
  const hook = renderHook(
    ({ onCard }) => useSaveLinkMessage({ onCard, send }),
    { initialProps: { onCard: false } },
  );
  act(() => hook.result.current.start("ana@example.org"));
  hook.rerender({ onCard: true });
  return {
    ...hook,
    phase: () => hook.result.current.message?.phase,
    sendAgain: () => act(async () => hook.result.current.sendAgain()),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  send.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => vi.useRealTimers());

describe("useSaveLinkMessage", () => {
  it("offers the link after half a minute and once only", async () => {
    const { phase, sendAgain } = open();
    await pass(29_999);
    expect(phase()).toBe("sent");
    await pass(1);
    expect(phase()).toBe("offer");
    await sendAgain();
    expect(phase()).toBe("sentAgain");
    await pass(29_999);
    expect(phase()).toBe("sentAgain");
    await pass(1);
    expect(phase()).toBe("stillNothing");
    await pass(600_000);
    expect(phase()).toBe("stillNothing");
  });

  it("sends once for two quick presses", async () => {
    let answer = (_result: { ok: true }) => {};
    send.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result, phase } = open();
    await pass(30_000);
    act(() => {
      result.current.sendAgain();
      result.current.sendAgain();
    });
    expect(phase()).toBe("sending");
    expect(send).toHaveBeenCalledTimes(1);
    await act(async () => answer({ ok: true }));
    expect(phase()).toBe("sentAgain");
  });

  it("can try again at once when the email did not send", async () => {
    const { phase, sendAgain } = open();
    await pass(30_000);
    send.mockResolvedValueOnce({ ok: false, error: "down" });
    await sendAgain();
    expect(phase()).toBe("failed");
    send.mockRejectedValueOnce(new Error("offline"));
    await sendAgain();
    expect(phase()).toBe("failed");
    await sendAgain();
    expect(phase()).toBe("sentAgain");
  });

  it("offers the link again after the wait the server gave", async () => {
    const { phase, sendAgain } = open();
    await pass(30_000);
    send.mockResolvedValueOnce({
      ok: false,
      error: "Too many requests",
      retryAfterMs: 12_000,
    });
    await sendAgain();
    expect(phase()).toBe("sent");
    await pass(11_999);
    expect(phase()).toBe("sent");
    await pass(1);
    expect(phase()).toBe("offer");
  });

  it("stays closed when a send answers later", async () => {
    let answer = (_result: { ok: true }) => {};
    send.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result, phase } = open();
    await pass(30_000);
    act(() => result.current.sendAgain());
    act(() => result.current.close());
    await act(async () => answer({ ok: true }));
    expect(phase()).toBeUndefined();
  });

  it("is gone once the person moves on", () => {
    const { rerender, phase } = open();
    rerender({ onCard: false });
    expect(phase()).toBeUndefined();
  });
});
