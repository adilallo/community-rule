import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import messages from "../../../../messages/en/index";
import type { CreateFlowState } from "../types";
import {
  omitEphemeralCreateFlowDraftFields,
  sameCreateFlowDraftSnapshot,
} from "../../../../lib/create/draftHydrationUtils";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleEditWouldReplaceDraft,
} from "../../../../lib/create/beginEditingPublishedRule";
import {
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import { readPendingCommunityAvatarFile } from "../../../../lib/create/pendingCommunityAvatarUpload";
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { clearCardWords, hasCardWords } from "./openCardStorage";
import { readAccountDraft } from "./readAccountDraft";
import { seedContinuedDraftLocalStorage } from "./seedContinuedDraftLocalStorage";

/**
 * True when Continue would overwrite a different in-progress draft in this
 * browser. Empty storage, a currentStep/fill-only viewing write, and a snapshot
 * that already is the saved draft do not need a confirm.
 */
export function continueSavedDraftWouldReplaceBrowserDraft(
  serverState: CreateFlowState,
): boolean {
  const local = omitEphemeralCreateFlowDraftFields(
    readAnonymousCreateFlowState(),
  );
  const localDetails = readCoreValueDetailsFromLocalStorage();
  const hasAnonymousContent = Object.keys(local).length > 0;
  const hasDetails = Object.keys(localDetails).length > 0;
  if (!hasAnonymousContent && !hasDetails) return false;

  if (hasAnonymousContent && !sameCreateFlowDraftSnapshot(local, serverState)) {
    return true;
  }
  if (hasDetails) {
    return !sameCreateFlowDraftSnapshot(
      { coreValueDetailsByChipId: localDetails },
      {
        coreValueDetailsByChipId: serverState.coreValueDetailsByChipId ?? {},
      },
    );
  }
  return false;
}

/**
 * Write the account draft into the browser after the person agrees, when a
 * different browser draft would be replaced. The question can stay open for
 * hours, so the draft is read again once it is answered.
 *
 * @returns the draft that was written, or `null` when the browser draft stays:
 * they kept it, or `readSaved` found no draft.
 */
export async function continueSavedDraftFromProfile(
  readSaved: () => Promise<CreateFlowState | null>,
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>,
): Promise<CreateFlowState | null> {
  let serverState = await readSaved();
  if (!serverState) return null;
  if (continueSavedDraftWouldReplaceBrowserDraft(serverState)) {
    const copy = messages.pages.profile.replaceDraft;
    const agreed = await requestConfirm({
      title: copy.title,
      description: copy.description,
      proceedText: copy.proceed,
      cancelText: copy.cancel,
    });
    if (!agreed) return null;
    serverState = await readSaved();
    if (!serverState) return null;
    clearCardWords();
  }
  seedContinuedDraftLocalStorage(serverState);
  return serverState;
}

/** A logo picked before there was a session. When nobody can tell, it counts. */
async function hasStagedLogo(): Promise<boolean> {
  try {
    return (await readPendingCommunityAvatarFile()) !== null;
  } catch {
    return true;
  }
}

/**
 * True when nothing in the browser's draft is missing from the account, so
 * replacing it loses nothing. False when the account cannot be read.
 */
async function accountHoldsBrowserDraft(): Promise<boolean> {
  const account = await readAccountDraft();
  if (!account.ok || !account.draft) return false;
  return (
    !continueSavedDraftWouldReplaceBrowserDraft(account.draft) &&
    !hasCardWords() &&
    !(await hasStagedLogo())
  );
}

/**
 * Load a finished Rule into the browser for **Invite your members**. Asks first
 * when that deletes a draft no other copy exists of. The account's draft is
 * neither deleted nor mixed into the Rule.
 *
 * @returns `false` when they kept their draft: nothing has changed.
 */
export async function openRuleForInvitesFromProfile(
  rule: StoredLastPublishedRule,
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>,
): Promise<boolean> {
  const details = readCoreValueDetailsFromLocalStorage();
  const draft: CreateFlowState = {
    ...readAnonymousCreateFlowState(),
    ...(Object.keys(details).length > 0
      ? { coreValueDetailsByChipId: details }
      : {}),
  };
  if (
    publishedRuleEditWouldReplaceDraft(draft, rule) &&
    !(await accountHoldsBrowserDraft())
  ) {
    const { invite, keep } = messages.draftQuestion;
    const agreed = await requestConfirm({
      title: invite.title,
      description: invite.description,
      proceedText: invite.proceed,
      cancelText: keep,
      keepFirst: true,
    });
    if (!agreed) return false;
    clearCardWords();
  }
  writeLastPublishedRule(rule);
  seedContinuedDraftLocalStorage(createFlowStateForEditingPublishedRule(rule));
  return true;
}
