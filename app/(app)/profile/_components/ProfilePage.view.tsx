"use client";

import { useId, useMemo } from "react";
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

function draftBodyTextFromState(
  state: CreateFlowState,
): string | undefined {
  const ctx = state.communityContext?.trim();
  if (ctx) return ctx;
  const summary = state.summary?.trim();
  if (summary) return summary;
  return undefined;
}

function communityInitialsFromTitle(title: string): string {
  return title.trim().charAt(0).toUpperCase() || "·";
}

function fillName(template: string, name: string): string {
  return template.replace(/\{\{name\}\}/g, name);
}

export type ProfilePageViewProps = {
  userEmail: string;
  /** `M` below `lg` (1024px); `L` at `lg`+ per Figma Card / Rule. Breakpoints: `md` (640px) → `lg` (1024px) only. */
  ruleCardSize: "M" | "L";
  /** `true` at `lg` (1024px)+ — welcome uses {@link HeaderLockup} size `L` per `21962:17220`. */
  profileLgUp: boolean;
  /** `m` = {@link List} M; `l` = List L at `xl` per Figma `22143:900256`. */
  profileListSize: Extract<ListSize, "m" | "l">;
  rules: MyPublishedRule[];
  /** True only after `fetchMyPublishedRules` succeeds. Dismissing the warning does not set this. */
  rulesLoaded: boolean;
  rulesError: boolean;
  draft: ServerDraftForProfile | null;
  showDraftCard: boolean;
  ruleDeleteOpen: boolean;
  ruleDeleteBusy: boolean;
  draftDeleteOpen: boolean;
  draftDeleteBusy: boolean;
  accountDeleteOpen: boolean;
  accountDeleteBusy: boolean;
  accountDeleteError: string | null;
  actionError: string | null;
  profileSuccessMessage: string | null;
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
  /** Clears local + server draft (when sync) then routes to `/create` — same fresh start as marketing “Create rule”. */
  onStartNewCustomRule: () => void;
};

/**
 * Figma: Inter 20/28 from `md` to `lg`+ (e.g. `21962:17224`); at `xl` Bricolage 28/36 (`22143:900251`, `22143:900255` — `Medium/Heading`);
 * mobile: smaller Bricolage.
 */
const profileSectionHeadingClass =
  "font-bricolage text-xx-small-heading text-[var(--color-content-default-primary)] md:font-sans md:text-x-small-heading xl:font-bricolage-grotesque xl:text-medium-heading";

export type ProfilePageSignedOutViewProps = {
  onSignIn: () => void;
  /** `min-width: 1024px` — welcome uses {@link HeaderLockup} `L` per Figma `21962:17220`. */
  profileLgUp: boolean;
};

/**
 * Signed-out profile: same shell as {@link ProfilePageView}
 * (Figma mobile `22143:900762`, md `22143:900534`, lg `21962:17220` via {@link HeaderLockup}).
 */
export function ProfilePageSignedOutView({
  onSignIn,
  profileLgUp,
}: ProfilePageSignedOutViewProps) {
  const t = useTranslation("pages.profile");
  const titleId = useId();

  return (
    <div className="w-full bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]">
      <div className="flex flex-col gap-8 px-5 pt-2 pb-8 md:px-8 lg:gap-10 lg:px-16">
        <header
          className={
            profileLgUp
              ? "sticky top-0 z-10 bg-[var(--color-surface-default-primary)]"
              : "flex flex-col gap-1 py-3 md:sticky md:top-0 md:z-10 md:bg-[var(--color-surface-default-primary)]"
          }
        >
          {profileLgUp ? (
            <HeaderLockup
              titleId={titleId}
              title={t("pageTitle")}
              description={t("signInPrompt")}
              size="L"
              justification="left"
            />
          ) : (
            <>
              <h1
                id={titleId}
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
  userEmail,
  ruleCardSize,
  profileLgUp,
  profileListSize,
  rules,
  rulesLoaded,
  rulesError,
  draft,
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
  onStartNewCustomRule,
}: ProfilePageViewProps) {
  const t = useTranslation("pages.profile");
  const tLogin = useTranslation("pages.login");
  const titleId = useId();
  const ownedRules = useMemo(
    () => rules.filter((rule) => rule.role === "owner"),
    [rules],
  );
  const belongToRules = useMemo(
    () => rules.filter((rule) => rule.role === "stakeholder"),
    [rules],
  );
  const welcomeBody = showDraftCard
    ? t("welcomeBodyReturn")
    : ownedRules.length > 0
      ? t("welcomeBodyFirstRule")
      : undefined;
  const showEmptyYourRules =
    rulesLoaded &&
    ownedRules.length === 0 &&
    !showDraftCard &&
    !rulesError;
  const welcomeTitle = showEmptyYourRules
    ? t("welcomeTitleNoRules")
    : fillName(
        showDraftCard || ownedRules.length === 0
          ? t("welcomeTitleReturn")
          : t("welcomeTitle"),
        userEmail,
      );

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

  const ruleCardShellClass =
    "w-full !max-w-full !gap-3 !rounded-[12px] shadow-[0_0_48px_rgba(0,0,0,0.1)] lg:!rounded-[24px] lg:shadow-[0_0_24px_rgba(0,0,0,0.1)]";
  const ownedRuleCardShellClass = `${ruleCardShellClass} cursor-default`;

  return (
    <>
      <div className="w-full bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]">
        <div className="flex flex-col gap-8 px-5 pt-2 pb-8 md:px-8 lg:gap-10 lg:px-16">
          <header
            className={
              profileLgUp
                ? "lg:sticky lg:top-0 lg:z-10 lg:bg-[var(--color-surface-default-primary)]"
                : "flex flex-col gap-1 py-3 md:sticky md:top-0 md:z-10 md:bg-[var(--color-surface-default-primary)]"
            }
          >
            {profileLgUp ? (
              <HeaderLockup
                titleId={titleId}
                title={welcomeTitle}
                description={welcomeBody}
                size="L"
                justification="left"
              />
            ) : (
              <>
                <h1
                  id={titleId}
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

          <div className="flex flex-col gap-10 lg:flex-row lg:flex-nowrap lg:items-start lg:gap-8">
            <div className="flex min-w-0 w-full flex-col gap-10 lg:min-w-0 lg:flex-1">
              <section
                className="flex min-w-0 w-full flex-col gap-4 lg:gap-6"
                aria-labelledby="profile-rules-heading"
              >
                <h2
                  id="profile-rules-heading"
                  className={profileSectionHeadingClass}
                  style={{ fontVariationSettings: "'opsz' 14, 'wdth' 100" }}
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
                  <div className="flex flex-col gap-3">
                    {showDraftCard && draft?.hasDraft ? (
                      <Rule
                        title={(() => {
                          const raw = draft.state.title;
                          const s = typeof raw === "string" ? raw.trim() : "";
                          return s || t("draftHeading");
                        })()}
                        description={draftBodyTextFromState(draft.state)}
                        expanded
                        size={ruleCardSize}
                        hasBottomLinks
                        bottomStatusLabel={t("draftInProgressBadge")}
                        bottomLinks={[
                          {
                            id: "continue",
                            label: t("continueDraft"),
                            onClick: onContinueDraft,
                            disabled: continueDraftBusy,
                          },
                          {
                            id: "delete-draft",
                            label: t("deleteRule"),
                            onClick: onDeleteDraft,
                          },
                        ]}
                        communityInitials={communityInitialsFromTitle(
                          typeof draft.state.title === "string"
                            ? draft.state.title
                            : "",
                        )}
                        backgroundColor="bg-[var(--color-surface-invert-brand-teal)]"
                        className={ownedRuleCardShellClass}
                      />
                    ) : null}
                    {ownedRules.map((rule) => (
                      <Rule
                        key={rule.id}
                        title={rule.title}
                        description={rule.summary ?? undefined}
                        expanded
                        size={ruleCardSize}
                        href={createCompletedPath({ ruleId: rule.id })}
                        ariaLabel={rule.title}
                        hasBottomLinks
                        bottomStatusLabel={t("finishedBadge")}
                        bottomLinks={[
                          {
                            id: "invite",
                            label: t("inviteMembers"),
                            onClick: () => onInviteMembers(rule.id),
                          },
                          {
                            id: "dup",
                            label: t("duplicate"),
                            onClick: () => onDuplicateRule(rule.id),
                          },
                          {
                            id: "del",
                            label: t("deleteRule"),
                            onClick: () => onDeleteRule(rule.id),
                          },
                        ]}
                        communityInitials={communityInitialsFromTitle(
                          rule.title,
                        )}
                        backgroundColor="bg-[var(--color-surface-invert-brand-teal)]"
                        className={ruleCardShellClass}
                      />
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
                    style={{ fontVariationSettings: "'opsz' 14, 'wdth' 100" }}
                  >
                    {t("rulesYouBelongToHeading")}
                  </h2>
                  <div className="flex flex-col gap-3">
                    {belongToRules.map((rule) => (
                      <Rule
                        key={rule.id}
                        title={rule.title}
                        description={rule.summary ?? undefined}
                        expanded
                        size={ruleCardSize}
                        href={`/rules/${encodeURIComponent(rule.id)}`}
                        ariaLabel={rule.title}
                        communityInitials={communityInitialsFromTitle(
                          rule.title,
                        )}
                        backgroundColor="bg-[var(--color-surface-invert-brand-kiwi)]"
                        className={ruleCardShellClass}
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
                style={{ fontVariationSettings: "'opsz' 14, 'wdth' 100" }}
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
      </div>

      <Dialog
        isOpen={ruleDeleteOpen}
        onClose={() => {
          if (!ruleDeleteBusy) onCloseDeleteRule();
        }}
        backdropVariant="blurredYellow"
        title={t("deleteRuleModalTitle")}
        description={t("deleteRuleModalBody")}
        footer={
          <>
            <Button
              type="button"
              size="medium"
              buttonType="outline"
              palette="default"
              onClick={onCloseDeleteRule}
              disabled={ruleDeleteBusy}
            >
              {t("deleteRuleCancel")}
            </Button>
            <Button
              type="button"
              size="medium"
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
        backdropVariant="blurredYellow"
        title={t("deleteDraftModalTitle")}
        description={t("deleteDraftModalBody")}
        footer={
          <>
            <Button
              type="button"
              size="medium"
              buttonType="outline"
              palette="default"
              onClick={onCloseDeleteDraft}
              disabled={draftDeleteBusy}
            >
              {t("deleteDraftCancel")}
            </Button>
            <Button
              type="button"
              size="medium"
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
        backdropVariant="blurredYellow"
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
              size="medium"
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
                size="medium"
                buttonType="outline"
                palette="default"
                onClick={onCloseEmailChange}
                disabled={emailChangeBusy}
              >
                {t("emailChangeCancel")}
              </Button>
              <Button
                type="button"
                size="medium"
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
          <div className="flex flex-col gap-3 pt-2">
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

      {(profileSuccessMessage || actionError || rulesError) && (
        <div
          className="pointer-events-none fixed left-0 right-0 top-[41px] z-[60] flex justify-center px-4 pt-3 md:px-8 lg:top-[85px] lg:px-16 xl:top-[89px]"
          aria-live="polite"
        >
          <div className="pointer-events-auto flex w-full max-w-[640px] flex-col gap-2">
            {profileSuccessMessage ? (
              <Alert
                type="banner"
                status="positive"
                size="s"
                title={profileSuccessMessage}
                hasBodyText={false}
                hasLeadingIcon
                onClose={onDismissProfileSuccess}
                className="w-full"
              />
            ) : null}
            {actionError ? (
              <Alert
                type="banner"
                status="danger"
                size="s"
                title={actionError}
                hasBodyText={false}
                hasLeadingIcon
                onClose={onDismissActionError}
                className="w-full"
              />
            ) : null}
            {rulesError ? (
              <Alert
                type="banner"
                status="warning"
                size="s"
                title={t("rulesLoadBannerTitle")}
                description={t("rulesLoadBannerDescription")}
                hasLeadingIcon
                onClose={onDismissRulesError}
                className="w-full"
              />
            ) : null}
          </div>
        </div>
      )}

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
