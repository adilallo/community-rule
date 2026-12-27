import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import {
  ACCOUNT_RULE_CAP_MESSAGE,
  capReached,
  consumeAccountNewRule,
} from "../../../../../lib/server/accountCaps";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../../lib/server/responses";
import {
  RULE_READER_SELECT,
  refuseRuleRequest,
} from "../../../../../lib/server/ruleAccess";
import { getSessionUser } from "../../../../../lib/server/session";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import { withoutHowToSuggestChanges } from "../../../../../lib/create/howToSuggestChanges";
import { copyNamedUploadsForRule } from "../../../../../lib/server/uploads/copyNamedUploads";
import { holdUploads } from "../../../../../lib/server/uploads/uploadsLock";
import { nextCopyTitle } from "../../../../../lib/create/nextCopyTitle";
import { withoutPickedPlace } from "../../../../../lib/create/publishedRuleAnalytics";
import { withoutExtraSections } from "../../../../../lib/create/withoutExtraSections";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = apiRoute<RouteContext>(
  "rules.byId.duplicate",
  async (_request, context, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await context.params;

    const source = await prisma.publishedRule.findUnique({
      where: { id },
      select: {
        ...RULE_READER_SELECT,
        title: true,
        summary: true,
        document: true,
        communityPlace: true,
        uneditedCopy: true,
      },
    });
    if (!source) {
      return notFound();
    }
    if (source.userId !== user.id) {
      return refuseRuleRequest(
        source,
        user,
        "You do not have permission to duplicate this rule",
      );
    }

    if (!(await consumeAccountNewRule(user.id))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    const document = withoutHowToSuggestChanges(
      withoutExtraSections(withoutPickedPlace(source.document)),
    );
    const newRule = await prisma.$transaction(async (tx) => {
      await holdUploads(tx);
      // Two presses close together would both read the same free name.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${user.id}, 0))`;
      const owned = await tx.publishedRule.findMany({
        where: { userId: user.id },
        select: { title: true },
      });
      return tx.publishedRule.create({
        data: {
          userId: user.id,
          title: nextCopyTitle(
            { title: source.title, isCopy: source.uneditedCopy },
            owned.map((rule) => rule.title),
          ),
          summary: source.summary,
          document,
          communityPlace: source.communityPlace ?? undefined,
          uneditedCopy: true,
        },
      });
    });
    try {
      await copyNamedUploadsForRule({
        document,
        sourceRuleId: source.id,
        destRuleId: newRule.id,
        userId: user.id,
      });
    } catch (err) {
      try {
        await prisma.publishedRule.delete({ where: { id: newRule.id } });
      } catch (delErr) {
        logRouteError("rules.byId.duplicate", requestId, delErr, {
          phase: "rollbackDuplicateAfterCopyFailure",
        });
      }
      throw err;
    }

    return NextResponse.json({
      rule: {
        id: newRule.id,
        title: newRule.title,
        summary: newRule.summary,
        createdAt: newRule.createdAt,
        updatedAt: newRule.updatedAt,
      },
    });
  },
);
