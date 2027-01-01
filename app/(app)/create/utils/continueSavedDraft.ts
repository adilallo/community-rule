import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import draftQuestion from "../../../../messages/en/components/draftQuestion.json";
import profile from "../../../../messages/en/pages/profile.json";
import type { CoreValueDetailEntry, CreateFlowState } from "../types";
import { canonicalJson } from "../../../../lib/create/canonicalJson";
import {
  createFlowStateHasProgress,
  omitEphemeralCreateFlowDraftFields,
  sameCreateFlowDraftSnapshot,
} from "../../../../lib/create/draftHydrationUtils";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleEditWouldReplaceDraft,
} from "../../../../lib/create/beginEditingPublishedRule";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import {
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import { readAnonymousCreateFlowStateUntracked } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { clearCardWordsOf, readCardWordsOf } from "./openCardStorage";
import { readAccountDraft } from "./readAccountDraft";
import { readStagedLogo } from "./readStagedLogo";
import {
  mayTouchCardWordsSavedFor,
  takeBackCardWordsOf,
} from "./savedDraftWords";
import { seedContinuedDraftLocalStorage } from "./seedContinuedDraftLocalStorage";

/** Everything that goes when a draft in this browser is replaced. */
type BrowserDraft = {
  answers: CreateFlowState;
  /** Can be newer than `answers`, or not stored at all. Empty on Profile. */
  onScreen: CreateFlowState;
  valueDetails: Record<string, CoreValueDetailEntry>;
  /** Only this draft's. Words of other Rules stay, so no question counts them. */
  cardWords: string;
  stagedLogo: string | null;
};

/** The finished Rules being edited, and `undefined` for a new one. */
function ownersOfWords(drafts: CreateFlowState[]): (string | undefined)[] {
  const owners = drafts
    .filter(createFlowStateHasProgress)
    .map((draft) => draft.editingPublishedRuleId);
  return owners.length > 0 ? owners : [undefined];
}

/** The logo is the one part that takes a wait, so the caller reads it first. */
function browserDraftWith(
  stagedLogo: string | null,
  onScreen: CreateFlowState = {},
): BrowserDraft {
  // Untracked: after a no, this tab must not write over another tab's draft.
  const answers = readAnonymousCreateFlowStateUntracked();
  return {
    answers,
    onScreen,
    valueDetails: readCoreValueDetailsFromLocalStorage(),
    cardWords: readCardWordsOf(ownersOfWords([answers, onScreen])),
    stagedLogo,
  };
}

function isSameBrowserDraft(a: BrowserDraft, b: BrowserDraft): boolean {
  return (
    sameCreateFlowDraftSnapshot(a.answers, b.answers) &&
    sameCreateFlowDraftSnapshot(a.onScreen, b.onScreen) &&
    canonicalJson(a.valueDetails) === canonicalJson(b.valueDetails) &&
    a.cardWords === b.cardWords &&
    a.stagedLogo === b.stagedLogo
  );
}

/**
 * Replaces the draft in this browser, and asks first when that loses something.
 * Another tab can change the draft during any wait here, and a yes only covers
 * the draft it was asked about, so a changed draft is decided on anew. Nothing
 * may wait between the last look and `write`.
 *
 * @returns `false` when the draft stays as it is, also when `write` says so.
 */
export async function replaceBrowserDraft({
  onScreen,
  losesDraft,
  ask,
  write,
}: {
  /** Reads the answers on this page, where there are any. */
  onScreen?: () => CreateFlowState;
  losesDraft: (_found: BrowserDraft) => boolean | Promise<boolean>;
  ask: () => Promise<boolean>;
  write: () => boolean;
}): Promise<boolean> {
  const look = async () => {
    const stagedLogo = await readStagedLogo();
    return browserDraftWith(stagedLogo, onScreen?.());
  };
  let found = await look();
  for (;;) {
    const mustAsk = await losesDraft(found);
    if (mustAsk && !(await ask())) return false;
    const now = await look();
    if (isSameBrowserDraft(found, now)) {
      const isWritten = write();
      if (isWritten && mustAsk) {
        ownersOfWords([found.answers, found.onScreen]).forEach(
          clearCardWordsOf,
        );
      }
      return isWritten;
    }
    found = now;
  }
}

function accountDraftDiffers(
  serverState: CreateFlowState,
  { answers, valueDetails }: Pick<BrowserDraft, "answers" | "valueDetails">,
): boolean {
  const local = omitEphemeralCreateFlowDraftFields(answers);
  const hasAnonymousContent = Object.keys(local).length > 0;
  const hasDetails = Object.keys(valueDetails).length > 0;
  if (!hasAnonymousContent && !hasDetails) return false;

  if (hasAnonymousContent && !sameCreateFlowDraftSnapshot(local, serverState)) {
    return true;
  }
  if (hasDetails) {
    return !sameCreateFlowDraftSnapshot(
      { coreValueDetailsByChipId: valueDetails },
      {
        coreValueDetailsByChipId: serverState.coreValueDetailsByChipId ?? {},
      },
    );
  }
  return false;
}

/**
 * True when Continue would overwrite a different in-progress draft in this
 * browser. Empty storage, a currentStep/fill-only viewing write, and a snapshot
 * that already is the saved draft do not need a confirm.
 */
export function continueSavedDraftWouldReplaceBrowserDraft(
  serverState: CreateFlowState,
): boolean {
  return accountDraftDiffers(serverState, browserDraftWith(null));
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
  userId?: string,
): Promise<CreateFlowState | null> {
  let mayTakeBackWords = false;
  const read = async () => {
    const saved = await readSaved();
    mayTakeBackWords =
      saved !== null &&
      userId !== undefined &&
      (await mayTouchCardWordsSavedFor(userId));
    return saved;
  };
  let serverState = await read();
  if (!serverState) return null;
  const replaced = await replaceBrowserDraft({
    losesDraft: (found) =>
      serverState !== null && accountDraftDiffers(serverState, found),
    ask: async () => {
      const copy = profile.replaceDraft;
      const agreed = await requestConfirm({
        title: copy.title,
        description: copy.description,
        proceedText: copy.proceed,
        cancelText: copy.cancel,
        keepFirst: true,
      });
      if (!agreed) return false;
      serverState = await read();
      return serverState !== null;
    },
    write: () => {
      if (!serverState) return false;
      seedContinuedDraftLocalStorage(serverState);
      return true;
    },
  });
  if (!replaced) return null;
  // After the words of the draft it replaced are gone, or the two would mix.
  if (mayTakeBackWords && serverState && userId) {
    takeBackCardWordsOf(serverState, userId);
  }
  return serverState;
}

/**
 * True when nothing in the browser's draft is missing from the account, so
 * replacing it loses nothing. False when the account cannot be read.
 */
async function accountHoldsBrowserDraft(
  found: BrowserDraft,
  userId: string | undefined,
): Promise<boolean> {
  if (found.cardWords || found.stagedLogo) return false;
  const account = await readAccountDraft(userId);
  return (
    account.ok &&
    account.draft !== null &&
    !accountDraftDiffers(account.draft, found)
  );
}

/**
 * True when the draft in this browser and on this page is the very version the
 * account holds, so opening a finished Rule over it loses nothing.
 */
export async function accountHoldsThisVersion(
  found: BrowserDraft,
  userId: string | undefined,
): Promise<boolean> {
  if (found.cardWords || found.stagedLogo) return false;
  const account = await readAccountDraft(userId);
  const saved = account.ok ? account.draft : null;
  if (!saved?.serverDraftRevision) return false;
  return (
    !accountDraftDiffers(saved, found) &&
    [found.answers, found.onScreen].every(
      (draft) =>
        draft.serverDraftRevision === saved.serverDraftRevision &&
        sameCreateFlowDraftSnapshot(draft, saved),
    )
  );
}

/** True when opening `rule` loses a draft or a logo in this browser. */
export function finishedRuleWouldReplaceDraft(
  rule: StoredLastPublishedRule,
  { answers, onScreen, valueDetails, stagedLogo }: BrowserDraft,
): boolean {
  const stored: CreateFlowState = {
    ...answers,
    ...(Object.keys(valueDetails).length > 0
      ? { coreValueDetailsByChipId: valueDetails }
      : {}),
  };
  const drafts = [stored, onScreen].filter(createFlowStateHasAnswers);
  // A logo leaves its name in the draft, so without a draft there is none.
  if (drafts.length === 0) return false;
  return (
    stagedLogo !== null ||
    drafts.some((draft) => publishedRuleEditWouldReplaceDraft(draft, rule))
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
  userId?: string,
): Promise<boolean> {
  return replaceBrowserDraft({
    losesDraft: async (found) =>
      finishedRuleWouldReplaceDraft(rule, found) &&
      !(await accountHoldsBrowserDraft(found, userId)),
    ask: () => {
      const { invite, keep } = draftQuestion;
      return requestConfirm({
        title: invite.title,
        description: invite.description,
        proceedText: invite.proceed,
        cancelText: keep,
        keepFirst: true,
      });
    },
    write: () => {
      writeLastPublishedRule(rule);
      seedContinuedDraftLocalStorage(
        createFlowStateForEditingPublishedRule(rule),
      );
      return true;
    },
  });
}
