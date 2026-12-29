import { isDeepStrictEqual } from "node:util";
import type { Prisma } from "@prisma/client";
import { withoutHowToSuggestChanges } from "../create/howToSuggestChanges";
import { withoutPickedPlace } from "../create/publishedRuleAnalytics";
import { withoutExtraSections } from "../create/withoutExtraSections";

/** The newest Rule this account already has with exactly this content. */
export async function savedRuleWithContent(
  db: Prisma.TransactionClient,
  userId: string,
  body: { title: string; summary: string | null; document: unknown },
  since?: Date,
) {
  const candidates = await db.publishedRule.findMany({
    where: {
      userId,
      title: body.title,
      summary: body.summary,
      ...(since ? { createdAt: { gte: since } } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      summary: true,
      createdAt: true,
      document: true,
    },
  });
  return candidates.find((rule) =>
    isDeepStrictEqual(
      withoutHowToSuggestChanges(
        withoutExtraSections(withoutPickedPlace(rule.document)),
      ),
      withoutHowToSuggestChanges(body.document),
    ),
  );
}
