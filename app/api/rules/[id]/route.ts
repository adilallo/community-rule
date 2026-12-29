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
} from "../../../../lib/server/ruleAccess";
import { getReadablePublishedRule } from "../../../../lib/server/publishedRules";
import { getRuleReader, getSessionUser } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { DRAFT_TRANSACTION_TIMEOUT_MS } from "../../../../lib/server/ruleDrafts";
import { deleteRuleWithFiles } from "../../../../lib/server/uploads/deleteWithFiles";
import { linkUploadsToRule } from "../../../../lib/server/uploads/linkUploads";
import { holdUploads } from "../../../../lib/server/uploads/uploadsLock";
import { withoutMissingLogo } from "../../../../lib/server/uploads/withoutMissingLogo";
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
      // The create flow takes a 404 for a deleted Rule.
      throwOnFailedLookup: true,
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
        agreementRecordedAt: true,
        agreementChanged: true,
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
    const sent = keepStoredTypeAndPlace(validated.data.document, row.document);
    const placeColumn = await rulePlaceColumn(
      sent,
      communityPlace,
      row.communityPlace,
    );

    const { document, logoRemoved, agreementChanged } =
      await prisma.$transaction(
        async (tx) => {
          await holdUploads(tx);
          const checked = await withoutMissingLogo(tx, sent);
          const isEdit = () =>
            publishedRuleSaveIsEdit(row, {
              title,
              summary,
              document: checked.document,
            });
          const agreementChanged =
            row.agreementRecordedAt != null &&
            (row.agreementChanged || isEdit());
          await tx.publishedRule.update({
            where: { id: row.id },
            data: {
              title,
              summary,
              document: checked.document as Prisma.InputJsonValue,
              ...publishedRuleAnalyticsColumns(checked.document),
              ...placeColumn,
              ...(row.uneditedCopy || isOlderDuplicate(row)
                ? { uneditedCopy: !isEdit() }
                : {}),
              ...(agreementChanged ? { agreementChanged } : {}),
            },
          });
          return { ...checked, agreementChanged };
        },
        { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
      );
    await linkUploadsToRule({
      ruleId: row.id,
      document,
      userId: user?.id ?? null,
    });

    return NextResponse.json({
      ok: true,
      ...(agreementChanged ? { agreementChanged } : {}),
      ...(logoRemoved ? { logoRemoved: true } : {}),
    });
  },
);

export const DELETE = apiRoute<RouteContext>(
  "rules.byId.delete",
  async (_request, context) => {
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

    await deleteRuleWithFiles(row.id);

    return NextResponse.json({
      ok: true,
      invitedPeople: row.stakeholders.length > 0,
    });
  },
);
