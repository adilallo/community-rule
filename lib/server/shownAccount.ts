import type { NextRequest, NextResponse } from "next/server";
import { SHOWN_ACCOUNT_HEADER } from "../shownAccountHeader";
import { errorJson } from "./responses";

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
