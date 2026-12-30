import {
  forgetLastAccount,
  lastAccountId,
  nextCopy,
  ownCopy,
  PLAIN_COPY,
  withDraftCopy,
} from "../../../../lib/create/draftAccount";
import { forgetLogoDraft } from "../../../../lib/create/logoDraft";
import { clearPendingKeepRuleLogin } from "../../../../lib/create/pendingKeepRuleLogin";
import { clearLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { forgetKeptShare } from "../../../../lib/create/keptShare";
import { clearCreateFlowPersistedDrafts } from "./clearCreateFlowPersistedDrafts";
import { LAST_LOGIN_EMAIL_KEY } from "./lastLoginEmail";
import { clearCardWords } from "./openCardStorage";

const LEGACY_LIVE_KEY = "create-flow-state";
const LEGACY_DRAFT_KEY = "create-flow-draft";

/**
 * Drop every Rule the browser is holding: the anonymous draft, the words kept
 * on cards, last finished Rule, keep-this-rule prompt, what Share kept for a
 * login, the address last typed at Log in, and leftover pre-anonymous keys.
 * Does not `DELETE /api/drafts/me`. Call after Log out and Delete account.
 * What waits here for an account other than `userId` stays.
 */
export function clearBrowserRuleData(
  userId = lastAccountId() ?? undefined,
): void {
  const own = userId ? [ownCopy(userId), nextCopy(userId)] : [];
  for (const copy of [PLAIN_COPY, ...own]) {
    withDraftCopy(copy, () => {
      clearCreateFlowPersistedDrafts();
      clearCardWords(userId);
    });
  }
  own.forEach(forgetLogoDraft);
  forgetLastAccount();
  clearLastPublishedRule();
  clearPendingKeepRuleLogin();
  forgetKeptShare();
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_LIVE_KEY);
    window.localStorage.removeItem(LEGACY_DRAFT_KEY);
    window.sessionStorage.removeItem(LAST_LOGIN_EMAIL_KEY);
  } catch {
    // ignore
  }
}
