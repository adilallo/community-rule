"use client";

/**
 * Figma: "Overlay / Modal / Share", View=Logged Out (27162:504477)
 *
 * Mounted only while open, so every opening starts clean.
 */
import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import {
  fetchGuestRuleShare,
  patchGuestRuleShare,
} from "../../../../lib/create/api";
import type { GuestRuleShareSettings } from "../../../../lib/ruleShareTypes";
import { RULE_VISIBILITY } from "../../../../lib/ruleVisibility";
import { COPIED_MS } from "../../../../lib/motion";
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { ShareGuestView } from "./ShareGuest.view";
import type { ShareGuestProps } from "./ShareGuest.types";

function formatStopDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Some browsers deny clipboard without a secure context; fall back.
  }
  const pressed = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    // The caller says it did not copy.
  }
  field.remove();
  if (pressed instanceof HTMLElement) pressed.focus();
  return copied;
}

const ShareGuestContainer = memo<ShareGuestProps>((props) => {
  const { onClose, ruleId, onRequestLogin, onLogInToInvite, onLogInToKeep } =
    props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const whoCanReadRef = useRef<HTMLParagraphElement>(null);
  /** The button just pressed is about to leave the page and take focus along. */
  const moveFocusRef = useRef(false);
  const titleId = useId();
  const { share: shareCopy, shareGuest } = useMessages().modals;

  const [share, setShare] = useState<GuestRuleShareSettings | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadNonce, setLoadNonce] = useState(0);
  const [communityAgreed, setCommunityAgreed] = useState(false);
  const [turnOnBusy, setTurnOnBusy] = useState(false);
  const [turnOnError, setTurnOnError] = useState<string | null>(null);
  const [turnOffBusy, setTurnOffBusy] = useState(false);
  const [turnOffFailed, setTurnOffFailed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  useCreateModalA11y(true, onClose, dialogRef);

  const askToLogIn = useCallback(() => {
    onClose();
    onRequestLogin();
  }, [onClose, onRequestLogin]);

  const askToLogInRef = useRef(askToLogIn);
  useEffect(() => {
    askToLogInRef.current = askToLogIn;
  }, [askToLogIn]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetchGuestRuleShare(ruleId);
      if (cancelled) return;
      if (res.ok === false) {
        if (res.status === 401) askToLogInRef.current();
        else setLoadFailed(true);
        return;
      }
      setShare(res.share);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadNonce, ruleId]);

  useEffect(() => {
    if (!share || !moveFocusRef.current) return;
    moveFocusRef.current = false;
    whoCanReadRef.current?.focus();
  }, [share]);

  useEffect(() => {
    if (!linkCopied) return;
    const timer = setTimeout(() => setLinkCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [linkCopied]);

  const handleRetryLoad = () => {
    moveFocusRef.current = true;
    setLoadFailed(false);
    setLoadNonce((n) => n + 1);
  };

  const handleTurnOnLink = async () => {
    if (turnOnBusy) return;
    if (!communityAgreed) {
      setTurnOnError(shareGuest.checkBoxFirst);
      return;
    }
    setTurnOnError(null);
    setTurnOnBusy(true);
    const res = await patchGuestRuleShare(ruleId, "shared_by_link", true);
    setTurnOnBusy(false);
    if (res.ok === false) {
      if (res.status === 401) askToLogIn();
      else {
        setTurnOnError(
          res.status === 429
            ? shareGuest.tooManyLinks
            : shareGuest.turnOnFailed,
        );
      }
      return;
    }
    moveFocusRef.current = true;
    setCommunityAgreed(false);
    setShare(res.share);
  };

  const handleTurnOffLink = async () => {
    if (turnOffBusy) return;
    setTurnOffFailed(false);
    setCopyFailed(false);
    setTurnOffBusy(true);
    const res = await patchGuestRuleShare(ruleId, "private");
    setTurnOffBusy(false);
    if (res.ok === false) {
      if (res.status === 401) askToLogIn();
      else setTurnOffFailed(true);
      return;
    }
    moveFocusRef.current = true;
    setLinkCopied(false);
    setShare(res.share);
  };

  const handleCopyLink = async () => {
    if (!share) return;
    const copied = await copyText(share.shareUrl);
    setLinkCopied(copied);
    setCopyFailed(!copied);
    setTurnOffFailed(false);
  };

  const stopDate = share?.stopsAt ? formatStopDate(share.stopsAt) : null;

  return (
    <ShareGuestView
      onClose={onClose}
      dialogRef={dialogRef}
      overlayRef={overlayRef}
      whoCanReadRef={whoCanReadRef}
      titleId={titleId}
      copy={{ ...shareCopy, ...shareGuest }}
      communityName={share?.title ?? null}
      loadFailed={loadFailed}
      onRetryLoad={handleRetryLoad}
      linkOn={share != null && share.visibility !== RULE_VISIBILITY.private}
      stopsOnSentence={
        stopDate ? shareGuest.stopsOn.replace("{date}", stopDate) : null
      }
      worksUntil={
        stopDate ? shareGuest.worksUntil.replace("{date}", stopDate) : null
      }
      communityAgreed={communityAgreed}
      onCommunityAgreedChange={(checked) => {
        setCommunityAgreed(checked);
        setTurnOnError(null);
      }}
      turnOnBusy={turnOnBusy}
      turnOnError={turnOnError}
      onTurnOnLink={() => void handleTurnOnLink()}
      linkAddress={
        share
          ? (share.shareUrlDisplay ??
            share.shareUrl.replace(/^https?:\/\//, ""))
          : ""
      }
      linkCopied={linkCopied}
      copyFailed={copyFailed}
      onCopyLink={() => void handleCopyLink()}
      turnOffBusy={turnOffBusy}
      turnOffFailed={turnOffFailed}
      onTurnOffLink={() => void handleTurnOffLink()}
      onLogInToInvite={() => {
        onClose();
        onLogInToInvite();
      }}
      onLogInToKeep={() => {
        onClose();
        onLogInToKeep();
      }}
    />
  );
});

ShareGuestContainer.displayName = "ShareGuest";

export default ShareGuestContainer;
