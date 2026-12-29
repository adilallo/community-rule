import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import {
  ACCOUNT_RULE_CAP_MESSAGE,
  capReached,
  consumeAccountNewRule,
} from "../../../../../lib/server/accountCaps";
import {
  dbUnavailable,
  forbidden,
  notFound,
  rateLimited,
  unauthorized,
} from "../../../../../lib/server/responses";
import {
  getRuleReader,
  openFilesToInviteSession,
} from "../../../../../lib/server/session";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import {
  rateLimitKey,
  rateLimitRelease,
} from "../../../../../lib/server/rateLimit";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";
import {
  makeCopyRuleBodySchema,
  publishedRuleDocumentSchema,
} from "../../../../../lib/server/validation/createFlowSchemas";
import {
  findCopiedNameHit,
  stripCopiedRuleDocument,
} from "../../../../../lib/create/copiedRuleDocument";
import { copyNamedUploadsForRule } from "../../../../../lib/server/uploads/copyNamedUploads";
import { extractUploadIdsFromUnknown } from "../../../../../lib/server/uploads/extractUploadIds";
import { holdUploads } from "../../../../../lib/server/uploads/uploadsLock";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = apiRoute<RouteContext>(
  "rules.byId.makeCopy",
  async (request, context, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const { id } = await context.params;
    const { user, isInviteSession } = await getRuleReader(id);
    if (!user) {
      return unauthorized();
    }

    const body = await readLimitedJson(request);
    if (body.ok === false) return body.response;
    const parsed = makeCopyRuleBodySchema.safeParse(body.value);
    if (!parsed.success) return jsonFromZodError(parsed.error);

    const limitKey = `rule-make-copy:${user.id}:${id}`;
    const rl = rateLimitKey(limitKey, 60_000);
    if (rl.ok === false) {
      return rateLimited(rl.retryAfterMs);
    }

    let isSaved = false;
    try {
      const stakeholder = await prisma.ruleStakeholder.findFirst({
        where: { ruleId: id, userId: user.id },
        select: {
          id: true,
          rule: {
            select: {
              id: true,
              title: true,
              document: true,
              userId: true,
            },
          },
        },
      });
      if (!stakeholder) {
        return isInviteSession ? unauthorized() : notFound();
      }
      if (stakeholder.rule.userId === user.id) {
        return forbidden();
      }

      if (!(await consumeAccountNewRule(user.id))) {
        return capReached(ACCOUNT_RULE_CAP_MESSAGE);
      }

      const stripped = stripCopiedRuleDocument(stakeholder.rule.document);
      const documentParsed = publishedRuleDocumentSchema.safeParse(stripped);
      if (!documentParsed.success) {
        return jsonFromZodError(documentParsed.error);
      }

      const copiedNameHit = findCopiedNameHit(
        documentParsed.data,
        stakeholder.rule.title,
      );

      const [, newRule] = await prisma.$transaction([
        holdUploads(prisma),
        prisma.publishedRule.create({
          data: {
            userId: user.id,
            title: parsed.data.title,
            summary: null,
            document: documentParsed.data as Prisma.InputJsonValue,
            uneditedCopy: true,
          },
        }),
      ]);
      isSaved = true;
      let document: unknown;
      try {
        document = await copyNamedUploadsForRule({
          document: documentParsed.data,
          sourceRuleId: stakeholder.rule.id,
          destRuleId: newRule.id,
          userId: user.id,
        });
      } catch (err) {
        try {
          await prisma.publishedRule.delete({ where: { id: newRule.id } });
          isSaved = false;
        } catch (delErr) {
          logRouteError("rules.byId.makeCopy", requestId, delErr, {
            phase: "rollbackMakeCopyAfterCopyFailure",
          });
        }
        throw err;
      }

      if (isInviteSession) {
        // A file that was not copied keeps its id, and may be another Rule's.
        const named = extractUploadIdsFromUnknown(documentParsed.data);
        await openFilesToInviteSession(
          extractUploadIdsFromUnknown(document).filter(
            (fileId) => !named.includes(fileId),
          ),
        );
      }

      return NextResponse.json({
        rule: {
          id: newRule.id,
          title: newRule.title,
          summary: newRule.summary,
          document,
          copiedFromTitle: stakeholder.rule.title,
          copiedNameHit,
          createdAt: newRule.createdAt,
          updatedAt: newRule.updatedAt,
        },
      });
    } finally {
      if (!isSaved) rateLimitRelease(limitKey);
    }
  },
);
