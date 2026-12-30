import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transferableAbortController } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// jsdom brings its own AbortController; the server uses Node's.
const NodeAbortController = transferableAbortController()
  .constructor as typeof AbortController;
const originalAbort = NodeAbortController.prototype.abort;
const originalPrepare = Error.prepareStackTrace;

async function startServer(runtime = "nodejs") {
  vi.stubEnv("NEXT_RUNTIME", runtime);
  vi.resetModules();
  const { register } = await import("../../instrumentation");
  await register();
}

beforeEach(() => {
  vi.stubGlobal("AbortController", NodeAbortController);
  vi.stubGlobal("abortReasonsWrittenOut", undefined);
});

afterEach(() => {
  Error.prepareStackTrace = originalPrepare;
  NodeAbortController.prototype.abort = originalAbort;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("abortReasons", () => {
  it("writes out the stack of the error a signal is aborted with", async () => {
    await startServer();
    const written: unknown[] = [];
    Error.prepareStackTrace = (error) => written.push(error);

    const reason = new Error("done");
    new AbortController().abort(reason);
    const controller = new AbortController();
    controller.abort();

    expect(written).toHaveLength(2);
    expect(written[0]).toBe(reason);
    expect(written[1]).toBe(controller.signal.reason);
  });

  it("aborts as before", async () => {
    const calls: { self: unknown; args: unknown[] }[] = [];
    NodeAbortController.prototype.abort = function (...args) {
      calls.push({ self: this, args });
      originalAbort.apply(this, args);
      return "returned" as unknown as void;
    };
    await startServer();

    const controller = new AbortController();
    const heard = vi.fn();
    controller.signal.addEventListener("abort", heard);
    expect(controller.abort()).toBe("returned");
    controller.abort(undefined);
    controller.abort("later");

    expect(calls.map((call) => call.args)).toStrictEqual([
      [],
      [undefined],
      ["later"],
    ]);
    expect(calls.every((call) => call.self === controller)).toBe(true);
    expect(controller.signal.reason).toMatchObject({ name: "AbortError" });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(() => NodeAbortController.prototype.abort.call({} as never)).toThrow(
      TypeError,
    );
  });

  it("aborts with any reason", async () => {
    await startServer();
    const unreadable = new Error("unreadable");
    Object.defineProperty(unreadable, "stack", {
      get() {
        throw new Error("no stack");
      },
    });

    for (const reason of [unreadable, "text", null, 0, {}]) {
      const controller = new AbortController();
      expect(() => controller.abort(reason)).not.toThrow();
      expect(controller.signal.aborted).toBe(true);
      expect(controller.signal.reason).toBe(reason);
    }
  });

  it("changes abort once, also when the server file runs again", async () => {
    await startServer();
    const { abort } = NodeAbortController.prototype;
    expect(abort).not.toBe(originalAbort);

    await startServer();
    expect(NodeAbortController.prototype.abort).toBe(abort);
  });

  it("changes abort in the Node runtime only", async () => {
    await startServer("edge");
    expect(NodeAbortController.prototype.abort).toBe(originalAbort);
  });

  it("Next still ends a page the way abortReasons expects", () => {
    const server = readFileSync(
      createRequire(import.meta.url).resolve(
        "next/dist/compiled/next-server/app-page-turbo.runtime.prod.js",
      ),
      "utf8",
    );
    expect(server).toContain(
      'cacheController.abort(Error("This render completed successfully.',
    );
  });
});
