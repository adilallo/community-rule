/**
 * In-memory rate limiter (per server instance). Sufficient for small deploys;
 * replace with Redis or edge limits if you scale horizontally.
 */

const windows = new Map<string, number>();
const hitWindows = new Map<string, number[]>();

export function rateLimitKey(
  key: string,
  minIntervalMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  const now = Date.now();
  const last = windows.get(key) ?? 0;
  const elapsed = now - last;
  if (elapsed < minIntervalMs) {
    return { ok: false, retryAfterMs: minIntervalMs - elapsed };
  }
  windows.set(key, now);
  return { ok: true };
}

/** Allow `maxHits` calls per `windowMs`, then return how long to wait. */
export function rateLimitHits(
  key: string,
  maxHits: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const prev = (hitWindows.get(key) ?? []).filter((t) => t > windowStart);
  if (prev.length >= maxHits) {
    const oldest = prev[0] ?? now;
    return { ok: false, retryAfterMs: Math.max(1, oldest + windowMs - now) };
  }
  prev.push(now);
  hitWindows.set(key, prev);
  return { ok: true };
}

/** True when `key` is still inside the interval started by the last allowed call. */
export function rateLimitCoolingDown(
  key: string,
  minIntervalMs: number,
): boolean {
  const last = windows.get(key) ?? 0;
  return Date.now() - last < minIntervalMs;
}
