import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import messages from "../../../../messages/en/index";
import type { CoreValueDetailEntry, CreateFlowState } from "../types";
import { canonicalJson } from "../../../../lib/create/canonicalJson";
import {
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
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { clearCardWords, readCardWords } from "./openCardStorage";
import { readAccountDraft } from "./readAccountDraft";
import { readStagedLogo } from "./readStagedLogo";
import { seedContinuedDraftLocalStorage } from "./seedContinuedDraftLocalStorage";

/** Everything that goes when a draft in this browser is replaced. */
type BrowserDraft = {
  answers: CreateFlowState;
  valueDetails: Record<string, CoreValueDetailEntry>;
  cardWords: string;
  stagedLogo: string | null;
};

/** The logo is the one part that takes a wait, so the caller reads it first. */
function browserDraftWith(stagedLogo: string | null): BrowserDraft {
  return {
    answers: readAnonymousCreateFlowState(),
    valueDetails: readCoreValueDetailsFromLocalStorage(),
    cardWords: readCardWords(),
    stagedLogo,
  };
}

function isSameBrowserDraft(a: BrowserDraft, b: BrowserDraft): boolean {
  return (
    sameCreateFlowDraftSnapshot(a.answers, b.answers) &&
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
 * @returns `false` when the draft stays as it is.
 */
async function replaceBrowserDraft({
  losesDraft,
  ask,
  write,
}: {
  losesDraft: (_found: BrowserDraft) => boolean | Promise<boolean>;
  ask: () => Promise<boolean>;
  write: () => void;
}): Promise<boolean> {
  let found = browserDraftWith(await readStagedLogo());
  for (;;) {
    const mustAsk = await losesDraft(found);
    if (mustAsk && !(await ask())) return false;
    const now = browserDraftWith(await readStagedLogo());
    if (isSameBrowserDraft(found, now)) {
      if (mustAsk) clearCardWords();
      write();
      return true;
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
): Promise<CreateFlowState | null> {
  let serverState = await readSaved();
  if (!serverState) return null;
  const replaced = await replaceBrowserDraft({
    losesDraft: (found) =>
      serverState !== null && accountDraftDiffers(serverState, found),
    ask: async () => {
      const copy = messages.pages.profile.replaceDraft;
      const agreed = await requestConfirm({
        title: copy.title,
        description: copy.description,
        proceedText: copy.proceed,
        cancelText: copy.cancel,
      });
      if (!agreed) return false;
      serverState = await readSaved();
      return serverState !== null;
    },
    write: () => {
      if (serverState) seedContinuedDraftLocalStorage(serverState);
    },
  });
  return replaced ? serverState : null;
}

/**
 * True when nothing in the browser's draft is missing from the account, so
 * replacing it loses nothing. False when the account cannot be read.
 */
async function accountHoldsBrowserDraft(found: BrowserDraft): Promise<boolean> {
  if (found.cardWords || found.stagedLogo) return false;
  const account = await readAccountDraft();
  return (
    account.ok &&
    account.draft !== null &&
    !accountDraftDiffers(account.draft, found)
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
  return replaceBrowserDraft({
    losesDraft: async (found) => {
      const draft: CreateFlowState = {
        ...found.answers,
        ...(Object.keys(found.valueDetails).length > 0
          ? { coreValueDetailsByChipId: found.valueDetails }
          : {}),
      };
      // A logo leaves its name in the draft, so without a draft there is none.
      if (!createFlowStateHasAnswers(draft)) return false;
      if (
        !found.stagedLogo &&
        !publishedRuleEditWouldReplaceDraft(draft, rule)
      ) {
        return false;
      }
      return !(await accountHoldsBrowserDraft(found));
    },
    ask: () => {
      const { invite, keep } = messages.draftQuestion;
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
    },
  });
}
