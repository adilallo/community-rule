import { describe, expect, it, vi } from "vitest";
import { onePdfAtATime } from "../../lib/server/onePdfAtATime";

function heldWork() {
  let finish = () => {};
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return { finish: () => finish(), work: vi.fn(() => held) };
}

describe("onePdfAtATime", () => {
  it("starts each one when the one before has ended, in order", async () => {
    const first = heldWork();
    const second = heldWork();
    const third = heldWork();
    const all = [first, second, third].map(({ work }) => onePdfAtATime(work));
    await vi.waitFor(() => expect(first.work).toHaveBeenCalled());
    expect(second.work).not.toHaveBeenCalled();

    first.finish();
    await vi.waitFor(() => expect(second.work).toHaveBeenCalled());
    expect(third.work).not.toHaveBeenCalled();

    second.finish();
    third.finish();
    await Promise.all(all);
    expect(third.work).toHaveBeenCalledTimes(1);
  });

  it("goes on after one that fails, and passes the failure on", async () => {
    const failed = onePdfAtATime(async () => {
      throw new Error("no PDF");
    });
    const next = onePdfAtATime(async () => "made");
    await expect(failed).rejects.toThrow("no PDF");
    await expect(next).resolves.toBe("made");
  });

  it("is one line for every copy of the file", async () => {
    const first = heldWork();
    const waiting = onePdfAtATime(first.work);
    vi.resetModules();
    const other = await import("../../lib/server/onePdfAtATime");
    expect(other.onePdfAtATime).not.toBe(onePdfAtATime);

    const work = vi.fn(async () => {});
    const second = other.onePdfAtATime(work);
    await vi.waitFor(() => expect(first.work).toHaveBeenCalled());
    expect(work).not.toHaveBeenCalled();

    first.finish();
    await Promise.all([waiting, second]);
    expect(work).toHaveBeenCalledTimes(1);
  });
});
