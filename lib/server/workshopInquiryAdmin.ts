import { cookies, headers } from "next/headers";
import {
  WORKSHOP_UNLOCK_MAX_FAILURES,
  WORKSHOP_UNLOCK_WINDOW_MS,
} from "./accountCaps";
import { getSessionPepper } from "./env";
import {
  hmacSha256Base64Url,
  timingSafeEqualString,
} from "./hash";
import { rateLimitHits, rateLimitHitsCheck } from "./rateLimit";

export const WORKSHOP_INQUIRY_ADMIN_COOKIE = "workshop_inquiry_admin";
const COOKIE_TTL_SEC = 60 * 60 * 12;

export function workshopInquiryAdminToken(): string | null {
  const raw = process.env.WORKSHOP_INQUIRY_ADMIN_TOKEN?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function workshopInquiryPurgeToken(): string | null {
  const raw = process.env.WORKSHOP_INQUIRY_PURGE_TOKEN?.trim();
  return raw && raw.length > 0 ? raw : null;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

function signedCookieValue(expiresAtMs: number, pepper: string): string {
  const payload = String(expiresAtMs);
  const sig = hmacSha256Base64Url(`workshop-inquiry-admin:${payload}`, pepper);
  return `${payload}.${sig}`;
}

function cookieIsValid(raw: string | undefined, pepper: string): boolean {
  if (!raw) return false;
  const dot = raw.indexOf(".");
  if (dot < 1 || dot === raw.length - 1) return false;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = hmacSha256Base64Url(
    `workshop-inquiry-admin:${payload}`,
    pepper,
  );
  return timingSafeEqualString(sig, expected);
}

export async function isWorkshopInquiryAdmin(): Promise<boolean> {
  if (!workshopInquiryAdminToken()) return false;
  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return false;
  }
  const store = await cookies();
  return cookieIsValid(
    store.get(WORKSHOP_INQUIRY_ADMIN_COOKIE)?.value,
    pepper,
  );
}

export async function grantWorkshopInquiryAdmin(
  password: string,
): Promise<boolean> {
  const token = workshopInquiryAdminToken();
  if (!token) return false;

  const lockKey = `workshop-inquiry-unlock:${await clientIp()}`;
  const locked = rateLimitHitsCheck(
    lockKey,
    WORKSHOP_UNLOCK_MAX_FAILURES,
    WORKSHOP_UNLOCK_WINDOW_MS,
  );
  if (!locked.ok) return false;

  if (!timingSafeEqualString(password, token)) {
    rateLimitHits(
      lockKey,
      WORKSHOP_UNLOCK_MAX_FAILURES,
      WORKSHOP_UNLOCK_WINDOW_MS,
    );
    return false;
  }

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return false;
  }

  const expiresAtMs = Date.now() + COOKIE_TTL_SEC * 1000;
  const store = await cookies();
  store.set(WORKSHOP_INQUIRY_ADMIN_COOKIE, signedCookieValue(expiresAtMs, pepper), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_TTL_SEC,
  });
  return true;
}

/** Prefix formula-like cells so a spreadsheet opens them as text. */
export function csvSafeCell(value: string): string {
  const prefixed = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\n]/.test(prefixed)) return `"${prefixed.replace(/"/g, '""')}"`;
  return prefixed;
}
