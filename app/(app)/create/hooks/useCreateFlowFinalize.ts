"use client";

import { useCallback, useState } from "react";
import { buildPublishPayload } from "../../../../lib/create/buildPublishPayload";
import { stateWithPendingCommunityAvatar } from "../../../../lib/create/flushPendingCommunityAvatar";
import {
  deleteServerDraft,
  fetchRuleStakeholders,
  publishRule,
  resendRuleStakeholderInvite,
  updatePublishedRule,
} from "../../../../lib/create/api";
import { formatInviteSendFailedCopy } from "../../../../lib/create/inviteSendFailedCopy";
import {
  GUEST_COMPLETED_BANNER,
  readLastPublishedRule,
  writeLastPublishedRule,
  type GuestCompletedBanner,
} from "../../../../lib/create/lastPublishedRule";
import { emptyRuleAgreement } from "../../../../lib/ruleAgreement";
import messages from "../../../../messages/en/index";
import type { CreateFlowState } from "../types";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../utils/flowSteps";
import { createFlowStepPath } from "../utils/createFlowPaths";
import { isAccountDraftUnread } from "../utils/unreadAccountDraft";

const DRAFT_DELETE_ATTEMPTS = 3;

/** The rule is saved. Keep trying until the source draft is actually gone. */
async function deleteServerDraftAfterPublish(
  userId: string | undefined,
): Promise<void> {
  // It never reached this page, so it is not the draft that was finished.
  if (userId && isAccountDraftUnread(userId)) return;
  for (let attempt = 0; attempt < DRAFT_DELETE_ATTEMPTS; attempt += 1) {
    if (await deleteServerDraft()) return;
  }
}

function trimmedInviteEmails(emails: string[] | undefined): string[] {
  return (emails ?? []).filter(
    (email) => typeof email === "string" && email.trim() !== "",
  );
}

/**
 * Pending rows already exist after a partial send. Resend mail; do not POST
 * a second Rule or PATCH-and-complete as if the invites succeeded.
 */
async function resendFailedInviteMail(
  ruleId: string,
  emails: string[],
): Promise<string[]> {
  const list = await fetchRuleStakeholders(ruleId);
  if (list === null) return emails;
  const byEmail = new Map(
    list.map((row) => [row.email.trim().toLowerCase(), row]),
  );
  const stillFailed: string[] = [];
  for (const email of emails) {
    const row = byEmail.get(email.trim().toLowerCase());
    if (!row) {
      stillFailed.push(email);
      continue;
    }
    const result = await resendRuleStakeholderInvite(ruleId, row.id);
    if (result.ok !== true) stillFailed.push(email);
  }
  return stillFailed;
}

type AppRouterLike = { push: (_href: string) => void };

type OpenLogin = (args: {
  variant: "default" | "saveProgress" | "keepRule" | "invite";
  nextPath: string;
}) => void;

type SessionUser = { id: string; email: string };

export type FinalizeOptions = {
  /** When true, finish without sending the current email list. */
  skipInvites?: boolean;
};

export type UseCreateFlowFinalizeResult = {
  publishBannerTitle: string | null;
  publishBannerMessage: string | null;
  setPublishBannerMessage: (_message: string | null) => void;
  isPublishing: boolean;
  finalize: (_opts?: FinalizeOptions) => Promise<void>;
};

/** Invite / Finish → publish: banner + `isPublishing`, consumed by `CreateFlowLayoutClient`. */
export function useCreateFlowFinalize({
  state,
  router,
  openLogin,
  updateState,
  loginReturnPath,
  sessionUser,
  onGuestPublished,
  onPublished,
}: {
  state: CreateFlowState;
  router: AppRouterLike;
  openLogin: OpenLogin;
  updateState: (_patch: Partial<CreateFlowState>) => void;
  /** Session gate return path (`?syncDraft=1`) — differs for `/create/edit-rule` vs `/create/final-review`. */
  loginReturnPath: string;
  /**
   * `undefined` while `/api/auth/session` is in flight — publish is a no-op
   * until it resolves. `null` is a guest (anonymous publish).
   */
  sessionUser: SessionUser | null | undefined;
  /** Guest publish succeeded; `skippedInvites` when stakeholder emails were not sent. */
  onGuestPublished?: (_info: { skippedInvites: boolean }) => void;
  /**
   * First publish or a saved edit of a finished Rule. Clears the in-progress
   * wizard draft so the next Create rule starts empty instead of reopening
   * Invite your members.
   */
  onPublished?: () => void;
}): UseCreateFlowFinalizeResult {
  const [publishBannerTitle, setPublishBannerTitle] = useState<string | null>(
    null,
  );
  const [publishBannerMessage, setPublishBannerMessage] = useState<
    string | null
  >(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const showInviteSendFailedBanner = useCallback((emails: string[]) => {
    const inviteCopy = messages.create.reviewAndComplete.confirmStakeholders;
    const formatted = formatInviteSendFailedCopy(emails, inviteCopy);
    setPublishBannerTitle(formatted.title);
    setPublishBannerMessage(formatted.description);
  }, []);

  const showFailedBanner = useCallback(
    (message: string, sendingInvites: boolean, failedEmails?: string[]) => {
      if (sendingInvites) {
        showInviteSendFailedBanner(
          failedEmails && failedEmails.length > 0
            ? failedEmails
            : (state.stakeholderEmails ?? []).filter(
                (email) => typeof email === "string" && email.trim() !== "",
              ),
        );
        return;
      }
      setPublishBannerTitle(
        messages.create.reviewAndComplete.publish.publishBannerTitle,
      );
      setPublishBannerMessage(message);
    },
    [showInviteSendFailedBanner, state.stakeholderEmails],
  );

  const finalize = useCallback(
    async (opts?: FinalizeOptions) => {
      if (sessionUser === undefined) return;
      const skipInvites = opts?.skipInvites === true;

      setPublishBannerTitle(null);
      setPublishBannerMessage(null);
      setIsPublishing(true);
      const prepared = await stateWithPendingCommunityAvatar(state);
      if (prepared.ok === false) {
        setIsPublishing(false);
        showFailedBanner(messages.create.upload.errors.generic, false);
        return;
      }
      if (prepared.state.communityAvatarUrl !== state.communityAvatarUrl) {
        updateState({ communityAvatarUrl: prepared.state.communityAvatarUrl });
      }
      const payloadResult = buildPublishPayload(prepared.state);
      if (payloadResult.ok === false) {
        setIsPublishing(false);
        showFailedBanner(
          payloadResult.error === "missingCommunityName"
            ? messages.create.reviewAndComplete.publish.missingCommunityName
            : payloadResult.error,
          false,
        );
        return;
      }
      const { title, summary, document: ruleDocument } = payloadResult;

      const editingId =
        typeof state.editingPublishedRuleId === "string"
          ? state.editingPublishedRuleId.trim()
          : "";
      const failedRetryEmails = skipInvites
        ? []
        : trimmedInviteEmails(state.failedInviteEmails);

      if (editingId.length > 0 && failedRetryEmails.length > 0) {
        const stillFailed = await resendFailedInviteMail(
          editingId,
          failedRetryEmails,
        );
        setIsPublishing(false);
        if (stillFailed.length > 0) {
          updateState({ failedInviteEmails: stillFailed });
          showInviteSendFailedBanner(stillFailed);
          return;
        }
        if (sessionUser !== null) {
          await deleteServerDraftAfterPublish(sessionUser?.id);
        }
        if (onPublished) {
          onPublished();
        } else {
          updateState({
            editingPublishedRuleId: undefined,
            failedInviteEmails: [],
          });
        }
        router.push(
          createFlowStepPath("completed", {
            [CREATE_FLOW_COMPLETED_CELEBRATE_QUERY]:
              CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
          }),
        );
        return;
      }

      if (editingId.length > 0) {
        const updateResult = await updatePublishedRule(editingId, {
          title,
          summary: summary ?? null,
          document: ruleDocument,
        });
        if (updateResult.ok === true) {
          setIsPublishing(false);
          const previous = readLastPublishedRule();
          const sameRule = previous?.id === editingId ? previous : null;
          writeLastPublishedRule({
            id: editingId,
            title,
            summary: summary ?? null,
            document: ruleDocument,
            ...(sameRule?.finishedAt
              ? { finishedAt: sameRule.finishedAt }
              : {}),
            agreement: sameRule?.agreement ?? emptyRuleAgreement(),
            ...(sessionUser?.email
              ? { ownerEmail: sessionUser.email.trim().toLowerCase() }
              : {}),
            ...(sessionUser === null
              ? { guestBanner: GUEST_COMPLETED_BANNER.claimHint }
              : {}),
          });
          if (onPublished) {
            onPublished();
          } else {
            updateState({ editingPublishedRuleId: undefined });
          }
          // Leave /api/drafts/me alone. This save is an edit of a finished
          // Rule, not a publish of the account's in-progress draft.
          if (sessionUser === null) {
            onGuestPublished?.({ skippedInvites: false });
          }
          router.push(createFlowStepPath("completed", { ruleId: editingId }));
          return;
        }
        // A leftover id must not block a new Rule. This browser cannot update
        // that id, so publish a new one instead of pretending the edit saved.
        const guestCannotUpdate =
          sessionUser === null &&
          (updateResult.status === 401 ||
            updateResult.status === 403 ||
            updateResult.status === 404);
        if (!guestCannotUpdate) {
          setIsPublishing(false);
          if (updateResult.status === 401) {
            openLogin({
              variant: "default",
              nextPath: loginReturnPath,
            });
            return;
          }
          showFailedBanner(
            updateResult.error.trim() !== ""
              ? updateResult.error
              : messages.create.reviewAndComplete.publish.genericPublishFailed,
            false,
          );
          return;
        }
      }

      const isGuest = sessionUser === null;
      const rawStakeholderEmails = skipInvites
        ? []
        : (state.stakeholderEmails ?? []).filter(
            (e) => typeof e === "string" && e.trim() !== "",
          );
      const stakeholderEmails = isGuest ? [] : rawStakeholderEmails;
      const skippedGuestInvites = isGuest && rawStakeholderEmails.length > 0;
      const sendingInvites = stakeholderEmails.length > 0;

      const publishResult = await publishRule({
        title,
        summary,
        document: ruleDocument,
        ...(stakeholderEmails.length > 0 ? { stakeholderEmails } : {}),
      });
      setIsPublishing(false);
      if (publishResult.ok === true) {
        const failedEmails = publishResult.failedEmails ?? [];
        const guestBanner: GuestCompletedBanner | undefined = isGuest
          ? skippedGuestInvites
            ? GUEST_COMPLETED_BANNER.invitesSkipped
            : GUEST_COMPLETED_BANNER.claimHint
          : undefined;
        writeLastPublishedRule({
          id: publishResult.id,
          title,
          summary: summary ?? null,
          document: ruleDocument,
          ...(publishResult.createdAt
            ? { finishedAt: publishResult.createdAt }
            : {}),
          agreement: emptyRuleAgreement(),
          ...(sessionUser?.email
            ? { ownerEmail: sessionUser.email.trim().toLowerCase() }
            : {}),
          ...(guestBanner ? { guestBanner } : {}),
        });
        if (failedEmails.length > 0) {
          updateState({
            editingPublishedRuleId: publishResult.id,
            failedInviteEmails: failedEmails,
          });
          showInviteSendFailedBanner(failedEmails);
          return;
        }
        if (isGuest) {
          onGuestPublished?.({ skippedInvites: skippedGuestInvites });
        } else {
          await deleteServerDraftAfterPublish(sessionUser?.id);
        }
        if (onPublished) {
          onPublished();
        } else {
          updateState({ editingPublishedRuleId: undefined });
        }
        router.push(
          createFlowStepPath("completed", {
            [CREATE_FLOW_COMPLETED_CELEBRATE_QUERY]:
              CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
          }),
        );
        return;
      }
      if (publishResult.status === 401) {
        openLogin({
          variant: sessionUser === null ? "keepRule" : "default",
          nextPath:
            sessionUser === null
              ? createFlowStepPath("completed")
              : loginReturnPath,
        });
        return;
      }
      showFailedBanner(
        publishResult.status === 429
          ? messages.create.reviewAndComplete.publish.anonymousRateLimited
          : publishResult.error.trim() !== ""
            ? publishResult.error
            : messages.create.reviewAndComplete.publish.genericPublishFailed,
        sendingInvites,
      );
    },
    [
      state,
      router,
      openLogin,
      updateState,
      loginReturnPath,
      sessionUser,
      onGuestPublished,
      onPublished,
      showFailedBanner,
      showInviteSendFailedBanner,
    ],
  );

  const clearPublishBanner = useCallback((message: string | null) => {
    if (message === null) setPublishBannerTitle(null);
    setPublishBannerMessage(message);
  }, []);

  return {
    publishBannerTitle,
    publishBannerMessage,
    setPublishBannerMessage: clearPublishBanner,
    isPublishing,
    finalize,
  };
}
