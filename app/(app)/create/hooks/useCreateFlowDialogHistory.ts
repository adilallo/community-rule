"use client";

import { useEffect, useRef } from "react";

const DIALOG_HISTORY_STATE = { createFlowDialog: true } as const;

/** A step back the browser never answers must not cost the person their Back. */
const ANSWER_LIMIT_MS = 1000;

type DialogLayer = { onBack: () => void };

/** Open dialogs, the last one on top. */
const openLayers: DialogLayer[] = [];
/** History entries that belong to dialogs. */
let dialogEntries = 0;
/** Set from our own `history.go()` until its `popstate` arrives. */
let answerLimit: ReturnType<typeof setTimeout> | null = null;

function onPopState() {
  if (answerLimit !== null) {
    stopWaiting();
    return;
  }
  const top = openLayers.pop();
  if (!top) return;
  dialogEntries -= 1;
  top.onBack();
}

function stopWaiting() {
  if (answerLimit !== null) clearTimeout(answerLimit);
  answerLimit = null;
  matchHistoryToDialogs();
}

/**
 * Keeps one history entry for each open dialog.
 *
 * The browser goes back at a time of its own. A `pushState` before that leaves
 * a dialog without an entry in Chromium and WebKit, and in Firefox it cancels
 * the step and its `popstate`. So nothing is pushed until the answer is here.
 */
function matchHistoryToDialogs() {
  if (answerLimit !== null) return;
  while (dialogEntries < openLayers.length) {
    window.history.pushState(DIALOG_HISTORY_STATE, "");
    dialogEntries += 1;
  }
  const spare = dialogEntries - openLayers.length;
  if (spare === 0) return;
  dialogEntries = openLayers.length;
  // Another step has opened on top; its entry is not ours to drop.
  if (!window.history.state?.createFlowDialog) return;
  answerLimit = setTimeout(stopWaiting, ANSWER_LIMIT_MS);
  window.history.go(-spare);
}

function openLayer(layer: DialogLayer) {
  window.addEventListener("popstate", onPopState);
  openLayers.push(layer);
  matchHistoryToDialogs();
}

function closeLayer(layer: DialogLayer) {
  const index = openLayers.lastIndexOf(layer);
  if (index < 0) return;
  openLayers.splice(index, 1);
  // A dialog that takes this one's place opens right after, and keeps the entry.
  queueMicrotask(matchHistoryToDialogs);
}

/**
 * Browser Back with a create-flow dialog open closes the dialog and stays
 * on the step. Nested wizards close first. Close / Escape still ask to
 * discard unsaved work; Back uses the same `onClose` so a declined discard
 * re-pushes history.
 *
 * `onClose` is read from a ref so typing (a new callback each render) does
 * not re-run this effect. Cleanup only drops the history entry when the
 * dialog actually closes, not when the callback identity changes.
 */
export function useCreateFlowDialogHistory(
  isOpen: boolean,
  onClose: () => void | Promise<void>,
): void {
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const layer: DialogLayer = {
      onBack: () => {
        void Promise.resolve(onCloseRef.current()).then(() => {
          requestAnimationFrame(() => {
            if (isMounted && isOpenRef.current) openLayer(layer);
          });
        });
      },
    };

    openLayer(layer);
    return () => {
      isMounted = false;
      closeLayer(layer);
    };
  }, [isOpen]);
}
