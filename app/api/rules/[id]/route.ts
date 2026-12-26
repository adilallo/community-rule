import type { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../lib/server/responses";
import { browserHoldsClaimForHash } from "../../../../lib/server/guestRuleClaim";
import {
  RULE_READER_SELECT,
  refuseRuleRequest,
  writeUnlessDeleted,
} from "../../../../lib/server/ruleAccess";
import { getPublicOrigin } from "../../../../lib/server/publicOrigin";
import { deleteFinishedRule } from "../../../../lib/server/ruleDeletion";
import { getReadablePublishedRule } from "../../../../lib/server/publishedRules";
import { getRuleReader, getSessionUser } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { linkUploadsToRule } from "../../../../lib/server/uploads/linkUploads";
import { publishRuleBodySchema } from "../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../lib/server/validation/zodHttp";
import { publishedRuleAnalyticsColumns } from "../../../../lib/server/publishedRulePersist";
import { rulePlaceColumn } from "../../../../lib/server/rulePlace";
import { publishedRuleSaveIsEdit } from "../../../../lib/create/beginEditingPublishedRule";
import {
  isOlderDuplicate,
  keepStoredTypeAndPlace,
} from "../../../../lib/create/publishedRuleAnalytics";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = apiRoute<RouteContext>(
  "rules.byId",
  async (request, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const { id } = await context.params;
    const { user, isInviteSession } = await getRuleReader(id);
    const resolved = await getReadablePublishedRule({
      idOrSlug: id,
      user,
      viaShareSlug: false,
      requestPath: request.nextUrl.pathname,
    });
    if (!resolved) {
      return isInviteSession ? unauthorized() : notFound();
    }

    return NextResponse.json({
      rule: {
        ...resolved.rule,
        ...(resolved.viewerIsOwner ? { ownerEmail: resolved.ownerEmail } : {}),
        agreement: resolved.agreement,
      },
      viewerIsOwner: resolved.viewerIsOwner,
    });
  },
);

export const PATCH = apiRoute<RouteContext>(
  "rules.byId.patch",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    const { id } = await context.params;

    const row = await prisma.publishedRule.findUnique({
      where: { id },
      select: {
        ...RULE_READER_SELECT,
        summary: true,
        document: true,
        orgType: true,
        communityLocation: true,
        communityPlace: true,
        uneditedCopy: true,
      },
    });
    // This browser published the Rule and nobody has claimed it yet.
    const claimUpdate =
      row != null &&
      row.userId == null &&
      (await browserHoldsClaimForHash(row.claimTokenHash));

    if (!row) {
      return user ? notFound() : unauthorized();
    }
    if (!user && !claimUpdate) {
      return unauthorized();
    }
    if (user && row.userId !== user.id && !claimUpdate) {
      return refuseRuleRequest(
        row,
        user,
        "You do not have permission to update this rule",
      );
    }

    const parsedBody = await readLimitedJson(request);
    if (parsedBody.ok === false) {
      return parsedBody.response;
    }

    const validated = publishRuleBodySchema.safeParse(parsedBody.value);
    if (!validated.success) {
      return jsonFromZodError(validated.error);
    }

    const { title, summary, communityPlace } = validated.data;
    const document = keepStoredTypeAndPlace(
      validated.data.document,
      row.document,
    );

    const placeColumn = await rulePlaceColumn(
      document,
      communityPlace,
      row.communityPlace,
    );
    const saved = await writeUnlessDeleted(() =>
      prisma.publishedRule.update({
        where: { id: row.id, deletingSince: null },
        data: {
          title,
          summary,
          document: document as Prisma.InputJsonValue,
          ...publishedRuleAnalyticsColumns(document),
          ...placeColumn,
          ...(row.uneditedCopy || isOlderDuplicate(row)
            ? {
                uneditedCopy: !publishedRuleSaveIsEdit(row, {
                  title,
                  summary,
                  document,
                }),
              }
            : {}),
        },
      }),
    );
    if (saved === null) return notFound();
    await linkUploadsToRule({
      ruleId: row.id,
      document,
      userId: user?.id ?? null,
    });

    return NextResponse.json({ ok: true });
  },
);

export const DELETE = apiRoute<RouteContext>(
  "rules.byId.delete",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    const { id } = await context.params;

    const row = await prisma.publishedRule.findUnique({
      where: { id },
      select: RULE_READER_SELECT,
    });
    if (!row) {
      return user ? notFound() : unauthorized();
    }

    const guestDelete =
      row.userId == null &&
      (await browserHoldsClaimForHash(row.claimTokenHash));

    if (!user && !guestDelete) {
      return unauthorized();
    }
    if (user && row.userId !== user.id && !guestDelete) {
      return refuseRuleRequest(
        row,
        user,
        "You do not have permission to delete this rule",
      );
    }

    const { invitedPeople } = await deleteFinishedRule(prisma, {
      ruleId: row.id,
      origin: getPublicOrigin(request),
    });

    return NextResponse.json({ ok: true, invitedPeople });
  },
);
