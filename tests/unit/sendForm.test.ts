import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORM_SEND_LIMIT_MS, sendForm } from "../../lib/sendForm";

const send = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  send.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Hangs until the caller gives up, as a browser's own request does. */
const untilAborted = (signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });

describe("sendForm", () => {
  it("gives the answer and leaves no timer behind", async () => {
    send.mockResolvedValue(new Response('{"status":"sent"}', { status: 200 }));
    expect(await sendForm("/api/form", { a: 1 })).toEqual({
      ok: true,
      status: 200,
      body: { status: "sent" },
    });
    expect(send.mock.calls[0][1].body).toBe('{"a":1}');
    expect(vi.getTimerCount()).toBe(0);
  });

  it("gives a null body for an answer that is not JSON", async () => {
    send.mockResolvedValue(new Response("<html>", { status: 502 }));
    expect(await sendForm("/api/form", {})).toEqual({
      ok: false,
      status: 502,
      body: null,
    });
  });

  it.each([
    [
      "the request",
      (_url: string, { signal }: { signal: AbortSignal }) =>
        untilAborted(signal),
    ],
    [
      "the body of a 200",
      async (_url: string, { signal }: { signal: AbortSignal }) => ({
        ok: true,
        status: 200,
        json: () => untilAborted(signal),
      }),
    ],
  ])("gives up after 20 seconds when %s stalls", async (_name, stall) => {
    send.mockImplementation(stall);
    const settled = vi.fn();
    const failed = vi.fn();
    void sendForm("/api/form", {}).then(settled, failed);
    await vi.advanceTimersByTimeAsync(FORM_SEND_LIMIT_MS - 1);
    expect(failed).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(failed).toHaveBeenCalledTimes(1);
    expect(settled).not.toHaveBeenCalled();
    expect(send.mock.calls[0][1].signal.aborted).toBe(true);
    expect(FORM_SEND_LIMIT_MS).toBe(20_000);
  });
});
