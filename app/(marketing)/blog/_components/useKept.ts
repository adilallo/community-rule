import { useSyncExternalStore } from "react";
import type { KeptPart, KeptState } from "../../../../lib/keptPart";

/**
 * Reads one part of a zine whose writing stays in this browser. The server and
 * the first render in the browser both get the empty part.
 *
 * @param part - The part, made once per page with `createKeptPart`
 * @returns The value, and whether the browser stores it
 *
 * @example
 * ```tsx
 * const { value } = useKept(ledger);
 * <button onClick={() => ledger.update((rows) => [...rows, EMPTY_ROW])} />
 * ```
 */
export function useKept<T>(part: KeptPart<T>): KeptState<T> {
  return useSyncExternalStore(
    part.subscribe,
    part.getSnapshot,
    part.getServerSnapshot,
  );
}
