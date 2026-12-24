import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import {
  dbUnavailable,
  errorJson,
  forbidden,
  notFound,
  unauthorized,
} from "../../../../../lib/server/responses";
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

export const GET = apiRoute<RouteContext>(
  "rules.share.get",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }
    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }
    const { id } = await context.params;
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
    if (!user) {
      return unauthorized();
    }
    const { id } = await context.params;
    const refusal = await getRuleShareRefusal({ ruleId: id, user });
    if (refusal === "not_found") return notFound();
    if (refusal === "forbidden") {
      return forbidden("You do not have permission to change this rule");
    }
    const parsedBody = await readLimitedJson(request);
    if (parsedBody.ok === false) {
      return parsedBody.response;
    }
    const validated = patchRuleShareBodySchema.safeParse(parsedBody.value);
    if (!validated.success) {
      return jsonFromZodError(validated.error);
    }
    const result = await patchOwnedRuleShare({
      ruleId: id,
      user,
      origin: getPublicOrigin(request),
      requestPath: request.nextUrl.pathname,
      visibility: validated.data.visibility,
      communityAgreed: validated.data.communityAgreed,
    });
    if (result.ok === false) {
      if (result.reason === "not_found") return notFound();
      if (result.reason === "community_agreed") {
        return errorJson(
          "validation_error",
          "Our community agreed to share this Rule is required.",
          400,
        );
      }
      return forbidden("You do not have permission to change this rule");
    }
    return NextResponse.json({ share: result.settings });
  },
);
