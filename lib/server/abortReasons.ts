const globalForAbort = globalThis as unknown as {
  abortReasonsWrittenOut?: boolean;
};

/**
 * Makes `abort` write out the stack of its reason right away. Without this,
 * Node keeps finished pages in memory longer than needed. Node 24.20 and
 * later do not need it.
 */
export function writeOutAbortReasons() {
  if (globalForAbort.abortReasonsWrittenOut) return;
  globalForAbort.abortReasonsWrittenOut = true;

  const originalAbort = AbortController.prototype.abort;

  AbortController.prototype.abort = function abort(...args) {
    const result = originalAbort.apply(this, args);
    try {
      const { reason } = this.signal;
      if (reason instanceof Error) Reflect.get(reason, "stack");
    } catch {
      // A stack that cannot be written must not make the abort fail.
    }
    return result;
  };
}
