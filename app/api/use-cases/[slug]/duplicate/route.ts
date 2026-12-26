import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import messages from "../../../../../messages/en/index";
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
import { getSessionUser } from "../../../../../lib/server/session";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { resolveUseCaseCompletedRule } from "../../../../../lib/useCaseCompletedRule";
import { isUseCaseDetailSlug } from "../../../../../lib/useCaseSyntheticPost";
import { normalizePublishedDocumentForEdit } from "../../../../../lib/create/normalizePublishedDocumentForEdit";
import { findCopiedNameHit } from "../../../../../lib/create/copiedRuleDocument";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";
import { makeCopyRuleBodySchema } from "../../../../../lib/server/validation/createFlowSchemas";

type RouteContext = { params: Promise<{ slug: string }> };

export const POST = apiRoute<RouteContext>(
  "useCases.bySlug.duplicate",
  async (request, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { slug } = await context.params;
    if (!isUseCaseDetailSlug(slug)) {
      return notFound();
    }

    const resolved = resolveUseCaseCompletedRule(
      slug,
      messages.pages.useCasesCompletedRules,
    );
    if (!resolved) {
      return notFound();
    }

    const body = await readLimitedJson(request);
    if (body.ok === false) return body.response;
    const parsed = makeCopyRuleBodySchema.safeParse(body.value);
    if (!parsed.success) return jsonFromZodError(parsed.error);

    if (!(await consumeAccountNewRule(user.id))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    const { fixture } = resolved;
    const document = normalizePublishedDocumentForEdit(fixture.document);
    const newRule = await prisma.publishedRule.create({
      data: {
        userId: user.id,
        title: parsed.data.title,
        summary: null,
        document: document as Prisma.InputJsonValue,
        uneditedCopy: true,
      },
    });

    return NextResponse.json({
      rule: {
        id: newRule.id,
        title: newRule.title,
        summary: newRule.summary,
        document,
        copiedFromTitle: fixture.title,
        copiedNameHit: findCopiedNameHit(
          document,
          fixture.title,
          fixture.shortName,
        ),
        createdAt: newRule.createdAt,
        updatedAt: newRule.updatedAt,
      },
    });
  },
);
