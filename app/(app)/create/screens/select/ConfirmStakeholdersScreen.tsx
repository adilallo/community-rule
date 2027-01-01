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
import TextArea from "../../../../components/controls/TextArea";
import TextInput from "../../../../components/controls/TextInput";
import Alert from "../../../../components/modals/Alert";
import Icon from "../../../../components/asset/icon";
import { useTranslation } from "../../../../contexts/MessagesContext";
import {
  deleteRuleStakeholder,
  fetchAuthSession,
  fetchRuleStakeholders,
  type RuleStakeholderListItem,
  type RuleStakeholderMutationResult,
} from "../../../../../lib/create/api";
import { clampCreateFlowField } from "../../../../../lib/create/createFlowFieldLimits";
import {
  listAfterReading,
  readInviteList,
} from "../../../../../lib/create/inviteList";
import {
  INVITE_MESSAGE_DRAFT_MAX,
  inviteMessageIsTooLong,
} from "../../../../../lib/create/inviteMessage";
import { capitalizeCountWord } from "../../../../../lib/create/inviteSendFailedCopy";
import {
  formatInviteCountWord,
  parseInvitePaste,
} from "../../../../../lib/create/parseInviteEmails";
import { MAX_STAKEHOLDER_EMAILS } from "../../../../../lib/create/stakeholderLimits";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowFinishing } from "../../context/CreateFlowFinishingContext";
import {
  useCreateFlowInviteBox,
  type SentInvites,
} from "../../context/CreateFlowInviteBoxContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import { InviteRulePreview } from "../../components/InviteRulePreview";
import { readAnonymousCreateFlowStateUntracked } from "../../utils/anonymousDraftStorage";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
} from "../../utils/flowSteps";

/**
 * The field stops under the top bar and the names pass under it. From `lg` the
 * browser counts `top` from inside the shell's 40 of padding, so it is negative.
 */
const PINNED_FIELD_CLASS =
  "tall:sticky tall:top-0 tall:z-[1] tall:lg:-top-[var(--space-1000)] bg-[var(--color-surface-default-primary)]";

/**
 * Takes over the shell's 48 of padding, so the fade can lie in it. The height
 * lets the field reach the top bar however short the list is: the column, its
 * 40 of padding above and those 48.
 */
const LIST_PART_CLASS =
  "-mb-[var(--space-1200)] tall:lg:min-h-[calc(100%+var(--space-1000)+var(--space-1200))]";

/** Larger than the shared field's own label, so both fields bring theirs. */
const FIELD_LABEL_CLASS =
  "text-medium-label text-[color:var(--color-content-default-primary)]";

/** A single pasted address goes into the field like any other text. */
const LIST_PATTERN = /[\s,;<]/;

type Person = {
  email: string;
  status: "you" | "notSent" | "sending" | "canRead" | null;
  isRemovable: boolean;
};

const STATUS_KEY = {
  you: "you",
  notSent: "notSent",
  sending: "sending",
  canRead: "canRead",
} as const;

function InvitePersonRow({
  person: { email, status, isRemovable },
  isNew,
  isWaiting,
  disabled,
  onRemove,
}: {
  person: Person;
  isNew: boolean;
  /** The server is taking them off. The button keeps focus meanwhile. */
  isWaiting: boolean;
  disabled: boolean;
  onRemove: () => void;
}) {
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  return (
    <div
      className={`flex w-full items-center gap-[var(--space-300)] border-b border-[var(--color-border-default-secondary)] py-[var(--space-200)] ${isNew ? "motion-fade" : ""}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-[var(--space-200)]">
        <p className="truncate text-medium-paragraph text-[var(--color-content-default-primary)]">
          {email}
        </p>
        {status ? (
          <p
            key={status}
            className={`shrink-0 text-small-label ${status === "you" ? "" : "motion-fade"} ${
              status === "notSent"
                ? "text-[var(--color-content-default-negative-primary)]"
                : "text-[var(--color-content-default-tertiary)]"
            }`}
          >
            {t(STATUS_KEY[status])}
          </p>
        ) : null}
      </div>
      {isRemovable ? (
        <button
          type="button"
          data-remove-invite={email}
          disabled={disabled}
          aria-disabled={isWaiting || undefined}
          onClick={isWaiting ? undefined : onRemove}
          aria-label={t("removeAria").replace("{email}", email)}
          className="flex h-[30px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)] disabled:cursor-not-allowed disabled:text-[color:var(--color-content-default-tertiary)] aria-disabled:cursor-default"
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
function MessageField({ id, className }: { id: string; className: string }) {
  const { state, updateState, markCreateFlowInteraction } = useCreateFlow();
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  const finishing = useCreateFlowFinishing();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const value = state.inviteMessage ?? "";
  const isTooLong = inviteMessageIsTooLong(value);

  const save = (next: string) => {
    markCreateFlowInteraction();
    updateState(
      { inviteMessage: clampCreateFlowField(next, INVITE_MESSAGE_DRAFT_MAX) },
      { typed: true },
    );
  };

  // As for the address below: early text fires no `onChange`.
  useLayoutEffect(() => {
    const early = fieldRef.current?.value;
    if (!early || early === value) return;
    // A browser may put the text back itself on a reload. That is no edit.
    const stored = readAnonymousCreateFlowStateUntracked();
    if (early !== stored.inviteMessage) save(early);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as the step becomes ready
  }, []);

  return (
    <div
      className={`flex w-full min-w-0 max-w-[564px] md:max-lg:max-w-none flex-col gap-[var(--space-200)] ${className}`}
    >
      <label htmlFor={id} className={FIELD_LABEL_CLASS}>
        {t("messageLabel")}{" "}
        <span className="font-normal text-[color:var(--color-content-default-tertiary)]">
          {t("messageOptional")}
        </span>
      </label>
      <TextArea
        ref={fieldRef}
        id={id}
        value={value}
        placeholder={t("messagePlaceholder")}
        maxLength={INVITE_MESSAGE_DRAFT_MAX}
        autoComplete="off"
        disabled={finishing}
        error={isTooLong}
        textHint={isTooLong ? t("messageTooLong") : t("messageHint")}
        onChange={(event) => save(event.target.value)}
      />
    </div>
  );
}

const EMAIL_FIELD_ID = "invite-member-email";
const MESSAGE_FIELD_ID = "invite-message";
const WIDE_MESSAGE_FIELD_ID = "invite-message-wide";

const emailOf = (row: RuleStakeholderListItem) =>
  row.email.trim().toLowerCase();

export function ConfirmStakeholdersScreen() {
  const searchParams = useSearchParams();
  const { state, updateState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  const finishing = useCreateFlowFinishing();
  const twoColumns = useTwoColumns();

  const {
    setTakeTypedAddress,
    setHasTypedAddress,
    setUnsentOnRule,
    sentInvites,
  } = useCreateFlowInviteBox();
  const isInvitingToRule =
    sentInvites !== null ||
    searchParams?.get(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY) ===
      CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE;
  const ruleId = isInvitingToRule
    ? (sentInvites?.ruleId ?? state.editingPublishedRuleId?.trim() ?? "")
    : "";

  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [pasteResult, setPasteResult] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string[]>([]);
  /** Who the server has on this Rule, and the send it was asked after. */
  const [readers, setReaders] = useState<{
    rows: RuleStakeholderListItem[];
    after: SentInvites | null;
  } | null>(null);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeFailure, setRemoveFailure] = useState<{
    title: string;
    description: string;
  } | null>(null);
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

  // Both answers below can come after the list has changed.
  const latestStateRef = useRef(state);
  useLayoutEffect(() => {
    latestStateRef.current = state;
  });

  useEffect(() => {
    if (!ruleId || finishing) return;
    let cancelled = false;
    void fetchRuleStakeholders(ruleId).then((rows) => {
      if (cancelled) return;
      setHasLoadFailed(rows === null);
      if (rows === null) return;
      const listed = latestStateRef.current.stakeholderEmails ?? [];
      setReaders((before) => {
        // Nobody changes places while the person is looking at them.
        const onPage = [
          ...listed,
          ...(sentInvites?.emails ?? []),
          ...(before?.rows ?? []).map(emailOf),
        ];
        const place = (row: RuleStakeholderListItem) => {
          const index = onPage.indexOf(emailOf(row));
          return index === -1 ? onPage.length : index;
        };
        return {
          rows: [...rows].sort((a, b) => place(a) - place(b)),
          after: sentInvites,
        };
      });
      const patch = listAfterReading(latestStateRef.current, rows);
      if (patch) updateState(patch);
      setUnsentOnRule(
        rows.filter((row) => row.status === "unsent").map(emailOf),
      );
    });
    return () => {
      cancelled = true;
      // A mail that fails in the next send takes the person off the Rule.
      setUnsentOnRule([]);
    };
  }, [ruleId, finishing, sentInvites, updateState, setUnsentOnRule]);

  const inviteList = readInviteList(state, ownerEmail);
  const onRule: Person[] = (readers?.rows ?? [])
    .filter(
      (row) => !invitees.includes(emailOf(row)) && row.status !== "unsent",
    )
    .map((row) => ({
      email: emailOf(row),
      status: row.status === "sending" ? "sending" : "canRead",
      isRemovable: row.status !== "sending",
    }));
  // Known to be sent before the server has been asked again.
  const justSent: Person[] = (
    sentInvites && readers?.after !== sentInvites ? sentInvites.emails : []
  )
    .filter(
      (email) =>
        !invitees.includes(email) &&
        !onRule.some((person) => person.email === email),
    )
    .map((email) => ({ email, status: "canRead", isRemovable: false }));
  const statusOf = (email: string): Person["status"] => {
    if (inviteList.notSent.includes(email)) return "notSent";
    if (inviteList.sent.includes(email)) return "canRead";
    const row = readers?.rows.find((reader) => emailOf(reader) === email);
    return row?.status === "sending" ? "sending" : null;
  };
  const people: Person[] = [
    ...(ownerEmail
      ? [{ email: ownerEmail, status: "you" as const, isRemovable: false }]
      : []),
    ...invitees.map((email) => ({
      email,
      status: statusOf(email),
      isRemovable: true,
    })),
    ...justSent,
    ...onRule,
  ];

  // Without this, focus falls to the page when the pressed button goes away.
  useEffect(() => {
    const removedIndex = removedIndexRef.current;
    if (removedIndex === null) return;
    removedIndexRef.current = null;
    const next = listRef.current?.querySelectorAll<HTMLButtonElement>(
      "[data-remove-invite]",
    )[removedIndex];
    (next ?? fieldRef.current)?.focus();
  }, [invitees, readers]);

  const unsentCount = inviteList.waiting.length + inviteList.notSent.length;
  const readerCount = inviteList.sent.length + justSent.length + onRule.length;
  const isOnTheirWay = sentInvites !== null && unsentCount === 0;
  const countWords = (one: string, many: string, count: number) =>
    count === 1
      ? t(one)
      : t(many).replace("{count}", capitalizeCountWord(count));
  const countLine = (): string | null => {
    if (unsentCount === 0) {
      if (readerCount > 0 || (ruleId && readers === null)) return null;
      return t("countNone");
    }
    if (inviteList.waiting.length > 0) {
      return readerCount > 0
        ? countWords("countNewOne", "countNewMany", unsentCount)
        : countWords("countOne", "countMany", unsentCount);
    }
    const notSent = countWords("notSentOne", "notSentMany", unsentCount);
    if (readerCount === 0) return notSent;
    const others =
      readerCount === 1
        ? t("othersHaveItOne")
        : t("othersHaveItMany").replace(
            "{count}",
            formatInviteCountWord(readerCount),
          );
    return `${notSent} ${others}`;
  };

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
      [...invitees, ...[...justSent, ...onRule].map((person) => person.email)],
      MAX_STAKEHOLDER_EMAILS,
      ownerEmail,
    );
    const everyone = [...added, ...invitees];
    if (added.length > 0) {
      persistInvitees(everyone);
      setJustAdded(added);
    }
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

  useEffect(() => {
    setTakeTypedAddress(() => {
      const everyone =
        draftEmail.trim() === "" ? invitees : addFrom(draftEmail, true);
      if (!everyone) {
        fieldRef.current?.focus();
        return null;
      }
      if (inviteMessageIsTooLong(state.inviteMessage)) {
        document
          .getElementById(twoColumns ? WIDE_MESSAGE_FIELD_ID : MESSAGE_FIELD_ID)
          ?.focus();
        return null;
      }
      return everyone;
    });
    return () => setTakeTypedAddress(null);
  });

  const hasTypedAddress = draftEmail.trim() !== "";
  useEffect(() => {
    setHasTypedAddress(hasTypedAddress);
    return () => setHasTypedAddress(false);
  }, [hasTypedAddress, setHasTypedAddress]);

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const text = event.clipboardData.getData("text");
    if (addWaits || !LIST_PATTERN.test(text.trim())) return;
    event.preventDefault();
    addFrom(draftEmail.trim() ? `${draftEmail}, ${text}` : text);
  };

  /** The server's own words only where they say more than "try again". */
  const removeFailureText = (
    result: Extract<RuleStakeholderMutationResult, { ok: false }>,
  ): string => {
    if (result.status === 409) return result.error;
    if (result.status !== 429) return t("actionFailed");
    if (!result.retryAfterMs || result.retryAfterMs <= 0) return result.error;
    return t("rateLimited").replace(
      "{seconds}",
      String(Math.ceil(result.retryAfterMs / 1000)),
    );
  };

  const handleRemove = async (email: string) => {
    if (removing) return;
    markCreateFlowInteraction();
    setPasteResult(null);
    setRemoveFailure(null);
    const findRow = (rows: readonly RuleStakeholderListItem[] | undefined) =>
      rows?.find((reader) => emailOf(reader) === email);
    const showFailure = (description: string) =>
      setRemoveFailure({
        title: t("removeFailedTitle").replace("{email}", email),
        description,
      });
    let row = findRow(readers?.rows);
    // The list may not have been read since they were mailed. Their link would
    // go on working with their name gone from the page.
    if (ruleId && !row && state.inviteAttempt?.emails.includes(email)) {
      setRemoving(email);
      const rows = await fetchRuleStakeholders(ruleId);
      setRemoving(null);
      if (rows === null) {
        showFailure(t("actionFailed"));
        return;
      }
      row = findRow(rows);
    }
    if (row) {
      const { id } = row;
      setRemoving(email);
      const result = await deleteRuleStakeholder(ruleId, id);
      setRemoving(null);
      // 404: an earlier try that lost its answer already removed them.
      if (result.ok === false && result.status !== 404) {
        showFailure(removeFailureText(result));
        return;
      }
      setReaders(
        (before) =>
          before && {
            ...before,
            rows: before.rows.filter((reader) => reader.id !== id),
          },
      );
    }
    const buttons = [
      ...(listRef.current?.querySelectorAll<HTMLElement>(
        "[data-remove-invite]",
      ) ?? []),
    ];
    const index = buttons.findIndex(
      (button) => button.dataset.removeInvite === email,
    );
    const focused = document.activeElement;
    if (focused === document.body || focused === buttons[index]) {
      removedIndexRef.current = index;
    }
    const latest = latestStateRef.current;
    const isOther = (item: string) => item.trim().toLowerCase() !== email;
    if ((latest.stakeholderEmails ?? []).every(isOther)) return;
    updateState({
      stakeholderEmails: latest.stakeholderEmails?.filter(isOther),
      failedInviteEmails: latest.failedInviteEmails?.filter(isOther),
    });
  };

  const shownLine =
    ruleId && readerCount > 0 ? "descriptionInvited" : "description";
  const header = (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-300)]">
      <CreateFlowHeaderLockup
        title={t("title")}
        description={
          <span className="grid measure-medium text-medium-paragraph *:[grid-area:1/1]">
            {/* Both lines keep their height, so nothing moves when the words change. */}
            {(["description", "descriptionInvited"] as const).map((line) => (
              <span
                key={line}
                className={
                  isOnTheirWay || line !== shownLine ? "invisible" : ""
                }
              >
                {t(line)}
              </span>
            ))}
            {isOnTheirWay ? (
              <span className="motion-fade">{t("onTheirWay")}</span>
            ) : null}
          </span>
        }
        justification="left"
      />
      {twoColumns === false ? null : (
        <MessageField id={WIDE_MESSAGE_FIELD_ID} className="hidden lg:flex" />
      )}
    </div>
  );
  const peopleLine = countLine();

  return (
    <CreateFlowTwoColumnSelectShell
      header={header}
      lgVerticalAlign="start"
    >
      {/* From `md` to `lg` 32 is the smallest gap under a title, and more would
          push the email field under the footer at 640 by 800. */}
      <InviteRulePreview className="flex -mb-[var(--space-600)] md:-mt-[var(--space-100)] lg:-mt-[var(--space-400)]" />
      <div
        className={`flex w-full max-w-[564px] md:max-lg:max-w-none shrink-0 min-w-0 flex-col gap-[var(--space-600)] ${LIST_PART_CLASS}`}
      >
        <div
          className={`-mb-[var(--space-400)] flex w-full flex-col gap-[var(--space-400)] py-[var(--space-400)] ${PINNED_FIELD_CLASS}`}
        >
          <div
            className="flex w-full items-start gap-[var(--space-200)]"
            onPasteCapture={handlePaste}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-200)]">
              <label htmlFor={EMAIL_FIELD_ID} className={FIELD_LABEL_CLASS}>
                {t("emailLabel")}
              </label>
              <TextInput
                ref={fieldRef}
                id={EMAIL_FIELD_ID}
                type="email"
                inputSize="medium"
                placeholder={t("emailPlaceholder")}
                value={draftEmail}
                autoComplete="off"
                autoFocus
                disabled={finishing}
                error={Boolean(fieldError)}
                textHint={fieldError || t("emailHint")}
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
            className={pasteResult ? "" : "-mt-[var(--space-400)]"}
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
          {removeFailure ? (
            <Alert
              type="banner"
              status="danger"
              size="s"
              title={removeFailure.title}
              description={removeFailure.description}
              onClose={() => setRemoveFailure(null)}
            />
          ) : null}
        </div>

        {people.length > 0 ? (
          <div
            ref={listRef}
            className={`flex w-full flex-col border-t border-[var(--color-border-default-secondary)] ${
              pasteResult || removeFailure
                ? "[&_button]:scroll-mt-72"
                : "[&_button]:scroll-mt-40"
            } [&_button]:scroll-mb-8`}
          >
            {people.map((person) => (
              <InvitePersonRow
                // An invitation can be to the address the owner has now.
                key={person.status === "you" ? "you" : person.email}
                person={person}
                isNew={justAdded.includes(person.email)}
                isWaiting={removing === person.email}
                disabled={finishing}
                onRemove={() => void handleRemove(person.email)}
              />
            ))}
          </div>
        ) : null}
        {ruleId && readers === null ? (
          <p
            role="status"
            className="text-small-paragraph text-[var(--color-content-default-secondary)]"
          >
            {hasLoadFailed ? t("loadFailed") : t("loading")}
          </p>
        ) : null}

        {twoColumns ? null : (
          <MessageField id={MESSAGE_FIELD_ID} className="lg:hidden" />
        )}

        {peopleLine ? (
          <p className="text-medium-label text-[var(--color-content-default-primary)]">
            {peopleLine}
          </p>
        ) : null}
        <p className="measure-small text-small-paragraph text-[var(--color-content-default-secondary)]">
          {t("privacy")}
        </p>
        <div
          aria-hidden
          className="pointer-events-none mt-auto h-8 w-full shrink-0 bg-gradient-to-t from-[var(--color-surface-default-primary)] to-transparent tall:sticky tall:-bottom-[var(--space-1200)]"
        />
      </div>
    </CreateFlowTwoColumnSelectShell>
  );
}
