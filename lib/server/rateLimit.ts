/**
 * In-memory rate limiter (per server instance). Sufficient for small deploys;
 * replace with Redis or edge limits if you scale horizontally.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const PRUNE_EVERY = 32;

const windows = new Map<string, number>();
const hitWindows = new Map<string, number[]>();
type GuestUploadWindow = { start: number; count: number; bytes: number };
const guestUploads = new Map<string, GuestUploadWindow>();

let opsSincePrune = 0;

function pruneStaleKeys(now: number): void {
  for (const [key, last] of windows) {
    if (now - last > DAY_MS) windows.delete(key);
  }
  for (const [key, hits] of hitWindows) {
    const fresh = hits.filter((t) => now - t < DAY_MS);
    if (fresh.length === 0) hitWindows.delete(key);
    else hitWindows.set(key, fresh);
  }
  for (const [key, window] of guestUploads) {
    if (now - window.start >= DAY_MS) guestUploads.delete(key);
  }
}

function maybePrune(now: number): void {
  opsSincePrune += 1;
  if (opsSincePrune < PRUNE_EVERY) return;
  opsSincePrune = 0;
  pruneStaleKeys(now);
}

/** Drop keys older than a day. Tests call this with fake timers. */
export function pruneRateLimitKeys(now = Date.now()): void {
  opsSincePrune = 0;
  pruneStaleKeys(now);
}

export function rateLimitKey(
  key: string,
  minIntervalMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  const now = Date.now();
  maybePrune(now);
  const last = windows.get(key) ?? 0;
  const elapsed = now - last;
  if (elapsed < minIntervalMs) {
    return { ok: false, retryAfterMs: minIntervalMs - elapsed };
  }
  windows.set(key, now);
  return { ok: true };
}

/** Undo the last allowed {@link rateLimitKey} call when the work it guarded failed. */
export function rateLimitRelease(key: string): void {
  windows.delete(key);
}

function hitsInWindow(key: string, now: number, windowMs: number): number[] {
  const windowStart = now - windowMs;
  return (hitWindows.get(key) ?? []).filter((t) => t > windowStart);
}

/** Allow `maxHits` calls per `windowMs`, then return how long to wait. */
export function rateLimitHits(
  key: string,
  maxHits: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  return rateLimitHitsConsume(key, 1, maxHits, windowMs);
}

/** Like {@link rateLimitHits} but records `n` hits, or none if that would exceed. */
export function rateLimitHitsConsume(
  key: string,
  n: number,
  maxHits: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  const now = Date.now();
  maybePrune(now);
  const prev = hitsInWindow(key, now, windowMs);
  if (n > 0 && prev.length + n > maxHits) {
    const oldest = prev[0] ?? now;
    hitWindows.set(key, prev);
    return { ok: false, retryAfterMs: Math.max(1, oldest + windowMs - now) };
  }
  if (n <= 0) {
    hitWindows.set(key, prev);
    if (prev.length >= maxHits) {
      const oldest = prev[0] ?? now;
      return { ok: false, retryAfterMs: Math.max(1, oldest + windowMs - now) };
    }
    return { ok: true };
  }
  for (let i = 0; i < n; i += 1) prev.push(now);
  hitWindows.set(key, prev);
  return { ok: true };
}

/** Peek without recording a hit. */
export function rateLimitHitsCheck(
  key: string,
  maxHits: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterMs: number } {
  return rateLimitHitsConsume(key, 0, maxHits, windowMs);
}

/** True when `key` is still inside the interval started by the last allowed call. */
export function rateLimitCoolingDown(
  key: string,
  minIntervalMs: number,
): boolean {
  const last = windows.get(key) ?? 0;
  return Date.now() - last < minIntervalMs;
}

export function guestUploadQuotaAllows(
  ip: string,
  contentLength: number,
  limits: { count: number; bytes: number },
): boolean {
  const now = Date.now();
  maybePrune(now);
  const cur = guestUploads.get(ip);
  const window =
    !cur || now - cur.start >= DAY_MS
      ? { start: now, count: 0, bytes: 0 }
      : cur;
  guestUploads.set(ip, window);
  if (window.count >= limits.count) return false;
  if (window.bytes + contentLength > limits.bytes) return false;
  return true;
}

export function recordGuestUpload(ip: string, bytes: number): void {
  const now = Date.now();
  const cur = guestUploads.get(ip);
  const window =
    !cur || now - cur.start >= DAY_MS
      ? { start: now, count: 0, bytes: 0 }
      : cur;
  window.count += 1;
  window.bytes += bytes;
  guestUploads.set(ip, window);
}
