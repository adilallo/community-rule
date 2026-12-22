import { cookies } from "next/headers";
import { getSessionPepper } from "../env";
import { hmacSha256Base64Url, timingSafeEqualString } from "../hash";
import { isValidUploadFileId } from "./uploadConstants";

const UPLOAD_GRANT_COOKIE_NAME = "cr_upload_grant";
const MAX_GRANT_IDS = 16;
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30;

function cookieOptions(): {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
} {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SEC,
  };
}

type GrantPayload = { ids: string[]; exp: number };

function parseGrantIds(raw: string | undefined, pepper: string): string[] {
  if (!raw) return [];
  const dot = raw.lastIndexOf(".");
  if (dot < 1) return [];
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = hmacSha256Base64Url(`upload-grant:${body}`, pepper);
  if (!timingSafeEqualString(sig, expected)) return [];
  try {
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return [];
    }
    const payload = parsed as Partial<GrantPayload>;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return [];
    if (!Array.isArray(payload.ids)) return [];
    const ids: string[] = [];
    for (const item of payload.ids) {
      if (typeof item !== "string") continue;
      if (!isValidUploadFileId(item)) continue;
      ids.push(item.toLowerCase());
    }
    return ids.slice(-MAX_GRANT_IDS);
  } catch {
    return [];
  }
}

function encodeGrantIds(ids: string[], pepper: string): string {
  const payload: GrantPayload = {
    ids: ids.slice(-MAX_GRANT_IDS),
    exp: Date.now() + COOKIE_MAX_AGE_SEC * 1000,
  };
  const body = JSON.stringify(payload);
  const sig = hmacSha256Base64Url(`upload-grant:${body}`, pepper);
  return `${body}.${sig}`;
}

export async function issueGuestUploadGrantCookie(id: string): Promise<void> {
  if (!isValidUploadFileId(id)) return;
  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return;
  }
  const store = await cookies();
  const existing = parseGrantIds(
    store.get(UPLOAD_GRANT_COOKIE_NAME)?.value,
    pepper,
  );
  const next = [
    ...existing.filter((item) => item !== id.toLowerCase()),
    id.toLowerCase(),
  ].slice(-MAX_GRANT_IDS);
  store.set(UPLOAD_GRANT_COOKIE_NAME, encodeGrantIds(next, pepper), cookieOptions());
}

export async function browserHoldsUploadGrant(id: string): Promise<boolean> {
  if (!isValidUploadFileId(id)) return false;
  try {
    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch {
      return false;
    }
    const store = await cookies();
    const ids = parseGrantIds(
      store.get(UPLOAD_GRANT_COOKIE_NAME)?.value,
      pepper,
    );
    return ids.includes(id.toLowerCase());
  } catch {
    return false;
  }
}
