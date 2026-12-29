"use client";

/**
 * Figma: Overlay / Modal / Share (24972:2094)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=24972-2094
 */
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useMediaQuery } from "../../../hooks";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleShare,
  patchRuleShare,
  type RuleStakeholderMutationResult,
} from "../../../../lib/create/api";
import {
  inviteOutcomeUnknown,
  watchInvites,
} from "../../../../lib/create/inviteSync";
import {
  forgetKeptShare,
  keepShare,
  takeKeptShare,
} from "../../../../lib/create/keptShare";
import { MAX_STAKEHOLDER_EMAILS } from "../../../../lib/create/stakeholderLimits";
import {
  formatInviteCountWord,
  parseInvitePaste,
} from "../../../../lib/create/parseInviteEmails";
import {
  emailInitials,
  visibleShareReaders,
  type RuleShareSettings,
  type SharePerson,
} from "../../../../lib/ruleShareTypes";
import { RULE_VISIBILITY } from "../../../../lib/ruleVisibility";
import { COPIED_MS } from "../../../../lib/motion";
import {
  useCreateModalA11y,
  useHeaderBackFocus,
} from "../Create/useCreateModalA11y";
import { ShareView } from "./Share.view";
import type {
  ShareCopy,
  ShareInviteMessage,
  SharePart,
  SharePhase,
  ShareProps,
} from "./Share.types";

/** An email field drops line breaks, which would run pasted addresses together. */
const LINE_BREAKS = /\s*[\r\n\t]+\s*/g;

function titleCountWord(n: number): string {
  const word = formatInviteCountWord(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function countWords(count: number, one: string, many: string): string[] {
  if (count === 0) return [];
  return [count === 1 ? one : many.replace("{count}", titleCountWord(count))];
}

function sentWords(copy: ShareCopy, count: number): string[] {
  if (count === 0) return [];
  return [
    count === 1
      ? copy.inviteSentOne
      : copy.inviteSentMany.replace("{count}", formatInviteCountWord(count)),
  ];
}

/** After some went out, the short words keep the message on one line. */
function limitWords(copy: ShareCopy, limit: string, someSent: boolean): string {
  return someSent ? limit : `${limit} ${copy.inviteAskOrganizer}`;
}

function refusalWords(
  copy: ShareCopy,
  res: Extract<RuleStakeholderMutationResult, { ok: false }>,
  someSent: boolean,
): string {
  if (res.status === 429) {
    if (res.retryAfterMs == null || res.retryAfterMs <= 0) {
      return limitWords(copy, copy.inviteDayLimit, someSent);
    }
    const seconds = Math.ceil(res.retryAfterMs / 1000);
    return seconds === 1
      ? copy.inviteRateLimitedOne
      : copy.inviteRateLimited.replace("{seconds}", String(seconds));
  }
  // The field takes only what the server takes, so what is left is a full list.
  if (res.status === 400) {
    return limitWords(copy, copy.inviteRuleLimit, someSent);
  }
  return someSent ? copy.inviteRestFailed : copy.inviteFailed;
}

function toReader(email: string): SharePerson {
  return { email, initials: emailInitials(email), role: "reader" };
}

const ShareContainer = memo<ShareProps>((props) => {
  const {
    isOpen,
    onClose: closeShare,
    ruleId = null,
    previewSettings,
    onRequestLogin,
    className = "",
  } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const { share: copy, shareGuest } = useMessages().modals;
  const isWide = useMediaQuery("md");
  const inviteFieldRef = useRef<HTMLInputElement>(null);
  const peopleLabelRef = useRef<HTMLParagraphElement>(null);
  const whoCanReadRef = useRef<HTMLParagraphElement>(null);
  /** Counts closings, so an answer that comes after one is dropped. */
  const closingsRef = useRef(0);
  /** What Share kept for a login comes back with the first read only. */
  const loadedRef = useRef(false);
  const retriedLoadRef = useRef(false);
  /** Turn on link leaves the page once it worked, and takes focus with it. */
  const turnedOnRef = useRef(false);
  /** Sent from here, but nobody could say whether the mail went out. */
  const unansweredRef = useRef(new Set<string>());

  const [settings, setSettings] = useState<RuleShareSettings | null>(
    previewSettings ?? null,
  );
  const [phase, setPhase] = useState<SharePhase>("idle");
  const [everyoneOpen, setEveryoneOpen] = useState(false);
  const [communityAgreed, setCommunityAgreed] = useState(false);
  const [inviteValue, setInviteValue] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<ShareInviteMessage | null>(
    null,
  );
  const [justInvited, setJustInvited] = useState<string[]>([]);
  const [turnOnBusy, setTurnOnBusy] = useState(false);
  const [turnOnError, setTurnOnError] = useState<string | null>(null);
  const [turnOffBusy, setTurnOffBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadNonce, setLoadNonce] = useState(0);
  const [removingReader, setRemovingReader] = useState<SharePerson | null>(
    null,
  );
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);

  const part: SharePart =
    phase === "remove" || phase === "turnOff" ? phase : "share";

  const onClose = useCallback(() => {
    forgetKeptShare();
    closeShare();
  }, [closeShare]);

  /** The login link opens a new tab, so what stands here now is kept for it. */
  const askToLogIn = useCallback(
    (invite: string) => {
      if (ruleId && settings) {
        keepShare(ruleId, settings.ownerEmail, {
          invite,
          question: phase === "idle" ? null : phase,
          communityAgreed,
          removing: removingReader?.email ?? null,
        });
      }
      onRequestLogin?.();
    },
    [communityAgreed, onRequestLogin, phase, removingReader, ruleId, settings],
  );

  useCreateModalA11y(isOpen, onClose, dialogRef);
  useHeaderBackFocus(isOpen, part !== "share", dialogRef);

  useEffect(() => {
    if (!isOpen) {
      setPhase("idle");
      setEveryoneOpen(false);
      setCommunityAgreed(false);
      setInviteValue("");
      setInviteBusy(false);
      setInviteMessage(null);
      setJustInvited([]);
      closingsRef.current += 1;
      loadedRef.current = false;
      retriedLoadRef.current = false;
      unansweredRef.current.clear();
      setLoadNonce(0);
      setLinkCopied(false);
      setCopyFailed(false);
      setTurnOnBusy(false);
      setTurnOnError(null);
      setTurnOffBusy(false);
      setSaveFailed(false);
      setLoadFailed(false);
      setRemovingReader(null);
      setRemoveBusy(false);
      setRemoveFailed(false);
      if (!previewSettings) setSettings(null);
      return;
    }
    if (previewSettings) {
      setSettings(previewSettings);
      setLoadFailed(false);
      return;
    }
    if (!ruleId) return;
    let cancelled = false;
    void (async () => {
      const res = await fetchRuleShare(ruleId);
      if (cancelled) return;
      if (res.ok === false) {
        if (res.status === 401) {
          onRequestLogin?.();
          onClose();
          return;
        }
        setSettings(null);
        setLoadFailed(true);
        return;
      }
      setLoadFailed(false);
      setSettings(res.share);
      if (loadedRef.current) return;
      loadedRef.current = true;
      const kept = takeKeptShare(ruleId, res.share.ownerEmail);
      if (!kept) return;
      const removing = res.share.readers.find((r) => r.email === kept.removing);
      const linkIsOff = res.share.visibility === RULE_VISIBILITY.private;
      setInviteValue(kept.invite);
      if (kept.question === "remove" && removing) {
        setRemovingReader(removing);
        setPhase("remove");
      } else if (kept.question === "confirm" && linkIsOff) {
        setCommunityAgreed(kept.communityAgreed);
        setPhase("confirm");
      } else if (kept.question === "turnOff" && !linkIsOff) {
        setPhase("turnOff");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, loadNonce, onClose, onRequestLogin, previewSettings, ruleId]);

  // The browser's Back leaves the page without closing Share first.
  useEffect(
    () => () => {
      closingsRef.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (!linkCopied) return;
    const timer = setTimeout(() => setLinkCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [linkCopied]);

  // Show more people leaves the page when it is pressed, and takes focus with it.
  useEffect(() => {
    if (everyoneOpen) peopleLabelRef.current?.focus();
  }, [everyoneOpen]);

  // Try again leaves the page once the details load, and takes focus with it.
  useEffect(() => {
    if (!settings || !retriedLoadRef.current) return;
    retriedLoadRef.current = false;
    inviteFieldRef.current?.focus();
  }, [settings]);

  useEffect(() => {
    if (!settings || !turnedOnRef.current) return;
    turnedOnRef.current = false;
    whoCanReadRef.current?.focus();
  }, [settings]);

  /**
   * For a change that saved after Share was closed. Opened again since, it may
   * have read the Rule before that change. While it is closed this reads nothing.
   */
  const readAgain = useCallback(() => setLoadNonce((n) => n + 1), []);

  const applySettings = useCallback((next: RuleShareSettings) => {
    forgetKeptShare();
    setSettings(next);
    setPhase("idle");
    setCommunityAgreed(false);
    setSaveFailed(false);
    setLinkCopied(false);
    setCopyFailed(false);
  }, []);

  const handleChangeLink = useCallback(() => {
    if (!settings || turnOnBusy) return;
    if (settings.visibility !== RULE_VISIBILITY.private) {
      setSaveFailed(false);
      setPhase("turnOff");
      return;
    }
    setPhase((now) => (now === "confirm" ? "idle" : "confirm"));
    setCommunityAgreed(false);
    setTurnOnError(null);
  }, [settings, turnOnBusy]);

  const handleTurnOnLink = useCallback(async () => {
    if (!settings || turnOnBusy) return;
    if (!communityAgreed) {
      setTurnOnError(shareGuest.checkBoxFirst);
      return;
    }
    setTurnOnError(null);
    if (!ruleId) {
      turnedOnRef.current = true;
      applySettings({
        ...settings,
        visibility: RULE_VISIBILITY.shared_by_link,
        shareSlug: settings.shareSlug ?? "k7f2-9qxm",
        shareUrlDisplay:
          settings.shareUrlDisplay ?? "communityrule.info/r/k7f2-9qxm",
      });
      return;
    }
    setTurnOnBusy(true);
    const closings = closingsRef.current;
    const res = await patchRuleShare(ruleId, "shared_by_link", true);
    if (closings !== closingsRef.current) {
      if (res.ok) readAgain();
      return;
    }
    setTurnOnBusy(false);
    if (res.ok === false) {
      if (res.status === 401 && onRequestLogin) askToLogIn(inviteValue);
      else setTurnOnError(copy.turnOnFailed);
      return;
    }
    turnedOnRef.current = true;
    applySettings(res.share);
  }, [
    applySettings,
    askToLogIn,
    communityAgreed,
    copy,
    inviteValue,
    onRequestLogin,
    readAgain,
    ruleId,
    settings,
    shareGuest,
    turnOnBusy,
  ]);

  const handleConfirmTurnOff = useCallback(async () => {
    if (!settings || turnOffBusy) return;
    if (!ruleId) {
      applySettings({
        ...settings,
        visibility: RULE_VISIBILITY.private,
        shareSlug: null,
        shareUrlDisplay: null,
      });
      return;
    }
    setSaveFailed(false);
    setTurnOffBusy(true);
    const closings = closingsRef.current;
    const res = await patchRuleShare(ruleId, "private");
    if (closings !== closingsRef.current) {
      if (res.ok) readAgain();
      return;
    }
    setTurnOffBusy(false);
    if (res.ok) {
      applySettings(res.share);
      return;
    }
    if (res.ok === false && res.status === 401 && onRequestLogin) {
      askToLogIn(inviteValue);
    } else setSaveFailed(true);
  }, [
    applySettings,
    askToLogIn,
    inviteValue,
    onRequestLogin,
    readAgain,
    ruleId,
    settings,
    turnOffBusy,
  ]);

  const handleInvite = useCallback(async () => {
    if (!settings || inviteBusy || inviteValue.trim() === "") return;
    // The owner counts as already there, and not toward the people invited.
    // Someone whose mail is not known to be out can be sent again: the server
    // refuses a second mail.
    const { added, invalid, overLimit, skippedDuplicate } = parseInvitePaste(
      inviteValue,
      settings.readers.filter((r) => !r.invite).map((r) => r.email),
      MAX_STAKEHOLDER_EMAILS,
      settings.ownerEmail,
    );
    const isList =
      added.length + invalid.length + overLimit.length + skippedDuplicate > 1;

    setInviteMessage(null);
    setJustInvited([]);
    setInviteBusy(true);
    const closings = closingsRef.current;
    const sent: string[] = [];
    let tried = 0;
    let repeats = skippedDuplicate;
    let refusal: string | null = null;
    let listChanged = false;
    let loggedOut = false;
    for (const email of added) {
      const res: RuleStakeholderMutationResult = ruleId
        ? await addRuleStakeholder(ruleId, email)
        : { ok: true };
      if (res.ok === false && ruleId && inviteOutcomeUnknown(res)) {
        const settled = await watchInvites(ruleId, [email], {
          alreadyListed: res.status === 409,
        });
        listChanged = true;
        if (settled.unknown.length > 0) {
          unansweredRef.current.add(email);
          refusal =
            sent.length > 0 ? copy.inviteRestUnknown : copy.inviteUnknown;
          break;
        }
        const wasUnanswered = unansweredRef.current.delete(email);
        if (settled.failed.length > 0) {
          refusal = refusalWords(copy, res, sent.length > 0);
          break;
        }
        if (res.status === 409 && !wasUnanswered) repeats += 1;
        else sent.push(email);
      } else if (res.ok === false && res.status === 401 && onRequestLogin) {
        loggedOut = true;
        break;
      } else if (res.ok === false) {
        refusal = refusalWords(copy, res, sent.length > 0);
        break;
      } else sent.push(email);
      tried += 1;
    }
    const mustRead = sent.length > 0 || listChanged;
    if (closings !== closingsRef.current) {
      if (mustRead) readAgain();
      return;
    }
    const next = ruleId && mustRead ? await fetchRuleShare(ruleId) : null;
    if (closings !== closingsRef.current) return;

    setInviteBusy(false);
    if (next?.ok) setSettings(next.share);
    else if (sent.length > 0) {
      setSettings({
        ...settings,
        readers: [
          ...settings.readers.filter((r) => !sent.includes(r.email)),
          ...sent.map(toReader),
        ],
      });
    }
    setJustInvited(sent);
    if (sent.length > 0) forgetKeptShare();
    const left = [...added.slice(tried), ...invalid, ...overLimit];
    if (loggedOut) {
      setInviteValue(left.join(", "));
      askToLogIn(left.join(", "));
      return;
    }

    if (!isList && sent.length === 0) {
      const text =
        refusal ??
        (overLimit.length > 0
          ? limitWords(copy, copy.inviteRuleLimit, false)
          : repeats > 0
            ? copy.inviteDuplicate
            : copy.inviteInvalid);
      setInviteMessage({ kind: refusal ? "send" : "field", text });
      return;
    }

    setInviteValue(left.join(", "));
    // An empty field turns the button off, which drops its focus.
    if (left.length === 0) inviteFieldRef.current?.focus();
    if (!isList) return;
    const reason = refusal
      ? [refusal]
      : overLimit.length > 0
        ? [limitWords(copy, copy.inviteRuleLimit, sent.length > 0)]
        : [
            ...countWords(
              invalid.length,
              copy.inviteInvalidOne,
              copy.inviteInvalidMany,
            ),
            ...countWords(repeats, copy.inviteRepeatOne, copy.inviteRepeatMany),
          ];
    setInviteMessage({
      kind: refusal ? "send" : left.length > 0 ? "field" : "sent",
      text: [...sentWords(copy, sent.length), ...reason].join(" "),
    });
  }, [
    askToLogIn,
    copy,
    inviteBusy,
    inviteValue,
    onRequestLogin,
    readAgain,
    ruleId,
    settings,
  ]);

  const handleInvitePaste = useCallback(
    (event: ClipboardEvent<HTMLElement>) => {
      const text = event.clipboardData.getData("text").trim();
      if (inviteBusy || !/[\r\n\t]/.test(text)) return;
      event.preventDefault();
      const list = text.replace(LINE_BREAKS, ", ");
      setInviteValue((typed) => (typed.trim() ? `${typed}, ${list}` : list));
      setInviteMessage(null);
    },
    [inviteBusy],
  );

  const handleRetryLoad = useCallback(() => {
    if (!loadFailed) return;
    retriedLoadRef.current = true;
    setLoadFailed(false);
    setSettings(null);
    setLoadNonce((n) => n + 1);
  }, [loadFailed]);

  const handleRemoveReader = useCallback((reader: SharePerson) => {
    setRemovingReader(reader);
    setRemoveFailed(false);
    setInviteMessage(null);
    setJustInvited([]);
    setPhase("remove");
  }, []);

  const handleCancelRemove = useCallback(() => {
    setRemovingReader(null);
    setRemoveFailed(false);
    setPhase("idle");
  }, []);

  const handleConfirmRemove = useCallback(async () => {
    if (!settings || !removingReader || removeBusy) return;
    if (!ruleId) {
      setSettings({
        ...settings,
        readers: settings.readers.filter(
          (r) => r.email !== removingReader.email && r.id !== removingReader.id,
        ),
      });
      setRemovingReader(null);
      setPhase("idle");
      return;
    }
    setRemoveBusy(true);
    setRemoveFailed(false);
    const closings = closingsRef.current;
    let stakeholderId = removingReader.id;
    let loggedOut = false;
    if (!stakeholderId) {
      // Added while the list could not be read again.
      const current = await fetchRuleShare(ruleId);
      if (closings !== closingsRef.current) return;
      stakeholderId = current.ok
        ? current.share.readers.find((r) => r.email === removingReader.email)
            ?.id
        : undefined;
      loggedOut = current.ok === false && current.status === 401;
    }
    const removal = stakeholderId
      ? await deleteRuleStakeholder(ruleId, stakeholderId)
      : null;
    // 404: an earlier try that lost its answer already removed them.
    const removed = removal?.ok === true || removal?.status === 404;
    if (closings !== closingsRef.current) {
      if (removed) readAgain();
      return;
    }
    if (removal?.ok === false && removal.status === 401) loggedOut = true;
    if (loggedOut && onRequestLogin) {
      setRemoveBusy(false);
      askToLogIn(inviteValue);
      return;
    }
    if (!removed) {
      setRemoveBusy(false);
      setRemoveFailed(true);
      return;
    }
    forgetKeptShare();
    const next = await fetchRuleShare(ruleId);
    if (closings !== closingsRef.current) return;
    setRemoveBusy(false);
    if (next.ok === false) {
      setSettings({
        ...settings,
        readers: settings.readers.filter(
          (r) => r.email !== removingReader.email,
        ),
      });
    } else {
      setSettings(next.share);
    }
    setRemovingReader(null);
    setRemoveFailed(false);
    setPhase("idle");
  }, [
    askToLogIn,
    inviteValue,
    onRequestLogin,
    readAgain,
    removeBusy,
    removingReader,
    ruleId,
    settings,
  ]);

  const handleCopyLink = useCallback(async () => {
    if (!settings) return;
    const text = settings.shareUrl;
    setLinkCopied(false);
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setLinkCopied(true);
      return;
    } catch {
      // Some browsers deny clipboard without a secure context; fall back.
    }
    const pressed = document.activeElement;
    const field = document.createElement("textarea");
    let copied = false;
    try {
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      copied = document.execCommand("copy");
    } catch {
      // Said below the link.
    }
    field.remove();
    if (pressed instanceof HTMLElement) pressed.focus();
    setLinkCopied(copied);
    setCopyFailed(!copied);
  }, [settings]);

  const inviteLabel = isWide ? copy.invite : copy.inviteShort;

  if (!settings) {
    return (
      <ShareView
        isOpen={isOpen}
        onClose={onClose}
        part="share"
        className={className}
        dialogRef={dialogRef}
        overlayRef={overlayRef}
        titleId={titleId}
        copy={copy}
        communityName=""
        inviteFieldRef={inviteFieldRef}
        inviteLabel={inviteLabel}
        inviteValue=""
        onInviteValueChange={setInviteValue}
        onInvitePaste={() => undefined}
        onInvite={() => undefined}
        inviteBusy={false}
        inviteMessage={null}
        justInvited={[]}
        ownerEmail=""
        ownerInitials="?"
        peopleLabelRef={peopleLabelRef}
        shownReaders={[]}
        overflowLabel={null}
        onOpenEveryone={() => undefined}
        whoCanReadRef={whoCanReadRef}
        linkOn={false}
        linkCanChange
        onChangeLink={() => undefined}
        shareUrlDisplay=""
        onKeepLink={() => undefined}
        onConfirmTurnOff={() => undefined}
        turnOffBusy={false}
        showConfirm={false}
        communityAgreed={false}
        onCommunityAgreedChange={setCommunityAgreed}
        onTurnOnLink={() => undefined}
        turnOnBusy={false}
        turnOnError={null}
        showSaveError={false}
        linkCopied={false}
        copyFailed={false}
        onCopyLink={() => undefined}
        controlsDisabled
        isLoading={!loadFailed}
        showLoadError={loadFailed}
        showRetryLoad={loadFailed || loadNonce > 0}
        onRetryLoad={handleRetryLoad}
        onRemoveReader={() => undefined}
        removingReader={null}
        onCancelRemove={() => undefined}
        onConfirmRemove={() => undefined}
        removeBusy={false}
        showRemoveError={false}
      />
    );
  }

  const isJustInvited = (reader: SharePerson) =>
    justInvited.includes(reader.email);
  // Only the first reader has a row until the rest are shown, so the person just invited goes first,
  // then anyone whose invitation still needs the owner.
  const isUnsent = (reader: SharePerson) =>
    !isJustInvited(reader) && reader.invite === "unsent";
  const readers = [
    ...settings.readers.filter(isJustInvited),
    ...settings.readers.filter(isUnsent),
    ...settings.readers.filter(
      (reader) => !isJustInvited(reader) && !isUnsent(reader),
    ),
  ];
  const { shown, overflowCount } = everyoneOpen
    ? { shown: readers, overflowCount: 0 }
    : visibleShareReaders(readers);
  const overflowLabel =
    overflowCount === 1
      ? copy.showOneMorePerson
      : overflowCount > 0
        ? copy.showMorePeople.replace(
            "{count}",
            formatInviteCountWord(overflowCount),
          )
        : null;

  return (
    <ShareView
      isOpen={isOpen}
      onClose={onClose}
      part={part}
      className={className}
      dialogRef={dialogRef}
      overlayRef={overlayRef}
      titleId={titleId}
      copy={copy}
      communityName={settings.title}
      inviteFieldRef={inviteFieldRef}
      inviteLabel={inviteLabel}
      inviteValue={inviteValue}
      onInviteValueChange={(value) => {
        setInviteValue(value);
        setInviteMessage(null);
      }}
      onInvitePaste={handleInvitePaste}
      onInvite={() => void handleInvite()}
      inviteBusy={inviteBusy}
      inviteMessage={inviteMessage}
      justInvited={justInvited}
      ownerEmail={settings.ownerEmail}
      ownerInitials={settings.ownerInitials}
      peopleLabelRef={peopleLabelRef}
      shownReaders={shown}
      overflowLabel={overflowLabel}
      onOpenEveryone={() => setEveryoneOpen(true)}
      whoCanReadRef={whoCanReadRef}
      linkOn={settings.visibility !== RULE_VISIBILITY.private}
      linkCanChange={
        settings.visibility !== RULE_VISIBILITY.public_and_featured
      }
      onChangeLink={handleChangeLink}
      shareUrlDisplay={
        settings.shareUrlDisplay ??
        settings.shareUrl.replace(/^https?:\/\//, "")
      }
      onKeepLink={() => setPhase("idle")}
      onConfirmTurnOff={() => void handleConfirmTurnOff()}
      turnOffBusy={turnOffBusy}
      showConfirm={phase === "confirm"}
      communityAgreed={communityAgreed}
      onCommunityAgreedChange={(checked) => {
        setCommunityAgreed(checked);
        setTurnOnError(null);
      }}
      onTurnOnLink={() => void handleTurnOnLink()}
      turnOnBusy={turnOnBusy}
      turnOnError={turnOnError}
      showSaveError={saveFailed}
      linkCopied={linkCopied}
      copyFailed={copyFailed}
      onCopyLink={() => void handleCopyLink()}
      controlsDisabled={false}
      isLoading={false}
      showLoadError={false}
      showRetryLoad={false}
      onRetryLoad={handleRetryLoad}
      onRemoveReader={handleRemoveReader}
      removingReader={removingReader}
      onCancelRemove={handleCancelRemove}
      onConfirmRemove={() => void handleConfirmRemove()}
      removeBusy={removeBusy}
      showRemoveError={removeFailed}
    />
  );
});

ShareContainer.displayName = "Share";

export default ShareContainer;
