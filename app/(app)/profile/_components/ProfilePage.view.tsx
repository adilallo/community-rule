"use client";

import { useMemo, type ReactNode } from "react";
import Button from "../../../components/buttons/Button";
import NoRules from "../../../components/cards/NoRules";
import Rule from "../../../components/cards/Rule";
import TextInput from "../../../components/controls/TextInput";
import List from "../../../components/layout/List";
import type { ListItem, ListSize } from "../../../components/layout/List";
import Icon from "../../../components/asset/icon";
import Dialog from "../../../components/modals/Dialog";
import DeleteAccount from "../../../components/modals/DeleteAccount";
import Alert from "../../../components/modals/Alert";
import HeaderLockup from "../../../components/type/HeaderLockup";
import { useTranslation } from "../../../contexts/MessagesContext";
import { MAGIC_LINK_TTL_MINUTES } from "../../../../lib/privacyRetention";
import type { CreateFlowState } from "../../create/types";
import { createCompletedPath } from "../../create/utils/createFlowPaths";
import type {
  MyPublishedRule,
  ServerDraftForProfile,
} from "../../../../lib/create/api";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import { communityInitialsFromTitle } from "../../../../lib/create/communityInitials";
import type { ProfileGreeting } from "../utils/profileGreeting";

function draftBodyTextFromState(
  state: CreateFlowState,
): string | undefined {
  const ctx = state.communityContext?.trim();
  if (ctx) return ctx;
  const summary = state.summary?.trim();
  if (summary) return summary;
  return undefined;
}

/** A function, so a "$&" in a Rule's title is not read as a replacement pattern. */
function fillTitle(template: string, title: string): string {
  return template.replace(/\{\{title\}\}/g, () => title);
}

/** The heading of every Profile state; focus goes here when its control is gone. */
export const PROFILE_TITLE_ID = "profile-title";

export function profileRuleCardId(ruleId: string): string {
  return `profile-rule-${ruleId}`;
}

/** A message on a short page still sits at the bottom of the window: its section fills the window below the header. */
const profileShellClass =
  "flex w-full flex-col bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)] tall:has-[[role=alert]]:min-h-[calc(100svh-44px)] tall:has-[[role=alert]]:md:min-h-[calc(100svh-48px)] tall:has-[[role=alert]]:lg:min-h-[calc(100svh-88px)] tall:has-[[role=alert]]:xl:min-h-[calc(100svh-96px)]";

/** Not a live region: each Alert inside announces itself. */
const profileMessageRowClass =
  "page-container z-10 mt-auto flex flex-col gap-2 tall:sticky tall:bottom-0";

export type ProfileMessage = { title: string; description?: string };

export type ProfilePageViewProps = {
  greeting: ProfileGreeting;
  /** `true` at `lg` (1024px)+ — welcome uses {@link HeaderLockup} size `L` per `21962:17220`. */
  profileLgUp: boolean;
  /** `m` = {@link List} M; `l` = List L at `xl` per Figma `22143:900256`. */
  profileListSize: Extract<ListSize, "m" | "l">;
  rules: MyPublishedRule[];
  /** True only after `fetchMyPublishedRules` succeeds. Dismissing the warning does not set this. */
  rulesLoaded: boolean;
  rulesError: boolean;
  draft: ServerDraftForProfile | null;
  /** Shows the message. `draft` stays null after a failed read, dismissed or not. */
  draftError: boolean;
  showDraftCard: boolean;
  ruleDeleteOpen: boolean;
  ruleDeleteBusy: boolean;
  draftDeleteOpen: boolean;
  draftDeleteBusy: boolean;
  accountDeleteOpen: boolean;
  accountDeleteBusy: boolean;
  accountDeleteError: string | null;
  actionError: string | null;
  profileSuccessMessage: ProfileMessage | null;
  /** Offers to keep Rules made before signing in; its error shows with the page messages. */
  guestClaims?: ReactNode;
  emailChangeOpen: boolean;
  emailChangeValue: string;
  onEmailChangeValueChange: (value: string) => void;
  emailChangeBusy: boolean;
  emailChangeRequestSent: boolean;
  emailChangeModalError: string | null;
  onDismissEmailChangeModalError: () => void;
  onOpenEmailChange: () => void;
  onCloseEmailChange: () => void;
  onSubmitEmailChange: () => void;
  onSignOut: () => void;
  onDeleteRule: (id: string) => void;
  onCloseDeleteRule: () => void;
  onConfirmDeleteRule: () => void;
  onDuplicateRule: (id: string) => void;
  onInviteMembers: (id: string) => void;
  onContinueDraft: () => void;
  /** Continue is already reading the account draft or waiting on confirm. */
  continueDraftBusy?: boolean;
  onDeleteDraft: () => void;
  onCloseDeleteDraft: () => void;
  onConfirmDeleteDraft: () => void;
  onOpenDeleteAccount: () => void;
  onCloseDeleteAccount: () => void;
  onConfirmDeleteAccount: () => void;
  onExportRulePdf: (id: string) => void;
  onExportRuleMarkdown: (id: string) => void;
  onDismissProfileSuccess: () => void;
  onDismissActionError: () => void;
  onDismissRulesError: () => void;
  onDismissDraftError: () => void;
  /** Clears local + server draft (when sync) then routes to `/create` — same fresh start as marketing “Create rule”. */
  onStartNewCustomRule: () => void;
};

/** Figma `25206:92806`, `25206:93086`: one size at every width. */
const profileSectionHeadingClass =
  "font-bricolage-grotesque text-x-small-heading text-[color:var(--color-content-default-primary)]";

export type ProfilePageSignedOutViewProps = {
  onSignIn: () => void;
  /** `min-width: 1024px` — welcome uses {@link HeaderLockup} `L` per Figma `21962:17220`. */
  profileLgUp: boolean;
};

/** Profile before the session is known, and when it could not be read. */
export function ProfilePageStatusView({
  loadFailed,
  onRetry,
}: {
  loadFailed: boolean;
  onRetry: () => void;
}) {
  const t = useTranslation("pages.profile");

  return (
    <div className={profileShellClass}>
      <div className="page-container flex flex-col gap-1 pt-5 pb-8">
        <h1
          id={PROFILE_TITLE_ID}
          className="text-x-small-heading text-[var(--color-content-default-primary)] md:font-bricolage-grotesque md:text-medium-heading lg:text-x-large-heading"
        >
          {t("pageTitle")}
        </h1>
        {loadFailed ? null : (
          <p className="text-small-paragraph text-[var(--color-content-default-secondary)]">
            {t("loading")}
          </p>
        )}
      </div>
      {loadFailed ? (
        <div className={profileMessageRowClass}>
          <Alert
            type="toast"
            status="danger"
            title={t("profileLoadFailedTitle")}
            description={t("profileLoadFailedDescription")}
            actionLabel={t("profileLoadFailedRetry")}
            onAction={onRetry}
            className="w-full"
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Signed-out profile: same shell as {@link ProfilePageView}
 * (Figma mobile `22143:900762`, md `22143:900534`, lg `21962:17220` via {@link HeaderLockup}).
 */
export function ProfilePageSignedOutView({
  onSignIn,
  profileLgUp,
}: ProfilePageSignedOutViewProps) {
  const t = useTranslation("pages.profile");

  return (
    <div className="w-full bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]">
      <div className="page-container flex flex-col gap-8 pt-2 pb-8 lg:gap-10">
        <header
          className={
            profileLgUp
              ? "sticky top-0 z-10 bg-[var(--color-surface-default-primary)]"
              : "flex flex-col gap-1 py-3 md:sticky md:top-0 md:z-10 md:bg-[var(--color-surface-default-primary)]"
          }
        >
          {profileLgUp ? (
            <HeaderLockup
              titleId={PROFILE_TITLE_ID}
              title={t("pageTitle")}
              description={t("signInPrompt")}
              size="L"
              justification="left"
            />
          ) : (
            <>
              <h1
                id={PROFILE_TITLE_ID}
                className="text-x-small-heading text-[var(--color-content-default-primary)] md:font-bricolage-grotesque md:text-medium-heading"
              >
                {t("pageTitle")}
              </h1>
              <p className="max-w-[640px] text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-medium-paragraph">
                {t("signInPrompt")}
              </p>
            </>
          )}
        </header>
        <Button
          type="button"
          size="small"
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
 * desktop empty `25032:88574`; `xl` list + section type `22143:900247` (`List` L `21844:4405`).
 */
export function ProfilePageView({
  greeting,
  profileLgUp,
  profileListSize,
  rules,
  rulesLoaded,
  rulesError,
  draft,
  draftError,
  showDraftCard,
  ruleDeleteOpen,
  ruleDeleteBusy,
  draftDeleteOpen,
  draftDeleteBusy,
  accountDeleteOpen,
  accountDeleteBusy,
  accountDeleteError,
  actionError,
  profileSuccessMessage,
  guestClaims,
  emailChangeOpen,
  emailChangeValue,
  onEmailChangeValueChange,
  emailChangeBusy,
  emailChangeRequestSent,
  emailChangeModalError,
  onDismissEmailChangeModalError,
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
  const tLogin = useTranslation("pages.login");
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
    !rulesError;
  const justFinished = greeting === "finished" && ownedRules.length > 0;
  const welcomeBody = justFinished
    ? t("welcomeBodyFirstRule")
    : showDraftCard || ownedRules.length > 0
      ? t("welcomeBodyReturn")
      : undefined;
  const welcomeTitle =
    showEmptyYourRules && belongToRules.length === 0
      ? t("welcomeTitleNoRules")
      : justFinished
        ? t("welcomeTitle")
        : greeting === "first"
          ? t("welcomeTitleFirst")
          : t("welcomeTitleReturn");
  const draftTitle =
    draft?.hasDraft && typeof draft.state.title === "string"
      ? draft.state.title.trim()
      : "";

  const profileOptionsItems = useMemo((): ListItem[] => {
    return [
      {
        id: "create-custom",
        title: t("optionCreateCustom"),
        description: "",
        onClick: onStartNewCustomRule,
        leadingIcon: "edit",
        showDescription: false,
      },
      {
        id: "create-template",
        title: t("optionCreateTemplate"),
        description: "",
        href: "/templates",
        leadingIcon: "content_copy",
        showDescription: false,
      },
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
    onStartNewCustomRule,
  ]);

  return (
    <>
      <div className={profileShellClass}>
        <div className="page-container flex flex-col gap-8 pt-2 pb-8 lg:gap-10">
          <header
            className={
              profileLgUp
                ? "lg:sticky lg:top-0 lg:z-10 lg:bg-[var(--color-surface-default-primary)]"
                : "flex flex-col gap-1 py-3 md:sticky md:top-0 md:z-10 md:bg-[var(--color-surface-default-primary)]"
            }
          >
            {profileLgUp ? (
              <HeaderLockup
                titleId={PROFILE_TITLE_ID}
                title={welcomeTitle}
                description={welcomeBody}
                size="L"
                justification="left"
              />
            ) : (
              <>
                <h1
                  id={PROFILE_TITLE_ID}
                  className="text-x-small-heading text-[var(--color-content-default-primary)] md:font-bricolage-grotesque md:text-medium-heading"
                >
                  {welcomeTitle}
                </h1>
                {welcomeBody ? (
                  <p className="max-w-[640px] text-small-paragraph text-[var(--color-content-default-tertiary)] md:text-medium-paragraph">
                    {welcomeBody}
                  </p>
                ) : null}
              </>
            )}
          </header>

          <div className="flex flex-col gap-10 lg:flex-row lg:flex-nowrap lg:items-start lg:gap-6">
            <div className="flex min-w-0 w-full flex-col gap-10 lg:min-w-0 lg:flex-1">
              <section
                className="flex min-w-0 w-full flex-col gap-4 lg:gap-6"
                aria-labelledby="profile-rules-heading"
              >
                <h2
                  id="profile-rules-heading"
                  className={profileSectionHeadingClass}
                >
                  {t("yourRulesHeading")}
                </h2>
                {showEmptyYourRules ? (
                  <NoRules
                    title={t("emptyCardTitle")}
                    description={t("emptyCardBody")}
                    createLabel={t("emptyCardCreate")}
                    browseLabel={t("emptyCardBrowse")}
                    onCreate={onStartNewCustomRule}
                    browseHref="/templates"
                    kitLabel={t("emptyCardKit")}
                    kitHref="/kit"
                  />
                ) : (
                  <div className="flex flex-col gap-4 md:gap-6">
                    {showDraftCard && draft?.hasDraft ? (
                      <Rule
                        title={draftTitle || t("draftHeading")}
                        description={draftBodyTextFromState(draft.state)}
                        size="M"
                        hasBottomLinks
                        bottomStatusLabel={t("draftInProgressBadge")}
                        bottomLinks={[
                          {
                            id: "continue",
                            label: t("continueDraft"),
                            ariaLabel: draftTitle
                              ? fillTitle(t("continueDraftNamed"), draftTitle)
                              : undefined,
                            onClick: onContinueDraft,
                            disabled: continueDraftBusy,
                          },
                          {
                            id: "delete-draft",
                            label: t("deleteRule"),
                            ariaLabel: draftTitle
                              ? fillTitle(t("deleteNamed"), draftTitle)
                              : undefined,
                            onClick: onDeleteDraft,
                          },
                        ]}
                        logoUrl={
                          communityLogoUrl(draft.state.communityAvatarUrl) ??
                          undefined
                        }
                        communityInitials={communityInitialsFromTitle(
                          draftTitle,
                        )}
                        surfaceColor="var(--color-lavender-lavender150)"
                        className="w-full md:rule-l"
                      />
                    ) : null}
                    {ownedRules.map((rule) => (
                      <div key={rule.id} id={profileRuleCardId(rule.id)}>
                        <Rule
                          title={rule.title}
                          description={rule.summary ?? undefined}
                          size="M"
                          href={createCompletedPath({ ruleId: rule.id })}
                          ariaLabel={rule.title}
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
                              ariaLabel: fillTitle(t("deleteNamed"), rule.title),
                              onClick: () => onDeleteRule(rule.id),
                            },
                          ]}
                          logoUrl={rule.logoUrl ?? undefined}
                          communityInitials={communityInitialsFromTitle(
                            rule.title,
                          )}
                          surfaceColor="var(--color-surface-invert-brand-kiwi)"
                          className="w-full md:rule-l"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {belongToRules.length > 0 ? (
                <section
                  className="flex min-w-0 w-full flex-col gap-4 lg:gap-6"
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
                        href={`/rules/${encodeURIComponent(rule.id)}`}
                        ariaLabel={rule.title}
                        logoUrl={rule.logoUrl ?? undefined}
                        communityInitials={communityInitialsFromTitle(
                          rule.title,
                        )}
                        surfaceColor="var(--color-lime-lime100)"
                        className="w-full md:rule-l"
                      />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            <section
              className="flex min-w-0 w-full flex-col gap-4 lg:min-w-0 lg:flex-1 lg:gap-6"
              aria-labelledby="profile-options-heading"
            >
              <h2
                id="profile-options-heading"
                className={profileSectionHeadingClass}
              >
                {t("yourOptionsHeading")}
              </h2>
              <nav aria-label={t("yourOptionsHeading")}>
                <List
                  items={profileOptionsItems}
                  size={profileListSize}
                  topDivider
                  leadingIcon="edit"
                />
              </nav>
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
              className="w-full"
            />
          ) : null}
          {actionError ? (
            <Alert
              type="toast"
              status="danger"
              title={actionError}
              hasBodyText={false}
              onClose={onDismissActionError}
              className="w-full"
            />
          ) : null}
          {rulesError ? (
            <Alert
              type="toast"
              status="warning"
              title={t("rulesLoadBannerTitle")}
              description={t("rulesLoadBannerDescription")}
              onClose={onDismissRulesError}
              className="w-full"
            />
          ) : draftError ? (
            <Alert
              type="toast"
              status="warning"
              title={t("draftLoadBannerTitle")}
              description={t("rulesLoadBannerDescription")}
              onClose={onDismissDraftError}
              className="w-full"
            />
          ) : null}
        </div>
      </div>

      <Dialog
        isOpen={ruleDeleteOpen}
        onClose={() => {
          if (!ruleDeleteBusy) onCloseDeleteRule();
        }}
        title={t("deleteRuleModalTitle")}
        description={t("deleteRuleModalBody")}
        footer={
          <>
            <Button
              type="button"
              size="large"
              className="md:button-s"
              buttonType="outline"
              palette="default"
              onClick={onCloseDeleteRule}
              disabled={ruleDeleteBusy}
            >
              {t("deleteRuleCancel")}
            </Button>
            <Button
              type="button"
              size="large"
              className="md:button-s"
              buttonType="filled"
              palette="default"
              onClick={onConfirmDeleteRule}
              disabled={ruleDeleteBusy}
            >
              {t("deleteRuleConfirmCta")}
            </Button>
          </>
        }
      />

      <Dialog
        isOpen={draftDeleteOpen}
        onClose={() => {
          if (!draftDeleteBusy) onCloseDeleteDraft();
        }}
        title={t("deleteDraftModalTitle")}
        description={t("deleteDraftModalBody")}
        footer={
          <>
            <Button
              type="button"
              size="large"
              className="md:button-s"
              buttonType="outline"
              palette="default"
              onClick={onCloseDeleteDraft}
              disabled={draftDeleteBusy}
            >
              {t("deleteDraftCancel")}
            </Button>
            <Button
              type="button"
              size="large"
              className="md:button-s"
              buttonType="filled"
              palette="default"
              onClick={onConfirmDeleteDraft}
              disabled={draftDeleteBusy}
            >
              {t("deleteDraftConfirmCta")}
            </Button>
          </>
        }
      />

      <DeleteAccount
        isOpen={accountDeleteOpen}
        onClose={onCloseDeleteAccount}
        onConfirm={onConfirmDeleteAccount}
        busy={accountDeleteBusy}
        error={accountDeleteError}
        rules={rules
          .filter((rule) => rule.role === "owner")
          .map((rule) => ({ id: rule.id, title: rule.title }))}
        onExportPdf={onExportRulePdf}
        onExportMarkdown={onExportRuleMarkdown}
      />

      <Dialog
        isOpen={emailChangeOpen}
        onClose={() => {
          if (!emailChangeBusy) onCloseEmailChange();
        }}
        title={
          emailChangeRequestSent
            ? tLogin("successTitle")
            : t("emailChangeModalTitle")
        }
        description={
          emailChangeRequestSent
            ? tLogin("successBody").replace(
                "{minutes}",
                String(MAGIC_LINK_TTL_MINUTES),
              )
            : t("emailChangeModalDescription")
        }
        footer={
          emailChangeRequestSent ? (
            <Button
              type="button"
              size="small"
              buttonType="outline"
              palette="default"
              onClick={onCloseEmailChange}
            >
              {t("emailChangeConfirmationClose")}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                size="small"
                buttonType="outline"
                palette="default"
                onClick={onCloseEmailChange}
                disabled={emailChangeBusy}
              >
                {t("emailChangeCancel")}
              </Button>
              <Button
                type="button"
                size="small"
                buttonType="filled"
                palette="default"
                onClick={onSubmitEmailChange}
                disabled={emailChangeBusy}
              >
                {t("emailChangeSubmit")}
              </Button>
            </>
          )
        }
      >
        {emailChangeRequestSent ? (
          <div className="flex flex-col gap-3 px-[var(--field-text-inset,0px)] pt-2">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-invert-brand-primary)]">
              <Icon name="mail" size={22} aria-hidden />
            </div>
          </div>
        ) : (
          <TextInput
            type="email"
            inputSize="medium"
            label={t("emailChangeNewEmailLabel")}
            placeholder={t("emailChangeNewEmailPlaceholder")}
            value={emailChangeValue}
            onChange={(e) => onEmailChangeValueChange(e.target.value)}
            disabled={emailChangeBusy}
            error={Boolean(emailChangeModalError)}
            autoComplete="email"
          />
        )}
      </Dialog>

      {emailChangeOpen && emailChangeModalError ? (
        <div className="pointer-events-none fixed inset-x-0 top-6 z-[10001] flex justify-center px-4 md:top-10">
          <div className="pointer-events-auto w-full max-w-[min(480px,calc(100%-2rem))]">
            <Alert
              type="banner"
              status="danger"
              size="s"
              title={emailChangeModalError}
              hasBodyText={false}
              hasLeadingIcon
              onClose={onDismissEmailChangeModalError}
              className="w-full"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
