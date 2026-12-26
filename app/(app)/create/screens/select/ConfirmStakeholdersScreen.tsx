"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import Button from "../../../../components/buttons/Button";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import TextInput from "../../../../components/controls/TextInput";
import Icon from "../../../../components/asset/icon";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { fetchAuthSession } from "../../../../../lib/create/api";
import { clampCreateFlowField } from "../../../../../lib/create/createFlowFieldLimits";
import { HOW_TO_SUGGEST_CHANGES_MAX } from "../../../../../lib/create/howToSuggestChanges";
import { capitalizeCountWord } from "../../../../../lib/create/inviteSendFailedCopy";
import {
  formatInviteCountWord,
  invitedPeople,
  parseInvitePaste,
} from "../../../../../lib/create/parseInviteEmails";
import { MAX_STAKEHOLDER_EMAILS } from "../../../../../lib/create/stakeholderLimits";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowFinishing } from "../../context/CreateFlowFinishingContext";
import { useCreateFlowInviteBox } from "../../context/CreateFlowInviteBoxContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import { InviteRulePreview } from "../../components/InviteRulePreview";
import { readAnonymousCreateFlowStateUntracked } from "../../utils/anonymousDraftStorage";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
} from "../../utils/flowSteps";
import { PublishedStakeholdersManagePanel } from "./PublishedStakeholdersManagePanel";

const VISIBLE_WHEN_COLLAPSED = 6;

/**
 * From `lg` the field stops 24 under the top bar and the names pass under it.
 * Without this class it scrolls away with them. The browser counts `top` from
 * inside the shell's 40 of padding, so it is negative. The first shadow covers
 * a focus ring's width around the box, the second that padding above it.
 */
const PINNED_FIELD_CLASS =
  "tall:lg:sticky tall:lg:-top-[var(--space-400)] tall:lg:z-[1] tall:lg:-mb-[var(--space-300)] tall:lg:bg-[var(--color-surface-default-primary)] tall:lg:pb-[var(--space-300)] tall:lg:shadow-[0_0_0_4px_var(--color-surface-default-primary),0_calc(var(--space-1000)*-1)_0_4px_var(--color-surface-default-primary)]";

/** A single pasted address goes into the field like any other text. */
const LIST_PATTERN = /[\s,;<]/;

function InvitePersonRow({
  email,
  youLabel,
  notSentLabel,
  removeAria,
  disabled,
  onRemove,
}: {
  email: string;
  youLabel?: string;
  notSentLabel?: string;
  removeAria: string;
  disabled: boolean;
  onRemove?: () => void;
}) {
  return (
    <div className="flex w-full items-center gap-[var(--space-300)] border-b border-[var(--color-border-default-secondary)] py-[var(--space-200)]">
      <div className="flex min-w-0 flex-1 items-center gap-[var(--space-200)]">
        <p className="truncate text-medium-paragraph text-[var(--color-content-default-primary)]">
          {email}
        </p>
        {youLabel ? (
          <p className="shrink-0 text-small-label text-[var(--color-content-default-tertiary)]">
            {youLabel}
          </p>
        ) : null}
        {notSentLabel ? (
          <p className="shrink-0 text-small-label text-[var(--color-content-default-negative-primary)]">
            {notSentLabel}
          </p>
        ) : null}
      </div>
      {onRemove ? (
        <button
          type="button"
          data-remove-invite
          disabled={disabled}
          onClick={onRemove}
          aria-label={removeAria}
          className="flex h-[30px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-surface-default-secondary)] text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)] disabled:cursor-not-allowed disabled:text-[color:var(--color-content-default-tertiary)]"
        >
          <Icon name="close" size={14} />
        </button>
      ) : null}
    </div>
  );
}

const TWO_COLUMNS = "(min-width: 1024px)";
const watchTwoColumns = (onChange: () => void) => {
  const media = window.matchMedia(TWO_COLUMNS);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/**
 * Null until the page's scripts run. The server cannot know the width, so it
 * sends both places for the field below and CSS hides one.
 */
const useTwoColumns = () =>
  useSyncExternalStore<boolean | null>(
    watchTwoColumns,
    () => window.matchMedia(TWO_COLUMNS).matches,
    () => null,
  );

/**
 * Comes before the address in two columns and after the list in one, so it has
 * two places. One place moved by CSS would send the keyboard back and forth.
 */
function SuggestChangesField({
  id,
  className,
}: {
  id: string;
  className: string;
}) {
  const { state, updateState, markCreateFlowInteraction } = useCreateFlow();
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  const finishing = useCreateFlowFinishing();
  const fieldRef = useRef<HTMLInputElement>(null);
  const value = state.howToSuggestChanges ?? "";

  const save = (next: string) => {
    markCreateFlowInteraction();
    updateState(
      {
        howToSuggestChanges: clampCreateFlowField(
          next,
          HOW_TO_SUGGEST_CHANGES_MAX,
        ),
      },
      { typed: true },
    );
  };

  // As for the address below: early text fires no `onChange`.
  useLayoutEffect(() => {
    const early = fieldRef.current?.value;
    if (!early || early === value) return;
    // A browser may put the text back itself on a reload. That is no edit.
    const stored = readAnonymousCreateFlowStateUntracked();
    if (early !== stored.howToSuggestChanges) save(early);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as the step becomes ready
  }, []);

  return (
    <div className={`w-full min-w-0 max-w-[564px] ${className}`}>
      <TextInput
        ref={fieldRef}
        id={id}
        inputSize="medium"
        hasHelpIcon={false}
        label={t("suggestChangesLabel")}
        value={value}
        maxLength={HOW_TO_SUGGEST_CHANGES_MAX}
        autoComplete="off"
        disabled={finishing}
        onChange={(event) => save(event.target.value)}
      />
    </div>
  );
}

export function ConfirmStakeholdersScreen() {
  const searchParams = useSearchParams();
  const { state, updateState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  const finishing = useCreateFlowFinishing();
  const twoColumns = useTwoColumns();

  const manageStakeholdersIntent =
    searchParams?.get(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY) ===
    CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE;
  const editingPublishedRuleId = state.editingPublishedRuleId?.trim() ?? "";

  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [pasteResult, setPasteResult] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const removedIndexRef = useRef<number | null>(null);

  // Text typed before the page's scripts arrive fires no `onChange`, and the
  // next render empties the box. A plain effect can run after that render. It
  // counts as an answer, or the account's draft would open another step.
  useLayoutEffect(() => {
    const typed = fieldRef.current?.value;
    if (!typed) return;
    setDraftEmail(typed);
    markCreateFlowInteraction();
  }, [markCreateFlowInteraction]);

  useEffect(() => {
    let cancelled = false;
    void fetchAuthSession().then(({ user }) => {
      if (cancelled) return;
      const email = user?.email?.trim().toLowerCase() ?? "";
      setOwnerEmail(email.length > 0 ? email : null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const invitees = useMemo(() => {
    const raw = state.stakeholderEmails ?? [];
    const owner = ownerEmail;
    return raw
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0 && email !== owner);
  }, [state.stakeholderEmails, ownerEmail]);

  const rows = useMemo(() => {
    const list: Array<{ email: string; isYou: boolean }> = [];
    if (ownerEmail) {
      list.push({ email: ownerEmail, isYou: true });
    }
    for (const email of invitees) {
      list.push({ email, isYou: false });
    }
    return list;
  }, [ownerEmail, invitees]);

  const visibleRows = expanded ? rows : rows.slice(0, VISIBLE_WHEN_COLLAPSED);
  const hiddenCount = Math.max(0, rows.length - visibleRows.length);

  // Without this, focus falls to the page when the pressed button goes away.
  useEffect(() => {
    const removedIndex = removedIndexRef.current;
    if (removedIndex === null) return;
    removedIndexRef.current = null;
    const next = listRef.current?.querySelectorAll<HTMLButtonElement>(
      "[data-remove-invite]",
    )[removedIndex];
    (next ?? fieldRef.current)?.focus();
  }, [invitees]);

  const peopleCount = invitedPeople(invitees).length;
  const countLine =
    peopleCount === 1
      ? t("countOne")
      : t("countMany").replace("{count}", capitalizeCountWord(peopleCount));

  const failedInviteEmails = useMemo(() => {
    const raw = state.failedInviteEmails ?? [];
    return new Set(
      raw
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0),
    );
  }, [state.failedInviteEmails]);

  const persistInvitees = useCallback(
    (next: string[]) => {
      const remainingFailed = (state.failedInviteEmails ?? []).filter((email) =>
        next.includes(email.trim().toLowerCase()),
      );
      updateState({
        stakeholderEmails: next,
        failedInviteEmails: remainingFailed,
      });
    },
    [state.failedInviteEmails, updateState],
  );

  // The draft on its way brings its own list and would replace this one.
  const addWaits = finishing || !draftRead;

  const addFrom = (raw: string, forSending = false): string[] | null => {
    markCreateFlowInteraction();
    const { added, invalid, overLimit, skippedDuplicate } = parseInvitePaste(
      raw,
      invitees,
      MAX_STAKEHOLDER_EMAILS,
      ownerEmail,
    );
    const everyone = [...invitees, ...added];
    if (added.length > 0) persistInvitees(everyone);
    const isTaken = invalid.length === 0 && overLimit.length === 0;
    // Everyone typed gets the email, so a repeat is no reason to hold it back.
    if (forSending && isTaken) {
      setDraftEmail("");
      setFieldError(null);
      setPasteResult(null);
      return everyone;
    }

    const entryCount =
      added.length + invalid.length + overLimit.length + skippedDuplicate;
    if (entryCount <= 1) {
      setPasteResult(null);
      if (added.length === 1) {
        setDraftEmail("");
        setFieldError(null);
        return everyone;
      }
      setDraftEmail(raw.trim());
      if (overLimit.length > 0) setFieldError(t("maxStakeholders"));
      else if (skippedDuplicate > 0) setFieldError(t("duplicateEmail"));
      else setFieldError(t("invalidEmail"));
      return isTaken ? everyone : null;
    }

    setDraftEmail([...invalid, ...overLimit].join(", "));
    if (overLimit.length > 0) setFieldError(t("maxStakeholders"));
    else setFieldError(invalid.length > 0 ? t("invalidEmail") : null);

    const parts: string[] = [];
    if (added.length > 0) {
      parts.push(
        t("pasteAdded")
          .replace("{count}", formatInviteCountWord(added.length))
          .replace(
            "{people}",
            added.length === 1 ? t("peopleNounOne") : t("peopleNounMany"),
          ),
      );
    }
    if (invalid.length === 1) {
      parts.push(t("pasteInvalidOne"));
    } else if (invalid.length > 1) {
      parts.push(
        t("pasteInvalidMany").replace(
          "{count}",
          capitalizeCountWord(invalid.length),
        ),
      );
    }
    if (skippedDuplicate === 1) {
      parts.push(t("pasteRepeatOne"));
    } else if (skippedDuplicate > 1) {
      parts.push(
        t("pasteRepeatMany").replace(
          "{count}",
          capitalizeCountWord(skippedDuplicate),
        ),
      );
    }
    setPasteResult(parts.length > 0 ? parts.join(" ") : null);
    return isTaken ? everyone : null;
  };

  const { setTakeTypedAddress } = useCreateFlowInviteBox();
  useEffect(() => {
    if (manageStakeholdersIntent) return;
    setTakeTypedAddress(() => {
      if (draftEmail.trim() === "") return invitees;
      const everyone = addFrom(draftEmail, true);
      if (!everyone) fieldRef.current?.focus();
      return everyone;
    });
    return () => setTakeTypedAddress(null);
  });

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const text = event.clipboardData.getData("text");
    if (addWaits || !LIST_PATTERN.test(text.trim())) return;
    event.preventDefault();
    addFrom(draftEmail.trim() ? `${draftEmail}, ${text}` : text);
  };

  const handleRemove = (email: string) => {
    markCreateFlowInteraction();
    setPasteResult(null);
    removedIndexRef.current = invitees.indexOf(email);
    persistInvitees(invitees.filter((item) => item !== email));
  };

  const header = (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-300)]">
      <CreateFlowHeaderLockup
        title={t("title")}
        description={t("description")}
        justification="left"
      />
      <InviteRulePreview className="hidden lg:flex" />
      {manageStakeholdersIntent || twoColumns === false ? null : (
        <SuggestChangesField
          id="suggest-changes-wide"
          className="mt-[var(--space-300)] hidden lg:block"
        />
      )}
    </div>
  );

  if (manageStakeholdersIntent) {
    return (
      <CreateFlowTwoColumnSelectShell
        header={header}
        lgVerticalAlign="start"
        lgScrollHeaderLabel={t("previewCaption")}
      >
        {editingPublishedRuleId.length > 0 ? (
          <PublishedStakeholdersManagePanel ruleId={editingPublishedRuleId} />
        ) : null}
        <InviteRulePreview className="flex lg:hidden" />
      </CreateFlowTwoColumnSelectShell>
    );
  }

  return (
    <CreateFlowTwoColumnSelectShell
      header={header}
      lgVerticalAlign="start"
      lgScrollHeaderLabel={t("previewCaption")}
    >
      {/* Holds the field at the middle of the column however long the list gets.
          78px is what the shell's paddings, its gap and the field's own height
          leave to take off half the column. */}
      <div
        aria-hidden
        className="hidden shrink-0 lg:block lg:h-[calc(50%-78px)]"
      />
      {/* The shell leaves 48 under the last line. The margin takes that down
          to 24 above the progress bar. */}
      <div className="flex w-full min-w-0 flex-col gap-[var(--space-600)] lg:-mb-[var(--space-600)]">
        <div
          className={`flex w-full flex-col gap-[var(--space-600)] ${PINNED_FIELD_CLASS}`}
        >
          <div
            className="flex w-full items-start gap-[var(--space-200)]"
            onPasteCapture={handlePaste}
          >
            <div className="min-w-0 flex-1">
              <TextInput
                ref={fieldRef}
                id="invite-member-email"
                type="email"
                inputSize="medium"
                hasHelpIcon={false}
                label={t("emailLabel")}
                placeholder={t("emailPlaceholder")}
                value={draftEmail}
                autoComplete="off"
                autoFocus
                disabled={finishing}
                error={Boolean(fieldError)}
                textHint={fieldError || false}
                onChange={(event) => {
                  setDraftEmail(event.target.value);
                  if (!draftRead) markCreateFlowInteraction();
                  setFieldError(null);
                  setPasteResult(null);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (!addWaits) addFrom(draftEmail);
                }}
              />
            </div>
            <div className="shrink-0 pt-[28px]">
              <Button
                type="button"
                size="large"
                buttonType="outline"
                palette="default"
                disabled={addWaits || draftEmail.trim() === ""}
                onClick={() => {
                  addFrom(draftEmail);
                  // An empty field turns this button off, which drops its focus.
                  fieldRef.current?.focus();
                }}
              >
                {t("add")}
              </Button>
            </div>
          </div>

          {/* Stays on the page while empty, or the first result is not read out. */}
          <div
            role="status"
            className={pasteResult ? "" : "-mt-[var(--space-600)]"}
          >
            {pasteResult ? (
              <div className="flex items-center gap-[var(--space-200)]">
                <span className="shrink-0 text-[color:var(--color-content-default-primary)]">
                  <Icon name="warning" size={24} />
                </span>
                <p className="min-w-0 text-medium-paragraph text-[var(--color-content-default-primary)]">
                  {pasteResult}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {rows.length > 0 ? (
          <div
            ref={listRef}
            className={`flex w-full flex-col border-t border-[var(--color-border-default-secondary)] ${
              fieldError || pasteResult
                ? "[&_button]:scroll-mt-60"
                : "[&_button]:scroll-mt-32"
            } [&_button]:scroll-mb-4`}
          >
            {visibleRows.map((row) => (
              <InvitePersonRow
                key={row.isYou ? `you:${row.email}` : row.email}
                email={row.email}
                youLabel={row.isYou ? t("you") : undefined}
                notSentLabel={
                  !row.isYou && failedInviteEmails.has(row.email)
                    ? t("notSent")
                    : undefined
                }
                removeAria={t("removeAria").replace("{email}", row.email)}
                disabled={finishing}
                onRemove={row.isYou ? undefined : () => handleRemove(row.email)}
              />
            ))}
            {hiddenCount > 0 ? (
              <div className="pt-[var(--space-300)] pb-[var(--space-100)]">
                <InlineTextButton
                  onClick={() => {
                    markCreateFlowInteraction();
                    setExpanded(true);
                  }}
                >
                  {t("showMore").replace("{count}", String(hiddenCount))}
                </InlineTextButton>
              </div>
            ) : null}
          </div>
        ) : null}

        {twoColumns ? null : (
          <SuggestChangesField id="suggest-changes" className="lg:hidden" />
        )}

        {peopleCount > 0 ? (
          <p className="text-medium-label text-[var(--color-content-default-primary)]">
            {countLine}
          </p>
        ) : null}
        <p className="measure-small text-small-paragraph text-[var(--color-content-default-secondary)]">
          {t("privacy")}
        </p>
        <InviteRulePreview className="flex lg:hidden" />
      </div>
    </CreateFlowTwoColumnSelectShell>
  );
}
