"use client";

/**
 * Figma: Overlay / Modal / Share (24972:2094)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=24972-2094
 */
import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleShare,
  patchRuleShare,
} from "../../../../lib/create/api";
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
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { ShareView } from "./Share.view";
import type { SharePhase, ShareProps } from "./Share.types";

function selectValueFor(
  visibility: RuleShareSettings["visibility"],
  phase: SharePhase,
): "private" | "shared_by_link" {
  if (phase === "confirm" || phase === "error") return "shared_by_link";
  if (visibility === RULE_VISIBILITY.private) return "private";
  return "shared_by_link";
}

function titleCountWord(n: number): string {
  const word = formatInviteCountWord(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const ShareContainer = memo<ShareProps>((props) => {
  const {
    isOpen,
    onClose,
    ruleId = null,
    previewSettings,
    onRequestLogin,
    className = "",
    backdropVariant = "blurredYellow",
  } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const copy = useMessages().modals.share;

  const [settings, setSettings] = useState<RuleShareSettings | null>(
    previewSettings ?? null,
  );
  const [phase, setPhase] = useState<SharePhase>("idle");
  const [communityAgreed, setCommunityAgreed] = useState(false);
  const [inviteValue, setInviteValue] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [turnOnBusy, setTurnOnBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadNonce, setLoadNonce] = useState(0);
  const [removingReader, setRemovingReader] = useState<SharePerson | null>(
    null,
  );
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);

  useCreateModalA11y(isOpen, onClose, dialogRef);

  useEffect(() => {
    if (!isOpen) {
      setPhase("idle");
      setCommunityAgreed(false);
      setInviteValue("");
      setInviteError(null);
      setLinkCopied(false);
      setTurnOnBusy(false);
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
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, loadNonce, onClose, onRequestLogin, previewSettings, ruleId]);

  const applySettings = useCallback((next: RuleShareSettings) => {
    setSettings(next);
    setPhase("idle");
    setCommunityAgreed(false);
    setSaveFailed(false);
  }, []);

  const handleSelectValue = useCallback(
    (value: string) => {
      if (!settings) return;
      if (value === "private") {
        if (
          settings.visibility === RULE_VISIBILITY.private &&
          (phase === "confirm" || phase === "error")
        ) {
          setPhase("idle");
          setCommunityAgreed(false);
          return;
        }
        if (settings.visibility === RULE_VISIBILITY.private) return;
        if (!ruleId) {
          applySettings({
            ...settings,
            visibility: RULE_VISIBILITY.private,
            shareSlug: null,
            shareUrlDisplay: null,
          });
          return;
        }
        void (async () => {
          const res = await patchRuleShare(ruleId, "private");
          if (res.ok) {
            applySettings(res.share);
            return;
          }
          setSaveFailed(true);
        })();
        return;
      }
      if (value === "shared_by_link") {
        if (
          settings.visibility === RULE_VISIBILITY.shared_by_link ||
          settings.visibility === RULE_VISIBILITY.public_and_featured
        ) {
          setPhase("idle");
          return;
        }
        setPhase("confirm");
        setCommunityAgreed(false);
        setSaveFailed(false);
      }
    },
    [applySettings, phase, ruleId, settings],
  );

  const handleTurnOnLink = useCallback(async () => {
    if (!settings || !communityAgreed || turnOnBusy) return;
    if (!ruleId) {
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
    const res = await patchRuleShare(ruleId, "shared_by_link", true);
    setTurnOnBusy(false);
    if (res.ok === false) {
      setPhase("error");
      return;
    }
    applySettings(res.share);
  }, [applySettings, communityAgreed, ruleId, settings, turnOnBusy]);

  const handleTurnOffLink = useCallback(async () => {
    if (!settings) return;
    if (!ruleId) {
      applySettings({
        ...settings,
        visibility: RULE_VISIBILITY.private,
        shareSlug: null,
        shareUrlDisplay: null,
      });
      return;
    }
    const res = await patchRuleShare(ruleId, "private");
    if (res.ok) {
      applySettings(res.share);
      return;
    }
    setSaveFailed(true);
  }, [applySettings, ruleId, settings]);

  const handleInvite = useCallback(async () => {
    if (!settings || inviteBusy) return;
    const existing = [
      settings.ownerEmail,
      ...settings.readers.map((r) => r.email),
    ];
    const parsed = parseInvitePaste(
      inviteValue,
      existing,
      MAX_STAKEHOLDER_EMAILS,
    );
    const email = parsed.added[0];
    if (!email) {
      setInviteError(copy.inviteInvalid);
      return;
    }
    setInviteError(null);
    if (!ruleId) {
      setSettings({
        ...settings,
        readers: [
          ...settings.readers,
          {
            id: `preview:${email}`,
            email,
            initials: emailInitials(email),
            role: "reader",
          },
        ],
      });
      setInviteValue("");
      return;
    }
    setInviteBusy(true);
    const res = await addRuleStakeholder(ruleId, email);
    if (res.ok === false) {
      setInviteBusy(false);
      if (res.retryAfterMs != null && res.retryAfterMs > 0) {
        const seconds = Math.ceil(res.retryAfterMs / 1000);
        setInviteError(
          seconds === 1
            ? copy.inviteRateLimitedOne
            : copy.inviteRateLimited.replace("{seconds}", String(seconds)),
        );
        return;
      }
      setInviteError(res.error);
      return;
    }
    const next = await fetchRuleShare(ruleId);
    setInviteBusy(false);
    if (next.ok) {
      setSettings(next.share);
      setInviteValue("");
    }
  }, [
    copy.inviteInvalid,
    copy.inviteRateLimited,
    copy.inviteRateLimitedOne,
    inviteBusy,
    inviteValue,
    ruleId,
    settings,
  ]);

  const handleRetryLoad = useCallback(() => {
    setLoadFailed(false);
    setSettings(null);
    setLoadNonce((n) => n + 1);
  }, []);

  const handleRemoveReader = useCallback((reader: SharePerson) => {
    setRemovingReader(reader);
    setRemoveFailed(false);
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
          (r) =>
            r.email !== removingReader.email && r.id !== removingReader.id,
        ),
      });
      setRemovingReader(null);
      setPhase("idle");
      return;
    }
    const stakeholderId = removingReader.id;
    if (!stakeholderId) {
      setRemoveFailed(true);
      return;
    }
    setRemoveBusy(true);
    const res = await deleteRuleStakeholder(ruleId, stakeholderId);
    if (res.ok === false) {
      setRemoveBusy(false);
      setRemoveFailed(true);
      return;
    }
    const next = await fetchRuleShare(ruleId);
    setRemoveBusy(false);
    if (next.ok === false) {
      setSettings({
        ...settings,
        readers: settings.readers.filter((r) => r.id !== stakeholderId),
      });
    } else {
      setSettings(next.share);
    }
    setRemovingReader(null);
    setRemoveFailed(false);
    setPhase("idle");
  }, [removeBusy, removingReader, ruleId, settings]);

  const handleCopyLink = useCallback(async () => {
    if (!settings) return;
    const text = settings.shareUrl;
    try {
      await navigator.clipboard.writeText(text);
      setLinkCopied(true);
      return;
    } catch {
      // Some browsers deny clipboard without a secure context; fall back.
    }
    try {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      setLinkCopied(copied);
    } catch {
      setLinkCopied(false);
    }
  }, [settings]);

  if (!settings) {
    return (
      <ShareView
        isOpen={isOpen}
        onClose={onClose}
        className={className}
        backdropVariant={backdropVariant}
        dialogRef={dialogRef}
        overlayRef={overlayRef}
        titleId={titleId}
        copy={copy}
        communityName=""
        inviteValue=""
        onInviteValueChange={setInviteValue}
        onInvite={() => undefined}
        inviteBusy={false}
        inviteError={null}
        ownerEmail=""
        ownerInitials="?"
        shownReaders={[]}
        overflowLabel={null}
        selectValue="private"
        onSelectValue={() => undefined}
        showLinkField={false}
        shareUrlDisplay=""
        onTurnOffLink={() => undefined}
        showConfirm={false}
        communityAgreed={false}
        onCommunityAgreedChange={setCommunityAgreed}
        onTurnOnLink={() => undefined}
        turnOnDisabled
        turnOnBusy={false}
        showError={false}
        showSaveError={false}
        copyEnabled={false}
        showCopyLink={false}
        linkCopied={false}
        onCopyLink={() => undefined}
        controlsDisabled
        isLoading={!loadFailed}
        showLoadError={loadFailed}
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

  const selectValue = selectValueFor(settings.visibility, phase);
  const { shown, overflowCount } = visibleShareReaders(settings.readers);
  const overflowLabel =
    overflowCount === 1
      ? copy.overflowReadersOne
      : overflowCount > 0
        ? copy.overflowReaders.replace(
            "{{count}}",
            titleCountWord(overflowCount),
          )
        : null;
  const showLinkField =
    settings.visibility === RULE_VISIBILITY.shared_by_link && phase === "idle";
  const showConfirm = phase === "confirm" || phase === "error";
  const copyEnabled = phase === "idle";
  const showCopyLink =
    settings.visibility !== RULE_VISIBILITY.private &&
    phase !== "remove" &&
    phase !== "confirm" &&
    phase !== "error";

  return (
    <ShareView
      isOpen={isOpen}
      onClose={onClose}
      className={className}
      backdropVariant={backdropVariant}
      dialogRef={dialogRef}
      overlayRef={overlayRef}
      titleId={titleId}
      copy={copy}
      communityName={settings.title}
      inviteValue={inviteValue}
      onInviteValueChange={(value) => {
        setInviteValue(value);
        if (inviteError) setInviteError(null);
      }}
      onInvite={() => void handleInvite()}
      inviteBusy={inviteBusy}
      inviteError={inviteError}
      ownerEmail={settings.ownerEmail}
      ownerInitials={settings.ownerInitials}
      shownReaders={shown}
      overflowLabel={overflowLabel}
      selectValue={selectValue}
      onSelectValue={handleSelectValue}
      showLinkField={showLinkField}
      shareUrlDisplay={settings.shareUrlDisplay ?? ""}
      onTurnOffLink={() => void handleTurnOffLink()}
      showConfirm={showConfirm}
      communityAgreed={communityAgreed}
      onCommunityAgreedChange={setCommunityAgreed}
      onTurnOnLink={() => void handleTurnOnLink()}
      turnOnDisabled={!communityAgreed}
      turnOnBusy={turnOnBusy}
      showError={phase === "error"}
      showSaveError={saveFailed}
      copyEnabled={copyEnabled}
      showCopyLink={showCopyLink}
      linkCopied={linkCopied}
      onCopyLink={() => void handleCopyLink()}
      controlsDisabled={false}
      isLoading={false}
      showLoadError={false}
      onRetryLoad={handleRetryLoad}
      onRemoveReader={handleRemoveReader}
      removingReader={phase === "remove" ? removingReader : null}
      onCancelRemove={handleCancelRemove}
      onConfirmRemove={() => void handleConfirmRemove()}
      removeBusy={removeBusy}
      showRemoveError={removeFailed}
    />
  );
});

ShareContainer.displayName = "Share";

export default ShareContainer;
