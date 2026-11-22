import { NextRequest, NextResponse } from "next/server";
import { REQUEST_ID_HEADER } from "./requestId";
import { getPublicOrigin } from "./publicOrigin";

export function redirectWithRequestId(
  request: NextRequest,
  path: string,
  requestId: string,
  status: 303 | 307 = 307,
): NextResponse {
  const res = NextResponse.redirect(new URL(path, getPublicOrigin(request)), status);
  res.headers.set(REQUEST_ID_HEADER, requestId);
  return res;
}
