/**
 * Gives up on a request after `ms`. Clear it once the answer is read, not when
 * its headers arrive: the rest can still fail to come.
 */
export function timeLimit(ms: number): {
  signal: AbortSignal;
  clear: () => void;
} {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timeout) };
}
