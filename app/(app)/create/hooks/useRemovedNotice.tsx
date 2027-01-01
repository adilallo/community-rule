"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { useMessages } from "../../../contexts/MessagesContext";
import { announce } from "../../../../lib/announce";
import { MAIN_CONTENT_ID } from "../../../../lib/mainContent";
import { CREATE_FLOW_NOTICES_ID } from "../components/createFlowLayoutTokens";
import { useCreateFlow } from "../context/CreateFlowContext";
import { CreateFlowToast } from "../context/CreateFlowToastContext";
import type { CreateFlowState } from "../types";

/** An agreement or a value that was just taken out of the Rule. */
export type RemovedPick = {
  name: string;
  /** Null once it can't go back. The message goes away then. */
  putBack: (_state: CreateFlowState) => Partial<CreateFlowState> | null;
  /** Its card or chip, when that is on the page. */
  find: () => HTMLElement | null | undefined;
  /** Runs just before it goes back. */
  onUndo?: () => void;
};

/**
 * Says what was taken out of the Rule, with Undo. It stays until Undo or until
 * the screen goes away, and a second one takes the place of the first.
 */
export function useRemovedNotice(): {
  showRemoved: (_pick: RemovedPick) => void;
  /** Render once, at the end of the screen. */
  notice: ReactNode;
} {
  const words = useMessages().create.customRule.cardDialog.removed;
  const { state, replaceState, markCreateFlowInteraction } = useCreateFlow();
  const [removed, setRemoved] = useState<
    (RemovedPick & { key: number }) | null
  >(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const showRemoved = useCallback(
    (pick: RemovedPick) =>
      setRemoved((last) => ({ ...pick, key: (last?.key ?? 0) + 1 })),
    [],
  );

  // While an error is in front, the notice is not drawn: it has no button, and
  // no screen reader speaks it as the alert it is.
  useEffect(() => {
    if (!removed) return;
    const undo = noticeRef.current?.querySelector("button");
    if (!undo) announce(words.spoken);
    // Final review no longer shows the button that opened the dialog, so
    // nothing would hold the focus.
    if (document.activeElement !== document.body) return;
    if (undo) undo.focus();
    else {
      document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true });
    }
  }, [removed, words.spoken]);

  const undo = () => {
    if (!removed) return;
    const before = removed.find();
    // The card or chip may only be on the page again after this update.
    flushSync(() => {
      markCreateFlowInteraction();
      removed.onUndo?.();
      replaceState((prev) => ({ ...prev, ...removed.putBack(prev) }));
      setRemoved(null);
    });
    // The notice goes away with its button, so the focus needs a new place.
    // The browser's own scroll on focus would also move one already in view.
    const found = removed.find();
    if (found && !before) found.classList.add("motion-fade");
    (found ?? document.getElementById(MAIN_CONTENT_ID))?.focus({
      preventScroll: true,
    });
    found?.scrollIntoView?.({ block: "nearest" });
  };

  if (!removed?.putBack(state)) return { showRemoved, notice: null };

  // A toast that another one replaced stays away, so each pick gets its own.
  const toast = (
    <div ref={noticeRef} className="contents">
      <CreateFlowToast
        key={removed.key}
        title={words.title.replace("{card}", () => removed.name)}
        hasBodyText={false}
        actionLabel={words.undo}
        onAction={undo}
        className="w-full"
      />
    </div>
  );
  const row = document.getElementById(CREATE_FLOW_NOTICES_ID);
  return { showRemoved, notice: row ? createPortal(toast, row) : toast };
}
