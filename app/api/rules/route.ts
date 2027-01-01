import { isDeepStrictEqual } from "node:util";
import { Prisma, type PublishedRule } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/server/db";
import {
  listListedPublishedRules,
  toAgreement,
} from "../../../lib/server/publishedRules";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../lib/server/env";
import {
  hashSessionToken,
  hashRuleClaimToken,
  newSessionToken,
  ruleClaimTokenForFinish,
  ruleIdForFinish,
} from "../../../lib/server/hash";
import {
  sendFirstInvite,
  whileMarkedSending,
} from "../../../lib/server/inviteSending";
import { anonymousPublishBrowserId } from "../../../lib/server/anonymousPublish";
import {
  rateLimitCoolingDown,
  rateLimitHits,
  rateLimitKey,
} from "../../../lib/server/rateLimit";
import {
  conflict,
  dbUnavailable,
  filesMissing,
  internalError,
  rateLimited,
  serverMisconfigured,
} from "../../../lib/server/responses";
import { logRouteError } from "../../../lib/server/requestId";
import { stakeholderInviteVerifyUrl } from "../../../lib/server/ruleStakeholderInviteOps";
import { STAKEHOLDER_INVITE_TTL_MS } from "../../../lib/server/ruleStakeholders";
import { getSessionUser } from "../../../lib/server/session";
import { refuseUnlessShownAccount } from "../../../lib/server/shownAccount";
import { issueGuestRuleClaimCookie } from "../../../lib/server/guestRuleClaim";
import { linkUploadsToRule } from "../../../lib/server/uploads/linkUploads";
import { missingFiles } from "../../../lib/server/uploads/missingFiles";
import { holdUploads } from "../../../lib/server/uploads/uploadsLock";
import { withoutMissingLogo } from "../../../lib/server/uploads/withoutMissingLogo";
import { invitedPeople } from "../../../lib/create/parseInviteEmails";
import { apiRoute } from "../../../lib/server/apiRoute";
import { getPublicOrigin } from "../../../lib/server/publicOrigin";
import {
  publishRuleBodySchema,
  uniqueStakeholderEmailsForPublish,
} from "../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../lib/server/validation/zodHttp";
import { publishedRuleAnalyticsColumns } from "../../../lib/server/publishedRulePersist";
import { rulePlaceColumn } from "../../../lib/server/rulePlace";
import {
  deleteRuleDraftForUser,
  type DraftVersion,
} from "../../../lib/server/ruleDrafts";
import { savedRuleWithContent } from "../../../lib/server/savedRules";
import {
  ACCOUNT_INVITE_CAP_MESSAGE,
  ACCOUNT_RULE_CAP_MESSAGE,
  accountMayStartRule,
  capReached,
  consumeAccountInvites,
  consumeAccountNewRule,
  overReaderCap,
  readerCapReached,
} from "../../../lib/server/accountCaps";
import { countFinishedRule } from "../../../lib/server/weeklyCounts";

/** One anonymous publish per browser per minute. */
const ANONYMOUS_PUBLISH_BROWSER_MIN_INTERVAL_MS = 60_000;
/** Workshop rooms share an IP; allow several tables without opening a flood. */
const ANONYMOUS_PUBLISH_IP_MAX_HITS = 8;
const ANONYMOUS_PUBLISH_IP_WINDOW_MS = 60_000;

const DRAFT_DELETE_ATTEMPTS = 3;
const STAKEHOLDER_PUBLISH_MIN_INTERVAL_MS = 60_000;
/** Each one is its own connection, and a mail server refuses too many. */
const INVITE_MAILS_AT_ONCE = 5;
/** Room for 300 people, behind another press doing the same. */
const PUBLISH_TRANSACTION_TIMEOUT_MS = 20_000;

/** How far back a finish that lost its answer is still recognized. */
const REPEATED_PUBLISH_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * The same account pressing Finish again with the same Rule, usually because
 * the first answer never arrived. Saving it again would leave two Rules and
 * invite everyone twice.
 */
function ruleAlreadySaved(
  db: Prisma.TransactionClient,
  userId: string,
  body: { title: string; summary: string | null; document: unknown },
) {
  return savedRuleWithContent(
    db,
    userId,
    body,
    new Date(Date.now() - REPEATED_PUBLISH_WINDOW_MS),
  );
}

type GuestFinish = {
  /** Missing from pages older than the id. Each of their presses adds a Rule. */
  finishId: string | undefined;
  /** By the browser's clock. Always there with a `finishId`. */
  finishPressedAt: Date | undefined;
  pepper: string;
  claimTokenHash: string;
  content: {
    title: string;
    summary: string | null;
    document: Prisma.InputJsonValue;
  } & ReturnType<typeof publishedRuleAnalyticsColumns> &
    Awaited<ReturnType<typeof rulePlaceColumn>>;
  browserId: string;
  ip: string;
};

type SavedGuestFinish =
  | { outcome: "saved"; rule: PublishedRule; logoRemoved: boolean }
  /** Changed or agreed since, or saved by a newer press. Left alone. */
  | { outcome: "kept"; rule: PublishedRule }
  | { outcome: "onAccount" }
  | { outcome: "filesMissing"; files: string[] }
  | { outcome: "limited"; retryAfterMs: number };

/** The same press sent twice. Nobody agreed since, or its answer must say so. */
function isSamePress(rule: PublishedRule, finish: GuestFinish): boolean {
  const { title, summary, document, communityPlace } = finish.content;
  return (
    rule.claimTokenHash === finish.claimTokenHash &&
    rule.agreementRecordedAt === null &&
    rule.finishPressedAt?.getTime() === finish.finishPressedAt?.getTime() &&
    // Not as text: the database puts the keys in its own order.
    isDeepStrictEqual(
      [rule.title, rule.summary, rule.document, rule.communityPlace],
      [
        title,
        summary,
        document,
        communityPlace === Prisma.DbNull ? null : communityPlace,
      ],
    )
  );
}

/**
 * A guest's Finish. When an earlier press saved the Rule and its answer never
 * arrived, this one finds it, and adds no Rule for the limits to count.
 */
async function saveGuestFinish(
  db: Prisma.TransactionClient,
  sent: GuestFinish,
): Promise<SavedGuestFinish> {
  const { finishId, finishPressedAt, pepper, claimTokenHash } = sent;
  const id = finishId ? ruleIdForFinish(finishId, pepper) : undefined;
  await holdUploads(db);
  const { document, logoRemoved } = await withoutMissingLogo(
    db,
    sent.content.document,
  );
  const content = { ...sent.content, document };
  const files = await missingFiles(db, document);
  if (id) {
    // A press at the same moment waits here, then finds the Rule of the first.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
    const earlier = await db.publishedRule.findUnique({ where: { id } });
    if (earlier) {
      if (
        files.length > 0 &&
        earlier.claimTokenHash === claimTokenHash &&
        !isSamePress(earlier, { ...sent, content })
      ) {
        return { outcome: "filesMissing", files };
      }
      // Every change someone makes moves `updatedAt`, so a Rule where it still
      // equals `createdAt` holds what Finish saved. Writing it back keeps that
      // true. Counting and place matching leave it alone for the same reason.
      // The lock lets presses in as they arrive, so a delayed one with older
      // answers can come last. Only its time shows that.
      const { count } = await db.publishedRule.updateMany({
        where: {
          id,
          claimTokenHash,
          userId: null,
          agreementRecordedAt: null,
          updatedAt: earlier.createdAt,
          finishPressedAt: { lt: finishPressedAt },
        },
        data: { ...content, finishPressedAt, updatedAt: earlier.createdAt },
      });
      const rule = await db.publishedRule.findUniqueOrThrow({ where: { id } });
      if (count > 0 || isSamePress(rule, { ...sent, content })) {
        return { outcome: "saved", rule, logoRemoved };
      }
      return rule.claimTokenHash === claimTokenHash
        ? { outcome: "kept", rule }
        : { outcome: "onAccount" };
    }
  }

  if (files.length > 0) return { outcome: "filesMissing", files };

  const rlIp = rateLimitHits(
    `publish-anonymous-ip:${sent.ip}`,
    ANONYMOUS_PUBLISH_IP_MAX_HITS,
    ANONYMOUS_PUBLISH_IP_WINDOW_MS,
  );
  if (rlIp.ok === false) {
    return { outcome: "limited", retryAfterMs: rlIp.retryAfterMs };
  }
  const rlBrowser = rateLimitKey(
    `publish-anonymous-browser:${sent.browserId}`,
    ANONYMOUS_PUBLISH_BROWSER_MIN_INTERVAL_MS,
  );
  if (rlBrowser.ok === false) {
    return { outcome: "limited", retryAfterMs: rlBrowser.retryAfterMs };
  }

  const now = new Date();
  const rule = await db.publishedRule.create({
    data: {
      ...(id ? { id } : {}),
      userId: null,
      claimTokenHash,
      finishPressedAt,
      ...content,
      createdAt: now,
      updatedAt: now,
    },
  });
  return { outcome: "saved", rule, logoRemoved };
}

/**
 * The rule is already saved. Retry clearing the source draft so Profile does
 * not keep showing it as in progress. A leftover draft is logged, not a
 * failed publish. The mails take minutes, so the person may have saved a newer
 * draft by now: that one stays, and so does any draft the page did not name.
 */
async function deleteDraftAfterPublish(
  userId: string,
  requestId: string,
  source: DraftVersion | undefined,
  document: unknown,
): Promise<void> {
  if (!source) return;
  let lastError: unknown;
  for (let attempt = 0; attempt < DRAFT_DELETE_ATTEMPTS; attempt += 1) {
    try {
      await deleteRuleDraftForUser(userId, source, document);
      return;
    } catch (err) {
      lastError = err;
    }
  }
  logRouteError("rules.publish", requestId, lastError, {
    phase: "deleteRuleDraftForUser",
  });
}

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

export const GET = apiRoute("rules.list", async (request: NextRequest) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const { searchParams } = new URL(request.url);
  const take = Math.min(Number(searchParams.get("limit") ?? "50") || 50, 100);

  const rules = await listListedPublishedRules(take);
  if (rules === null) {
    return internalError("Failed to list rules");
  }

  return NextResponse.json({ rules });
});

export const POST = apiRoute(
  "rules.publish",
  async (request: NextRequest, _ctx, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    const refused = refuseUnlessShownAccount(request, user?.id ?? null);
    if (refused) return refused;

    const parsedBody = await readLimitedJson(request);
    if (parsedBody.ok === false) {
      return parsedBody.response;
    }

    const validated = publishRuleBodySchema.safeParse(parsedBody.value);
    if (!validated.success) {
      return jsonFromZodError(validated.error);
    }

    const {
      title,
      summary,
      communityPlace,
      stakeholderEmails,
      inviteMessage,
      draft,
      finishId,
      finishPressedAt,
    } = validated.data;
    let { document } = validated.data;
    if (overReaderCap(stakeholderEmails, user?.email)) {
      return readerCapReached();
    }

    if (!user) {
      let pepper: string;
      try {
        pepper = getSessionPepper();
      } catch (err) {
        logRouteError("rules.publish", requestId, err, {
          phase: "getSessionPepper",
        });
        return serverMisconfigured();
      }

      const claimToken = finishId
        ? ruleClaimTokenForFinish(finishId, pepper)
        : newSessionToken();
      const finish: GuestFinish = {
        finishId,
        finishPressedAt,
        pepper,
        claimTokenHash: hashRuleClaimToken(claimToken, pepper),
        content: {
          title,
          summary,
          document: document as Prisma.InputJsonValue,
          ...publishedRuleAnalyticsColumns(document),
          ...(await rulePlaceColumn(document, communityPlace)),
        },
        browserId: await anonymousPublishBrowserId(),
        ip: clientIp(request),
      };
      const saved = await prisma.$transaction(
        (tx) => saveGuestFinish(tx, finish),
        { timeout: PUBLISH_TRANSACTION_TIMEOUT_MS },
      );
      if (saved.outcome === "limited") return rateLimited(saved.retryAfterMs);
      if (saved.outcome === "onAccount") {
        return conflict("This Rule is saved in an account");
      }
      if (saved.outcome === "filesMissing") return filesMissing(saved.files);
      const { rule } = saved;
      await countFinishedRule(rule.id);

      try {
        await issueGuestRuleClaimCookie(claimToken);
      } catch (err) {
        logRouteError("rules.publish", requestId, err, {
          phase: "issueGuestRuleClaimCookie",
        });
      }

      await linkUploadsToRule({
        ruleId: rule.id,
        document: rule.document,
        userId: null,
      });

      return NextResponse.json({
        rule: {
          id: rule.id,
          title: rule.title,
          summary: rule.summary,
          createdAt: rule.createdAt,
          ...(saved.outcome === "kept"
            ? {
                document: rule.document,
                agreement: toAgreement(rule),
              }
            : {}),
        },
        ...(saved.outcome === "kept"
          ? { kept: true }
          : saved.logoRemoved
            ? { logoRemoved: true }
            : {}),
      });
    }

    // Before the look for the same Rule, which was saved without the logo.
    let logoRemoved: boolean;
    ({ document, logoRemoved } = await withoutMissingLogo(prisma, document));

    const alreadySavedResponse = async (saved: {
      id: string;
      title: string;
      summary: string | null;
      createdAt: Date;
    }) => {
      // The first request may have stopped before it did this.
      await linkUploadsToRule({ ruleId: saved.id, document, userId: user.id });
      await deleteDraftAfterPublish(user.id, requestId, draft, document);
      return NextResponse.json({
        rule: {
          id: saved.id,
          title: saved.title,
          summary: saved.summary,
          createdAt: saved.createdAt,
        },
        alreadySaved: true,
        ...(logoRemoved ? { logoRemoved: true } : {}),
      });
    };

    const saved = await ruleAlreadySaved(prisma, user.id, {
      title,
      summary,
      document,
    });
    if (saved) return alreadySavedResponse(saved);

    const files = await missingFiles(prisma, document);
    if (files.length > 0) return filesMissing(files);

    // Looked at first so that a refused Rule uses up no invitations.
    if (!(await accountMayStartRule(user.id))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    const listedEmails = uniqueStakeholderEmailsForPublish(
      stakeholderEmails,
      user.email,
    );
    const inviteEmails = invitedPeople(listedEmails, user.email);

    if (inviteEmails.length > 0) {
      const accountKey = `publish-stakeholders-account:${user.id}`;
      const invitesAllowed =
        rateLimitCoolingDown(accountKey, STAKEHOLDER_PUBLISH_MIN_INTERVAL_MS) ||
        (await consumeAccountInvites(user.id, inviteEmails.length));
      if (!invitesAllowed) {
        return capReached(ACCOUNT_INVITE_CAP_MESSAGE);
      }
      const rl = rateLimitKey(accountKey, STAKEHOLDER_PUBLISH_MIN_INTERVAL_MS);
      if (rl.ok === false) {
        return rateLimited(rl.retryAfterMs);
      }
    }

    if (!(await consumeAccountNewRule(user.id))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    let pepper = "";
    if (inviteEmails.length > 0) {
      try {
        pepper = getSessionPepper();
      } catch (err) {
        logRouteError("rules.publish", requestId, err, {
          phase: "getSessionPepper",
        });
        return serverMisconfigured();
      }
    }

    const placeColumn = await rulePlaceColumn(document, communityPlace);
    const expiresAt = new Date(Date.now() + STAKEHOLDER_INVITE_TTL_MS);
    const stored = await prisma.$transaction(
      async (tx) => {
        await holdUploads(tx);
        const checked = await withoutMissingLogo(tx, document);
        if (checked.logoRemoved) ({ document, logoRemoved } = checked);
        // Two presses close together both pass the look above.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${user.id}, 0))`;
        const twin = await ruleAlreadySaved(tx, user.id, {
          title,
          summary,
          document,
        });
        if (twin) return { twin };
        const files = await missingFiles(tx, document);
        if (files.length > 0) return { files };

        const created = await tx.publishedRule.create({
          data: {
            userId: user.id,
            title,
            summary,
            document: document as Prisma.InputJsonValue,
            ...publishedRuleAnalyticsColumns(document),
            ...placeColumn,
          },
        });
        const toSend: { id: string; email: string; token: string }[] = [];
        for (const email of inviteEmails) {
          const token = newSessionToken();
          const row = await tx.ruleStakeholder.create({
            data: {
              ruleId: created.id,
              email,
              invitedByUserId: user.id,
              inviteTokenHash: hashSessionToken(token, pepper),
              inviteExpiresAt: expiresAt,
              sendingAt: new Date(),
            },
          });
          toSend.push({ id: row.id, email, token });
        }
        return { rule: created, invites: toSend };
      },
      { timeout: PUBLISH_TRANSACTION_TIMEOUT_MS },
    );
    if ("twin" in stored) return alreadySavedResponse(stored.twin);
    if ("files" in stored) return filesMissing(stored.files);
    const { rule, invites } = stored;
    await countFinishedRule(rule.id);

    // Before the mails, which can take minutes: a server that stops halfway
    // must not leave the files without their Rule.
    await linkUploadsToRule({
      ruleId: rule.id,
      document,
      userId: user.id,
    });

    const origin = getPublicOrigin(request);
    const failed = new Set(
      listedEmails.filter((email) => !inviteEmails.includes(email)),
    );
    const unsettledIds = new Set(invites.map((inv) => inv.id));
    const waiting = [...invites];
    const sendWaiting = async () => {
      for (let inv = waiting.shift(); inv; inv = waiting.shift()) {
        const outcome = await sendFirstInvite({
          id: inv.id,
          ruleId: rule.id,
          mail: {
            to: inv.email,
            verifyUrl: stakeholderInviteVerifyUrl(origin, inv.token),
            origin,
            communityName: title,
            inviterEmail: user.email,
            message: inviteMessage,
            summary,
            document,
          },
          scope: "rules.publish",
          requestId,
        });
        if (outcome === "failed") failed.add(inv.email);
        unsettledIds.delete(inv.id);
      }
    };
    if (invites.length > 0) {
      await whileMarkedSending(rule.id, unsettledIds, () =>
        Promise.all(Array.from({ length: INVITE_MAILS_AT_ONCE }, sendWaiting)),
      );
    }
    const failedEmails = listedEmails.filter((email) => failed.has(email));

    await deleteDraftAfterPublish(user.id, requestId, draft, document);

    return NextResponse.json({
      rule: {
        id: rule.id,
        title: rule.title,
        summary: rule.summary,
        createdAt: rule.createdAt,
      },
      ...(failedEmails.length > 0 ? { failedEmails } : {}),
      ...(logoRemoved ? { logoRemoved: true } : {}),
    });
  },
);
