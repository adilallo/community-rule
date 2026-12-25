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
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { clearCardWords } from "./openCardStorage";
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

/**
 * Load a finished Rule into the browser for Invite your members, asking first
 * when that would replace another draft.
 *
 * @returns `false` when they chose to keep the browser draft (storage unchanged).
 */
export async function openRuleForInvitesFromProfile(
  rule: StoredLastPublishedRule,
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>,
): Promise<boolean> {
  const local = readAnonymousCreateFlowState();
  const localDetails = readCoreValueDetailsFromLocalStorage();
  const draft =
    Object.keys(localDetails).length > 0
      ? { ...local, coreValueDetailsByChipId: localDetails }
      : local;
  if (publishedRuleEditWouldReplaceDraft(draft, rule)) {
    const { invite, keep } = messages.draftQuestion;
    const agreed = await requestConfirm({
      title: invite.title,
      description: invite.description,
      proceedText: invite.proceed,
      cancelText: keep,
      keepFirst: true,
    });
    if (!agreed) return false;
  }
  writeLastPublishedRule(rule);
  seedContinuedDraftLocalStorage(createFlowStateForEditingPublishedRule(rule));
  return true;
}
