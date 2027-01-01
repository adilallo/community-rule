import type { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  dbUnavailable,
  filesMissing,
  notFound,
  unauthorized,
} from "../../../../lib/server/responses";
import { browserHoldsClaimForHash } from "../../../../lib/server/guestRuleClaim";
import {
  RULE_READER_SELECT,
  refuseRuleRequest,
} from "../../../../lib/server/ruleAccess";
import { getPublicOrigin } from "../../../../lib/server/publicOrigin";
import { deleteFinishedRule } from "../../../../lib/server/ruleDeletion";
import { getReadablePublishedRule } from "../../../../lib/server/publishedRules";
import { getRuleReader, getSessionUser } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { DRAFT_TRANSACTION_TIMEOUT_MS } from "../../../../lib/server/ruleDrafts";
import { linkUploadsToRule } from "../../../../lib/server/uploads/linkUploads";
import { missingFiles } from "../../../../lib/server/uploads/missingFiles";
import { holdUploads } from "../../../../lib/server/uploads/uploadsLock";
import { withoutMissingLogo } from "../../../../lib/server/uploads/withoutMissingLogo";
import { publishRuleBodySchema } from "../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../lib/server/validation/zodHttp";
import { publishedRuleAnalyticsColumns } from "../../../../lib/server/publishedRulePersist";
import {
  listedPlace,
  savedPlaceColumn,
} from "../../../../lib/server/rulePlace";
import { publishedRuleSaveIsEdit } from "../../../../lib/create/beginEditingPublishedRule";
import {
  isOlderDuplicate,
  keepStoredTypeAndPlace,
} from "../../../../lib/create/publishedRuleAnalytics";

type RouteContext = { params: Promise<{ id: string }> };

const UPDATE_REFUSED_MESSAGE = "You do not have permission to update this rule";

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
      select: RULE_READER_SELECT,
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
      return refuseRuleRequest(row, user, UPDATE_REFUSED_MESSAGE);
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
    const listed = await listedPlace(communityPlace);

    const saved = await prisma.$transaction(
      async (tx) => {
        await holdUploads(tx);
        // An agreement, a claim or another save may have come in since the read
        // above. From here on they wait, so decide from the row as it is now.
        await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${row.id} FOR UPDATE`;
        const stored = await tx.publishedRule.findUnique({
          where: { id: row.id },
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
        if (!stored || stored.deletingSince) {
          return { outcome: "gone" as const };
        }
        const mayUpdate =
          stored.userId == null
            ? claimUpdate && stored.claimTokenHash === row.claimTokenHash
            : stored.userId === user?.id;
        if (!mayUpdate) return { outcome: "refused" as const, stored };

        const { document, logoRemoved } = await withoutMissingLogo(
          tx,
          keepStoredTypeAndPlace(validated.data.document, stored.document),
        );
        const files = await missingFiles(tx, document);
        if (files.length > 0) {
          return { outcome: "filesMissing" as const, files };
        }
        const isEdit = () =>
          publishedRuleSaveIsEdit(stored, { title, summary, document });
        const agreementChanged =
          stored.agreementRecordedAt != null &&
          (stored.agreementChanged || isEdit());
        await tx.publishedRule.update({
          where: { id: row.id },
          data: {
            title,
            summary,
            document: document as Prisma.InputJsonValue,
            ...publishedRuleAnalyticsColumns(document),
            ...savedPlaceColumn(document, listed, stored.communityPlace),
            ...(stored.uneditedCopy || isOlderDuplicate(stored)
              ? { uneditedCopy: !isEdit() }
              : {}),
            ...(agreementChanged ? { agreementChanged } : {}),
          },
        });
        return {
          outcome: "saved" as const,
          document,
          logoRemoved,
          agreementChanged,
        };
      },
      { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
    );
    if (saved.outcome === "gone") return notFound();
    if (saved.outcome === "refused") {
      return user
        ? refuseRuleRequest(saved.stored, user, UPDATE_REFUSED_MESSAGE)
        : unauthorized();
    }
    if (saved.outcome === "filesMissing") return filesMissing(saved.files);
    const { document, logoRemoved, agreementChanged } = saved;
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
