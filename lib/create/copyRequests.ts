import {
  DRAFT_SAVE_NETWORK_ERROR,
  jsonHeaders,
  PUBLISH_FAILED_FALLBACK,
  readApiErrorMessage,
  retryAfterFromResponse,
  safeParseJsonResponse,
} from "./apiAnswers";
import type { CopiedNameHit } from "./copiedRuleDocument";
import { noteCopiedRuleId } from "./copiedRuleIds";

export type MakeCopyRuleResult =
  | {
      ok: true;
      id: string;
      title: string;
      summary: string | null;
      document: Record<string, unknown>;
      copiedFromTitle: string;
      copiedNameHit: CopiedNameHit | null;
    }
  | {
      ok: false;
      error: string;
      status: number;
      /** Set when this account made a copy of the same Rule a moment ago. */
      retryAfterMs?: number;
    };

export type MakeCopyRuleFailure = Extract<MakeCopyRuleResult, { ok: false }>;

export function makeCopyPublishedRule(
  id: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy(
    `/api/rules/${encodeURIComponent(id)}/make-copy`,
    title,
    logoUrl,
  );
}

export function copyTeamRule(
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy("/api/team-rule/duplicate", title, logoUrl);
}

export function duplicateUseCaseTemplate(
  slug: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy(
    `/api/use-cases/${encodeURIComponent(slug)}/duplicate`,
    title,
    logoUrl,
  );
}

async function requestCopy(
  path: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: jsonHeaders,
      body: JSON.stringify({
        title,
        ...(logoUrl ? { communityAvatarUrl: logoUrl } : {}),
      }),
    });
    const data = (await safeParseJsonResponse(res)) as {
      rule?: {
        id: string;
        title: string;
        summary?: string | null;
        document?: Record<string, unknown>;
        copiedFromTitle?: string;
        copiedNameHit?: CopiedNameHit | null;
      };
    } | null;
    const rule = data && typeof data === "object" ? data.rule : undefined;
    const document = rule?.document;
    if (
      !res.ok ||
      !rule ||
      typeof rule.id !== "string" ||
      typeof rule.title !== "string" ||
      !document ||
      typeof document !== "object" ||
      Array.isArray(document)
    ) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      const msg =
        fromBody && fromBody !== "Request failed"
          ? fromBody
          : PUBLISH_FAILED_FALLBACK;
      return {
        ok: false as const,
        error: msg,
        status: res.status,
        retryAfterMs: retryAfterFromResponse(res, data),
      };
    }
    noteCopiedRuleId(rule.id);
    return {
      ok: true,
      id: rule.id,
      title: rule.title,
      summary: typeof rule.summary === "string" ? rule.summary : null,
      document,
      copiedFromTitle:
        typeof rule.copiedFromTitle === "string" ? rule.copiedFromTitle : "",
      copiedNameHit: rule.copiedNameHit ?? null,
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  }
}
