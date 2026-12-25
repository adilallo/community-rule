import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import {
  dbUnavailable,
  errorJson,
  forbidden,
  notFound,
  rateLimited,
  unauthorized,
} from "../../../../../lib/server/responses";
import {
  browserHoldsGuestRule,
  getGuestRuleShareSettings,
  patchGuestRuleShare,
} from "../../../../../lib/server/guestRuleShare";
import {
  getOwnedRuleShareSettings,
  getRuleShareRefusal,
  patchOwnedRuleShare,
} from "../../../../../lib/server/ruleShare";
import { getSessionUser } from "../../../../../lib/server/session";
import { patchRuleShareBodySchema } from "../../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";

type RouteContext = { params: Promise<{ id: string }> };

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

function agreementRequired() {
  return errorJson(
    "validation_error",
    "Our community agreed to share this Rule is required.",
    400,
  );
}

async function readShareBody(request: NextRequest) {
  const parsedBody = await readLimitedJson(request);
  if (parsedBody.ok === false) return parsedBody;
  const validated = patchRuleShareBodySchema.safeParse(parsedBody.value);
  if (!validated.success) {
    return { ok: false as const, response: jsonFromZodError(validated.error) };
  }
  return { ok: true as const, value: validated.data };
}

async function guestPatch(request: NextRequest, ruleId: string) {
  if (!(await browserHoldsGuestRule(ruleId))) return unauthorized();
  const body = await readShareBody(request);
  if (body.ok === false) return body.response;
  const result = await patchGuestRuleShare({
    ruleId,
    origin: getPublicOrigin(request),
    clientIp: clientIp(request),
    visibility: body.value.visibility,
    communityAgreed: body.value.communityAgreed,
  });
  if (result.ok === false) {
    if (result.reason === "unauthorized") return unauthorized();
    if (result.reason === "community_agreed") return agreementRequired();
    if (result.reason === "rate_limited") {
      return rateLimited(result.retryAfterMs);
    }
    return forbidden("You do not have permission to change this rule");
  }
  return NextResponse.json({ share: result.settings });
}

export const GET = apiRoute<RouteContext>(
  "rules.share.get",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }
    const user = await getSessionUser();
    const { id } = await context.params;
    if (!user) {
      const share = await getGuestRuleShareSettings({
        ruleId: id,
        origin: getPublicOrigin(request),
      });
      return share ? NextResponse.json({ share }) : unauthorized();
    }
    const settings = await getOwnedRuleShareSettings({
      ruleId: id,
      user,
      origin: getPublicOrigin(request),
      requestPath: request.nextUrl.pathname,
    });
    if (settings === "not_found") return notFound();
    if (settings === "forbidden") {
      return forbidden("You do not have permission to share this rule");
    }
    return NextResponse.json({ share: settings });
  },
);

export const PATCH = apiRoute<RouteContext>(
  "rules.share.patch",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }
    const user = await getSessionUser();
    const { id } = await context.params;
    if (!user) return guestPatch(request, id);
    const refusal = await getRuleShareRefusal({ ruleId: id, user });
    if (refusal === "not_found") return notFound();
    if (refusal === "forbidden") {
      return forbidden("You do not have permission to change this rule");
    }
    const body = await readShareBody(request);
    if (body.ok === false) return body.response;
    const result = await patchOwnedRuleShare({
      ruleId: id,
      user,
      origin: getPublicOrigin(request),
      requestPath: request.nextUrl.pathname,
      visibility: body.value.visibility,
      communityAgreed: body.value.communityAgreed,
    });
    if (result.ok === false) {
      if (result.reason === "not_found") return notFound();
      if (result.reason === "community_agreed") return agreementRequired();
      return forbidden("You do not have permission to change this rule");
    }
    return NextResponse.json({ share: result.settings });
  },
);
