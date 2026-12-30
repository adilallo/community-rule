import type { NextRequest, NextResponse } from "next/server";
import { SHOWN_ACCOUNT_HEADER } from "../shownAccountHeader";
import { errorJson, unauthorized } from "./responses";

/**
 * 409 unless the request names `userId` as the account its page shows. Call it
 * before anything is written, deleted, sent or counted against a limit.
 */
export function refuseOtherAccount(
  request: NextRequest,
  userId: string,
): NextResponse | null {
  if (request.headers.get(SHOWN_ACCOUNT_HEADER) === userId) return null;
  return errorJson(
    "other_account",
    "This is not the account that is logged in",
    409,
  );
}

/**
 * For requests a guest may send too: one that names no account passes. One that
 * names an account applies only to that account, so it answers 401 when nobody
 * is logged in. Call it before the body is read or a limit is counted.
 */
export function refuseUnlessShownAccount(
  request: NextRequest,
  userId: string | null,
): NextResponse | null {
  if (!request.headers.get(SHOWN_ACCOUNT_HEADER)) return null;
  if (!userId) return unauthorized();
  return refuseOtherAccount(request, userId);
}
