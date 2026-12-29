"use client";

import { useRef, useState, type ReactNode } from "react";
import Create from "../../../components/modals/Create";
import { useMessages } from "../../../contexts/MessagesContext";

/**
 * Asks whether to keep typed words before a dialog closes on them, and closes
 * at once when nothing changed.
 *
 * @param question - What the words belong to.
 * @param onKeep - Keeps the words and closes the dialog.
 * @param onLeave - Drops the words and closes the dialog.
 */
export function useAskToKeep({
  changed,
  question,
  onKeep,
  onLeave,
}: {
  changed: boolean;
  question: { title: string; description: string };
  onKeep: () => void;
  onLeave: () => void;
}): {
  /** Resolves once the dialog is closed or the person is back in it. */
  requestClose: () => Promise<void>;
  /** Render once, after the dialog. */
  keepDialog: ReactNode;
} {
  const words = useMessages().create.customRule.cardDialog.leave;
  const [isAsking, setIsAsking] = useState(false);
  const answeredRef = useRef<(() => void) | null>(null);

  const requestClose = (): Promise<void> => {
    if (!changed) {
      onLeave();
      return Promise.resolve();
    }
    if (answeredRef.current) return Promise.resolve();
    return new Promise((resolve) => {
      answeredRef.current = resolve;
      setIsAsking(true);
    });
  };

  // Called from the question's own buttons and not after a wait, so it opens
  // the next card from the answers of now and not from those before it asked.
  const answer = (choose?: () => void) => {
    setIsAsking(false);
    choose?.();
    answeredRef.current?.();
    answeredRef.current = null;
  };

  return {
    requestClose,
    keepDialog: (
      <Create
        isOpen={isAsking}
        onClose={() => answer()}
        title={question.title}
        description={question.description}
        presentation="bottomSheet"
        showBackButton={false}
        showCancelButton
        cancelButtonText={words.discard}
        onCancel={() => answer(onLeave)}
        nextButtonText={words.keep}
        onNext={() => answer(onKeep)}
        ariaLabel={question.title}
      />
    ),
  };
}
