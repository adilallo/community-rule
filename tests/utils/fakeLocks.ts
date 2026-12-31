type Callback = (_lock: { name: string } | null) => unknown;

/** One browser's Web Locks, exclusive ones only. jsdom has none. */
export function fakeLocks() {
  const queues = new Map<string, (() => void)[]>();
  async function request(
    name: string,
    optionsOrCallback: { ifAvailable?: boolean } | Callback,
    maybeCallback?: Callback,
  ) {
    const isPlain = typeof optionsOrCallback === "function";
    const callback = isPlain ? optionsOrCallback : maybeCallback!;
    // The browser answers later, never while the page is still asking.
    await Promise.resolve();
    const waiting = queues.get(name);
    if (waiting) {
      if (!isPlain && optionsOrCallback.ifAvailable) return callback(null);
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      queues.set(name, []);
    }
    try {
      return await callback({ name });
    } finally {
      const next = queues.get(name)!.shift();
      if (next) next();
      else queues.delete(name);
    }
  }
  return { request } as unknown as LockManager;
}
