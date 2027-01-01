export const jsonHeaders = { "Content-Type": "application/json" };

export async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T;
  return data;
}

/** Reads `message` from API error JSON (canonical `{ error: { code, message } }` or legacy `{ error: string }`). */
export function readApiErrorMessage(data: unknown): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error: unknown }).error;
    if (typeof err === "string") {
      return err;
    }
    if (
      err &&
      typeof err === "object" &&
      "message" in err &&
      typeof (err as { message: unknown }).message === "string"
    ) {
      return (err as { message: string }).message;
    }
  }
  return "Request failed";
}

export const DRAFT_SAVE_NETWORK_ERROR =
  "Something went wrong. Check your connection and try again.";

/** A 5xx message names our own setup, so nobody should be shown it. */
export function shownErrorMessage(res: Response, data: unknown): string {
  if (res.status >= 500) return DRAFT_SAVE_NETWORK_ERROR;
  const message = readApiErrorMessage(data);
  return message === "Request failed" ? DRAFT_SAVE_NETWORK_ERROR : message;
}

export function retryAfterFromResponse(
  res: Response,
  data: unknown,
): number | undefined {
  if (res.status !== 429) return undefined;
  if (data && typeof data === "object" && "details" in data) {
    const d = (data as { details?: unknown }).details;
    if (d && typeof d === "object" && "retryAfterMs" in d) {
      const ms = (d as { retryAfterMs?: unknown }).retryAfterMs;
      if (typeof ms === "number" && ms > 0) return ms;
    }
  }
  const h = res.headers.get("retry-after");
  if (h) {
    const sec = Number.parseInt(h, 10);
    if (!Number.isNaN(sec)) return sec * 1000;
  }
  return undefined;
}

export const PUBLISH_FAILED_FALLBACK =
  "Something went wrong. Check your connection or try again.";

/** Parse JSON body; empty or invalid bodies return `null` (avoids `response.json()` throws). */
export async function safeParseJsonResponse(res: Response): Promise<unknown> {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

export function namesOtherAccount(data: unknown): boolean {
  const body = data as { error?: { code?: unknown } | null } | null;
  return body?.error?.code === "other_account";
}

/** The files a Rule names that are gone, when the server refused it for that. */
export function missingFilesFromResponse(data: unknown): string[] {
  const body = data as { details?: { missingFiles?: unknown } | null } | null;
  const files = body?.details?.missingFiles;
  return Array.isArray(files)
    ? files.filter((file): file is string => typeof file === "string")
    : [];
}
