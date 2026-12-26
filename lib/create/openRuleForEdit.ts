import { fetchAuthSession, loadPublishedRuleDetail } from "./api";
import {
  storedRuleFromDetail,
  type StoredLastPublishedRule,
} from "./lastPublishedRule";
import { timeLimit } from "./timeLimit";

const ANSWER_TIMEOUT_MS = 30_000;

/**
 * `closed`: the server says this person cannot save to the Rule. It was
 * deleted, or it belongs to someone else; on purpose the server does not say
 * which. `document` is there when they can still read it. `loggedOut`: it may
 * be theirs once they are logged in. `failed`: nobody knows, so nothing may be
 * thrown away.
 */
export type OpenRuleForEditResult =
  | { outcome: "open"; rule: StoredLastPublishedRule }
  | { outcome: "closed"; document?: unknown }
  | { outcome: "loggedOut" | "failed" };

async function askForRule(
  id: string,
): Promise<Exclude<OpenRuleForEditResult, { outcome: "loggedOut" }>> {
  const loaded = await loadPublishedRuleDetail(id);
  if (loaded.ok === false) {
    return { outcome: loaded.reason === "notFound" ? "closed" : "failed" };
  }
  const { rule, viewerIsOwner } = loaded.detail;
  if (!viewerIsOwner) return { outcome: "closed", document: rule.document };
  const stored = storedRuleFromDetail(rule);
  return stored ? { outcome: "open", rule: stored } : { outcome: "failed" };
}

async function askForRuleAndLogin(id: string): Promise<OpenRuleForEditResult> {
  const answer = await askForRule(id);
  if (answer.outcome !== "closed") return answer;
  const session = await fetchAuthSession();
  if (session.failed) return { outcome: "failed" };
  if (!session.user) return { outcome: "loggedOut" };
  // They may have logged in between the two requests.
  return askForRule(id);
}

/**
 * Loads a finished Rule for its owner, or says why it cannot be edited. A save
 * waits for this, so no answer counts as `failed` after half a minute.
 */
export async function openRuleForEdit(
  id: string,
): Promise<OpenRuleForEditResult> {
  const limit = timeLimit(ANSWER_TIMEOUT_MS);
  try {
    return await Promise.race([
      askForRuleAndLogin(id),
      new Promise<OpenRuleForEditResult>((resolve) => {
        limit.signal.addEventListener("abort", () =>
          resolve({ outcome: "failed" }),
        );
      }),
    ]);
  } finally {
    limit.clear();
  }
}
