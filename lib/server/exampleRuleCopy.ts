import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { CopiedNameHit } from "../create/copiedRuleDocument";
import {
  ACCOUNT_RULE_CAP_MESSAGE,
  capReached,
  consumeAccountNewRule,
} from "./accountCaps";
import { prisma } from "./db";
import { rateLimitKey, rateLimitRelease } from "./rateLimit";
import { rateLimited } from "./responses";
import { holdUploads } from "./uploads/uploadsLock";
import { makeCopyRuleBodySchema } from "./validation/createFlowSchemas";
import { readLimitedJson } from "./validation/requestBody";
import { jsonFromZodError } from "./validation/zodHttp";

/**
 * Saves a copy of a Rule the site itself shows, under the name in the request.
 * One a minute: someone who left before the answer came may not know of the
 * first.
 */
export async function saveExampleCopy(
  request: NextRequest,
  userId: string,
  {
    document,
    copiedFromTitle,
    copiedNameHit,
  }: {
    document: Record<string, unknown>;
    copiedFromTitle: string;
    copiedNameHit: CopiedNameHit | null;
  },
): Promise<NextResponse> {
  const body = await readLimitedJson(request);
  if (body.ok === false) return body.response;
  const parsed = makeCopyRuleBodySchema.safeParse(body.value);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const limitKey = `example-rule-copy:${userId}:${copiedFromTitle}`;
  const rl = rateLimitKey(limitKey, 60_000);
  if (rl.ok === false) return rateLimited(rl.retryAfterMs);

  let isSaved = false;
  try {
    if (!(await consumeAccountNewRule(userId))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    const [, newRule] = await prisma.$transaction([
      holdUploads(prisma),
      prisma.publishedRule.create({
        data: {
          userId,
          title: parsed.data.title,
          summary: null,
          document: document as Prisma.InputJsonValue,
          uneditedCopy: true,
        },
      }),
    ]);
    isSaved = true;

    return NextResponse.json({
      rule: {
        id: newRule.id,
        title: newRule.title,
        summary: newRule.summary,
        document,
        copiedFromTitle,
        copiedNameHit,
        createdAt: newRule.createdAt,
        updatedAt: newRule.updatedAt,
      },
    });
  } finally {
    if (!isSaved) rateLimitRelease(limitKey);
  }
}
