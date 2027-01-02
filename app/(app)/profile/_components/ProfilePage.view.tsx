"use client";

import { useMemo, type ReactNode } from "react";
import Button from "../../../components/buttons/Button";
import NoRules from "../../../components/cards/NoRules";
import Rule from "../../../components/cards/Rule";
import List from "../../../components/layout/List";
import type { ListItem } from "../../../components/layout/List";
import Dialog from "../../../components/modals/Dialog";
import DeleteAccount, {
  type DeleteAccountListStatus,
} from "../../../components/modals/DeleteAccount";
import Alert from "../../../components/modals/Alert";
import { useTranslation } from "../../../contexts/MessagesContext";
import { createCompletedPath } from "../../create/utils/createFlowPaths";
import type {
  MyPublishedRule,
  ServerDraftForProfile,
} from "../../../../lib/create/api";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import type { CreateFlowState } from "../../create/types";
import { draftDescription } from "../../../../lib/create/draftDescription";
import { readableSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import type { ProfileCardCount } from "../../../../lib/server/profileCardCount";
import type { ProfileGreeting } from "../utils/profileGreeting";
import { EmailChangeDialog } from "./EmailChangeDialog";
import {
  MOST_RULE_SHAPES,
  PROFILE_CONTENT_FADE_CLASS,
  ProfileHeadingShapes,
  ProfileNoRulesShapes,
  ProfileOptionShapes,
  ProfileRuleShapes,
  ProfileSectionHeadingShape,
} from "./ProfileShapes";

/** A function, so a "$&" in a Rule's title is not read as a replacement pattern. */
function fillTitle(template: string, title: string): string {
  return template.replace(/\{\{title\}\}/g, () => title);
}

/** The heading of every Profile state; focus goes here when its control is gone. */
export const PROFILE_TITLE_ID = "profile-title";

function titleOf(draft: CreateFlowState): string {
  return typeof draft.title === "string" ? draft.title.trim() : "";
}

export function profileRuleCardId(ruleId: string): string {
  return `profile-rule-${ruleId}`;
}

/** A message on a short page still sits at the bottom of the window: its section fills the window below the header. */
const profileShellClass =
  "flex w-full flex-col bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)] tall:has-[[role=alert]]:min-h-[calc(100svh-44px)] tall:has-[[role=alert]]:md:min-h-[calc(100svh-48px)] tall:has-[[role=alert]]:lg:min-h-[calc(100svh-88px)] tall:has-[[role=alert]]:xl:min-h-[calc(100svh-96px)]";

/** Not a live region: each Alert inside announces itself. */
const profileMessageRowClass =
  "z-10 mt-auto flex flex-col tall:sticky tall:bottom-0";

export type ProfileMessage = { title: string; description?: string };

export type ProfilePageViewProps = {
  /**
   * What the page still waits for. Gray shapes stand in its place: for all of
   * it before the session is known, then only for the lists.
   */
  waitingFor?: "session" | "lists" | null;
  /** How many cards the shapes stand for. One while nobody knows. */
  expectedCards?: ProfileCardCount;
  greeting: ProfileGreeting;
  /** A person who deleted their last Rule is not asked to write a first one. */
  hadRule: boolean;
  /** Whether the kit page is on. Without it nothing here names the kit. */
  hasKit: boolean;
  rules: MyPublishedRule[];
  /** True only after `fetchMyPublishedRules` succeeds. Dismissing the warning does not set this. */
  rulesLoaded: boolean;
  rulesError: boolean;
  draft: ServerDraftForProfile | null;
  /** Shows the message. `draft` stays null after a failed read, dismissed or not. */
  draftError: boolean;
  showDraftCard: boolean;
  /** Given to the export callbacks for the draft's row in Delete account. */
  draftRowId: string;
  ruleDeleteOpen: boolean;
  /** Title of the Rule the dialog asks about. */
  ruleDeleteTitle: string;
  ruleDeleteHasInvitedPeople: boolean;
  ruleDeleteBusy: boolean;
  ruleDeleteError: string | null;
  draftDeleteOpen: boolean;
  draftDeleteBusy: boolean;
  draftDeleteError: string | null;
  accountDeleteOpen: boolean;
  accountDeleteBusy: boolean;
  accountDeleteError: string | null;
  listStatus: DeleteAccountListStatus;
  onRetryLists: () => void;
  actionError: string | null;
  profileSuccessMessage: ProfileMessage | null;
  /** Offers to keep Rules made before signing in. */
  guestClaims?: ReactNode;
  emailChangeOpen: boolean;
  emailChangeValue: string;
  onEmailChangeValueChange: (_value: string) => void;
  emailChangeBusy: boolean;
  emailChangeRequestSent: boolean;
  /** A link was sent less than a minute ago, so another would be refused. */
  emailChangeResendWaiting: boolean;
  emailChangeModalError: string | null;
  onOpenEmailChange: () => void;
  onCloseEmailChange: () => void;
  onSubmitEmailChange: () => void;
  onSignOut: () => void;
  onDeleteRule: (_id: string) => void;
  onCloseDeleteRule: () => void;
  onConfirmDeleteRule: () => void;
  onDuplicateRule: (_id: string) => void;
  onInviteMembers: (_id: string) => void;
  onContinueDraft: () => void;
  /** Continue is already reading the account draft or waiting on confirm. */
  continueDraftBusy?: boolean;
  onDeleteDraft: () => void;
  /** A draft in this browser that the account does not have. */
  browserDraft?: CreateFlowState | null;
  onContinueBrowserDraft?: () => void;
  onDeleteBrowserDraft?: () => void;
  onCloseDeleteDraft: () => void;
  onConfirmDeleteDraft: () => void;
  onOpenDeleteAccount: () => void;
  onCloseDeleteAccount: () => void;
  onConfirmDeleteAccount: () => void;
  onExportRulePdf: (_id: string) => void;
  onExportRuleMarkdown: (_id: string) => void;
  onDismissProfileSuccess: () => void;
  onDismissActionError: () => void;
  onDismissRulesError: () => void;
  onDismissDraftError: () => void;
  /** Asks before a draft is deleted, as Create rule in the header does. */
  onStartNewCustomRule: () => void;
};

/** Figma `25206:93086`, `26720:72537`, `26720:72963`. */
const profileTitleClass =
  "font-bricolage-grotesque text-medium-heading text-[color:var(--color-content-default-primary)] md:text-x-large-heading";

const profileHeaderClass =
  "py-3 md:sticky md:top-0 md:z-10 md:bg-[var(--color-surface-default-primary)]";

/** Figma `25206:92806`, `25206:93086`: one size at every width. */
const profileSectionHeadingClass =
  "font-bricolage-grotesque text-x-small-heading text-[color:var(--color-content-default-primary)]";

export type ProfilePageSignedOutViewProps = {
  onSignIn: () => void;
};

function DraftCard({
  state,
  badge,
  onContinue,
  continueBusy = false,
  onDelete,
}: {
  state: CreateFlowState;
  badge: string;
  onContinue?: () => void;
  continueBusy?: boolean;
  onDelete?: () => void;
}) {
  const t = useTranslation("pages.profile");
  const title = titleOf(state);
  return (
    <Rule
      title={title || t("draftHeading")}
      onTitleClick={onContinue}
      description={draftDescription(state)}
      size="M"
      hasBottomLinks
      bottomStatusLabel={badge}
      bottomLinks={[
        {
          id: "continue",
          label: t("continueDraft"),
          ariaLabel: title
            ? fillTitle(t("continueDraftNamed"), title)
            : undefined,
          onClick: onContinue,
          disabled: continueBusy,
        },
        {
          id: "delete-draft",
          label: t("deleteRule"),
          ariaLabel: title ? fillTitle(t("deleteNamed"), title) : undefined,
          onClick: onDelete,
        },
      ]}
      logoUrl={communityLogoUrl(state.communityAvatarUrl) ?? undefined}
      communityName={title}
      surfaceColor={
        readableSurfaceColor(state.previewSurfaceColor) ??
        "var(--color-lavender-lavender150)"
      }
      className="w-full md:rule-l"
    />
  );
}

/** Profile when the session could not be read. */
export function ProfilePageFailedView({ onRetry }: { onRetry: () => void }) {
  const t = useTranslation("pages.profile");

  return (
    <div className={profileShellClass}>
      <div className="page-container flex flex-col gap-1 pt-5 pb-8 lg:pt-[47px]">
        <h1 id={PROFILE_TITLE_ID} className={profileTitleClass}>
          {t("pageTitle")}
        </h1>
      </div>
      <div className={profileMessageRowClass}>
        <Alert
          type="toast"
          status="danger"
          title={t("profileLoadFailedTitle")}
          description={t("profileLoadFailedDescription")}
          actionLabel={t("profileLoadFailedRetry")}
          onAction={onRetry}
        />
      </div>
    </div>
  );
}

/**
 * Signed-out profile: same shell as {@link ProfilePageView}
 * (Figma mobile `22143:900762`, md `22143:900534`, lg `21962:17220`).
 */
export function ProfilePageSignedOutView({
  onSignIn,
}: ProfilePageSignedOutViewProps) {
  const t = useTranslation("pages.profile");

  return (
    <div className="w-full bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]">
      <div
        className={`page-container flex flex-col gap-8 pt-8 pb-8 md:pt-2 lg:gap-10 lg:pt-6 ${PROFILE_CONTENT_FADE_CLASS}`}
      >
        <header className={profileHeaderClass}>
          <h1 id={PROFILE_TITLE_ID} className={profileTitleClass}>
            {t("signInPrompt")}
          </h1>
        </header>
        <Button
          type="button"
          size="large"
          buttonType="filled"
          palette="default"
          className="self-start"
          onClick={onSignIn}
        >
          {t("signInCta")}
        </Button>
      </div>
    </div>
  );
}

/**
 * Figma: phone `25032:88248` / empty `25032:88410` (320–639);
 * several Rules `25206:93086`; belong-to phone `25219:136704` and desktop `25219:136446`;
 * desktop empty `25032:88574`.
 */
export function ProfilePageView({
  waitingFor = null,
  expectedCards = { own: 1, hasDraft: true, belongTo: 0 },
  greeting,
  hadRule,
  hasKit,
  rules,
  rulesLoaded,
  rulesError,
  draft,
  draftError,
  showDraftCard,
  draftRowId,
  ruleDeleteOpen,
  ruleDeleteTitle,
  ruleDeleteHasInvitedPeople,
  ruleDeleteBusy,
  ruleDeleteError,
  draftDeleteOpen,
  draftDeleteBusy,
  draftDeleteError,
  accountDeleteOpen,
  accountDeleteBusy,
  accountDeleteError,
  listStatus,
  onRetryLists,
  actionError,
  profileSuccessMessage,
  guestClaims,
  emailChangeOpen,
  emailChangeValue,
  onEmailChangeValueChange,
  emailChangeBusy,
  emailChangeRequestSent,
  emailChangeResendWaiting,
  emailChangeModalError,
  onOpenEmailChange,
  onCloseEmailChange,
  onSubmitEmailChange,
  onSignOut,
  onDeleteRule,
  onCloseDeleteRule,
  onConfirmDeleteRule,
  onDuplicateRule,
  onInviteMembers,
  onContinueDraft,
  continueDraftBusy = false,
  onDeleteDraft,
  browserDraft = null,
  onContinueBrowserDraft,
  onDeleteBrowserDraft,
  onCloseDeleteDraft,
  onConfirmDeleteDraft,
  onOpenDeleteAccount,
  onCloseDeleteAccount,
  onConfirmDeleteAccount,
  onExportRulePdf,
  onExportRuleMarkdown,
  onDismissProfileSuccess,
  onDismissActionError,
  onDismissRulesError,
  onDismissDraftError,
  onStartNewCustomRule,
}: ProfilePageViewProps) {
  const t = useTranslation("pages.profile");
  const tButtons = useTranslation("common.buttons");
  const ownedRules = useMemo(
    () => rules.filter((rule) => rule.role === "owner"),
    [rules],
  );
  const belongToRules = useMemo(
    () => rules.filter((rule) => rule.role === "stakeholder"),
    [rules],
  );
  const showEmptyYourRules =
    rulesLoaded &&
    ownedRules.length === 0 &&
    draft !== null &&
    !showDraftCard &&
    browserDraft === null &&
    !rulesError;
  const expectsNoRules = waitingFor !== null && expectedCards.own === 0;
  const expectedBelongTo =
    waitingFor === null
      ? 0
      : Math.min(expectedCards.belongTo, MOST_RULE_SHAPES - expectedCards.own);
  const justFinished = greeting === "finished" && ownedRules.length > 0;
  const welcomeBody =
    justFinished && !ownedRules.some((rule) => rule.hasInvitedPeople)
      ? t("welcomeBodyFirstRule")
      : showDraftCard || browserDraft !== null || ownedRules.length > 0
        ? t("welcomeBodyReturn")
        : undefined;
  const welcomeTitle =
    showEmptyYourRules && hadRule
      ? t("welcomeTitleReturn")
      : showEmptyYourRules && belongToRules.length === 0
        ? t("welcomeTitleNoRules")
        : justFinished
          ? t("welcomeTitle")
          : greeting === "first"
            ? t("welcomeTitleFirst")
            : t("welcomeTitleReturn");
  const draftTitle = draft?.hasDraft ? titleOf(draft.state) : "";

  const deleteAccountRows = [
    ...(draft?.hasDraft
      ? [
          {
            id: draftRowId,
            title: draftTitle || t("draftHeading"),
            status: t("draftInProgressBadge"),
          },
        ]
      : []),
    ...ownedRules.map((rule) => ({
      id: rule.id,
      title: rule.title,
      status: t("finishedBadge"),
      hasInvitedPeople: rule.hasInvitedPeople,
    })),
  ];

  const profileOptionsItems = useMemo((): ListItem[] => {
    // The No Rules card already offers both.
    const startItems: ListItem[] =
      showEmptyYourRules || expectsNoRules
        ? []
        : [
            {
              id: "create-template",
              title: t("optionCreateTemplate"),
              description: "",
              href: "/templates",
              leadingIcon: "content_copy",
              showDescription: false,
            },
          ];
    return [
      ...startItems,
      {
        id: "logout",
        title: t("optionLogout"),
        description: "",
        onClick: onSignOut,
        leadingIcon: "log_out",
        showDescription: false,
      },
      {
        id: "change-email",
        title: t("optionChangeEmail"),
        description: "",
        onClick: onOpenEmailChange,
        leadingIcon: "mail",
        showDescription: false,
      },
      {
        id: "delete-account",
        title: t("deleteAccount"),
        description: "",
        onClick: onOpenDeleteAccount,
        leadingIcon: "warning",
        variant: "danger",
        showDescription: false,
      },
    ];
  }, [
    t,
    onSignOut,
    onOpenEmailChange,
    onOpenDeleteAccount,
    showEmptyYourRules,
    expectsNoRules,
  ]);

  return (
    <>
      <div className={profileShellClass}>
        <div className="page-container flex flex-col gap-8 pt-8 pb-8 md:pt-2 lg:gap-10 lg:pt-6">
          <header className={profileHeaderClass}>
            {waitingFor ? (
              <>
                <h1 id={PROFILE_TITLE_ID} className="sr-only">
                  {t("pageTitle")}
                </h1>
                <p role="status" className="sr-only">
                  {t("loadingStatus")}
                </p>
                <ProfileHeadingShapes
                  hasText={!expectsNoRules}
                  isLongTitle={expectedCards.belongTo === 0 && !hadRule}
                />
              </>
            ) : (
              <div
                className={`flex flex-col gap-1 md:gap-2 ${PROFILE_CONTENT_FADE_CLASS} ${welcomeBody ? "lg:min-h-[98px] lg:justify-center" : ""}`.trimEnd()}
              >
                <h1 id={PROFILE_TITLE_ID} className={profileTitleClass}>
                  {welcomeTitle}
                </h1>
                {welcomeBody ? (
                  <p className="measure-medium text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-medium-paragraph">
                    {welcomeBody}
                  </p>
                ) : null}
              </div>
            )}
          </header>

          <div className="flex flex-col gap-10 lg:flex-row lg:flex-nowrap lg:items-start lg:gap-6">
            <div className="flex min-w-0 w-full flex-col gap-10 lg:min-w-0 lg:flex-1">
              <section
                className="flex min-w-0 w-full flex-col gap-4 lg:gap-6"
                aria-labelledby={
                  waitingFor === "session" ? undefined : "profile-rules-heading"
                }
              >
                {waitingFor === "session" ? (
                  <ProfileSectionHeadingShape />
                ) : (
                  <h2
                    id="profile-rules-heading"
                    className={profileSectionHeadingClass}
                  >
                    {t("yourRulesHeading")}
                  </h2>
                )}
                {expectsNoRules ? (
                  <ProfileNoRulesShapes hasKit={hasKit} hadRule={hadRule} />
                ) : waitingFor ? (
                  <ProfileRuleShapes
                    count={expectedCards.own}
                    hasDraft={expectedCards.hasDraft}
                  />
                ) : showEmptyYourRules ? (
                  <NoRules
                    title={t(
                      hadRule ? "emptyCardTitleReturn" : "emptyCardTitle",
                    )}
                    description={t(
                      `${hadRule ? "emptyCardBodyReturn" : "emptyCardBody"}${hasKit ? "" : "WithoutKit"}`,
                    )}
                    createLabel={t("emptyCardCreate")}
                    browseLabel={t("emptyCardBrowse")}
                    onCreate={onStartNewCustomRule}
                    browseHref="/templates"
                    kitLabel={hasKit ? t("emptyCardKit") : undefined}
                    kitHref={hasKit ? "/kit" : undefined}
                    className={PROFILE_CONTENT_FADE_CLASS}
                  />
                ) : (
                  <div
                    className={`flex flex-col gap-4 md:gap-6 ${PROFILE_CONTENT_FADE_CLASS}`}
                  >
                    {browserDraft ? (
                      <DraftCard
                        state={browserDraft}
                        badge={t("draftInBrowserBadge")}
                        onContinue={onContinueBrowserDraft}
                        onDelete={onDeleteBrowserDraft}
                      />
                    ) : null}
                    {showDraftCard && draft?.hasDraft ? (
                      <DraftCard
                        state={draft.state}
                        badge={t("draftInProgressBadge")}
                        onContinue={onContinueDraft}
                        continueBusy={continueDraftBusy}
                        onDelete={onDeleteDraft}
                      />
                    ) : null}
                    {ownedRules.map((rule) => (
                      <div key={rule.id} id={profileRuleCardId(rule.id)}>
                        <Rule
                          title={rule.title}
                          description={rule.summary ?? undefined}
                          size="M"
                          titleHref={createCompletedPath({ ruleId: rule.id })}
                          hasBottomLinks
                          bottomStatusLabel={t("finishedBadge")}
                          bottomLinks={[
                            {
                              id: "invite",
                              label: t("inviteMembers"),
                              ariaLabel: fillTitle(
                                t("inviteMembersNamed"),
                                rule.title,
                              ),
                              onClick: () => onInviteMembers(rule.id),
                            },
                            {
                              id: "dup",
                              label: t("duplicate"),
                              ariaLabel: fillTitle(
                                t("duplicateNamed"),
                                rule.title,
                              ),
                              onClick: () => onDuplicateRule(rule.id),
                            },
                            {
                              id: "del",
                              label: t("deleteRule"),
                              ariaLabel: fillTitle(
                                t("deleteNamed"),
                                rule.title,
                              ),
                              onClick: () => onDeleteRule(rule.id),
                            },
                          ]}
                          logoUrl={rule.logoUrl ?? undefined}
                          communityName={rule.title}
                          surfaceColor={
                            rule.surfaceColor ??
                            "var(--color-surface-invert-brand-teal)"
                          }
                          className="w-full md:rule-l"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {expectedBelongTo > 0 ? (
                <div className="flex min-w-0 w-full flex-col gap-4 lg:gap-6">
                  <ProfileSectionHeadingShape />
                  <ProfileRuleShapes
                    count={expectedBelongTo}
                    hasLinks={false}
                  />
                </div>
              ) : null}

              {belongToRules.length > 0 ? (
                <section
                  className={`flex min-w-0 w-full flex-col gap-4 lg:gap-6 ${PROFILE_CONTENT_FADE_CLASS}`}
                  aria-labelledby="profile-belong-to-heading"
                >
                  <h2
                    id="profile-belong-to-heading"
                    className={profileSectionHeadingClass}
                  >
                    {t("rulesYouBelongToHeading")}
                  </h2>
                  <div className="flex flex-col gap-4 md:gap-6">
                    {belongToRules.map((rule) => (
                      <Rule
                        key={rule.id}
                        title={rule.title}
                        description={rule.summary ?? undefined}
                        size="M"
                        titleHref={`/rules/${encodeURIComponent(rule.id)}`}
                        logoUrl={rule.logoUrl ?? undefined}
                        communityName={rule.title}
                        surfaceColor={
                          rule.surfaceColor ?? "var(--color-lime-lime100)"
                        }
                        className="w-full md:rule-l"
                      />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            <section
              className="flex min-w-0 w-full flex-col gap-4 lg:min-w-0 lg:flex-1 lg:gap-6"
              aria-labelledby={
                waitingFor === "session" ? undefined : "profile-options-heading"
              }
            >
              {waitingFor === "session" ? (
                <>
                  <ProfileSectionHeadingShape />
                  <ProfileOptionShapes isForNoRules={expectsNoRules} />
                </>
              ) : (
                <>
                  <h2
                    id="profile-options-heading"
                    className={profileSectionHeadingClass}
                  >
                    {t("yourOptionsHeading")}
                  </h2>
                  <nav
                    aria-label={t("yourOptionsHeading")}
                    className={PROFILE_CONTENT_FADE_CLASS}
                  >
                    <List
                      items={profileOptionsItems}
                      topDivider
                      leadingIcon="edit"
                    />
                  </nav>
                </>
              )}
            </section>
          </div>
        </div>
        <div className={profileMessageRowClass}>
          {guestClaims}
          {profileSuccessMessage ? (
            <Alert
              type="toast"
              status="positive"
              title={profileSuccessMessage.title}
              description={profileSuccessMessage.description}
              hasBodyText={Boolean(profileSuccessMessage.description)}
              onClose={onDismissProfileSuccess}
            />
          ) : null}
          {actionError ? (
            <Alert
              type="toast"
              status="danger"
              title={actionError}
              hasBodyText={false}
              onClose={onDismissActionError}
            />
          ) : null}
          {rulesError ? (
            <Alert
              type="toast"
              status="warning"
              title={t("rulesLoadBannerTitle")}
              description={t("rulesLoadBannerDescription")}
              onClose={onDismissRulesError}
            />
          ) : draftError ? (
            <Alert
              type="toast"
              status="warning"
              title={t("draftLoadBannerTitle")}
              description={t("rulesLoadBannerDescription")}
              onClose={onDismissDraftError}
            />
          ) : null}
        </div>
      </div>

      <Dialog
        isOpen={ruleDeleteOpen}
        onClose={onCloseDeleteRule}
        title={fillTitle(t("deleteRuleModalTitle"), ruleDeleteTitle)}
        description={t(
          ruleDeleteHasInvitedPeople
            ? "deleteRuleModalBodyInvited"
            : "deleteRuleModalBody",
        )}
        showCancelButton
        showNextButton
        cancelButtonText={t("deleteRuleCancel")}
        nextButtonText={t("deleteRuleConfirmCta")}
        danger
        nextButtonLoading={ruleDeleteBusy}
        nextButtonLoadingText={tButtons("deleting")}
        error={ruleDeleteError}
        onCancel={onCloseDeleteRule}
        onNext={onConfirmDeleteRule}
      />

      <Dialog
        isOpen={draftDeleteOpen}
        onClose={onCloseDeleteDraft}
        title={t("deleteDraftModalTitle")}
        description={t("deleteDraftModalBody")}
        showCancelButton
        showNextButton
        cancelButtonText={t("deleteDraftCancel")}
        nextButtonText={t("deleteDraftConfirmCta")}
        danger
        nextButtonLoading={draftDeleteBusy}
        nextButtonLoadingText={tButtons("deleting")}
        error={draftDeleteError}
        onCancel={onCloseDeleteDraft}
        onNext={onConfirmDeleteDraft}
      />

      <DeleteAccount
        isOpen={accountDeleteOpen}
        onClose={onCloseDeleteAccount}
        onConfirm={onConfirmDeleteAccount}
        busy={accountDeleteBusy}
        error={accountDeleteError}
        rules={deleteAccountRows}
        listStatus={listStatus}
        onRetryList={onRetryLists}
        onExportPdf={onExportRulePdf}
        onExportMarkdown={onExportRuleMarkdown}
      />

      <EmailChangeDialog
        isOpen={emailChangeOpen}
        value={emailChangeValue}
        onValueChange={onEmailChangeValueChange}
        busy={emailChangeBusy}
        sent={emailChangeRequestSent}
        resendWaiting={emailChangeResendWaiting}
        error={emailChangeModalError}
        onClose={onCloseEmailChange}
        onSubmit={onSubmitEmailChange}
      />
    </>
  );
}
