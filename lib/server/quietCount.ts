import { logger } from "../logger";

/** Nobody waits longer than this for a count. It goes on by itself. */
const MAX_WAIT_MS = 1_000;

/**
 * A total is never worth a failed request: this does not throw. The log says
 * which total and what kind of error, but not the error's text, which could
 * name a Rule, a page or an address.
 */
export async function quietCount(
  scope: string,
  total: string,
  add: () => Promise<unknown>,
): Promise<void> {
  const added = (async () => {
    try {
      await add();
    } catch (err) {
      logger.error({
        scope,
        message: "One event is missing from this total",
        total,
        error: err instanceof Error ? err.name : "unknown",
        code: (err as { code?: unknown } | null)?.code,
      });
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    added,
    new Promise((resolve) => {
      timer = setTimeout(resolve, MAX_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);
}
