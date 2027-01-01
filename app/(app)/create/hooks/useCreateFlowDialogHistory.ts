"use client";

import { useEffect, useRef } from "react";

/** How long a dialog waits for its entry while the browser owes us a step back. */
const ANSWER_LIMIT_MS = 1000;

type DialogLayer = { onBack: () => void };

/** Open dialogs, the last one on top. */
const openLayers: DialogLayer[] = [];
/** Marks of the history entries that belong to dialogs, the last one on top. */
const entryMarks: number[] = [];
let lastMark = 0;
/** Our own `history.go()` has had no `popstate` yet. */
let isStepBackOwed = false;
/** Set while dialogs wait for that `popstate`. */
let answerLimit: ReturnType<typeof setTimeout> | null = null;

function currentMark(): unknown {
  return window.history.state?.createFlowDialog;
}

/**
 * Opens a page from a page whose entry for Back is still there. The page takes
 * that entry's place, or Back would stop at it on the way out.
 */
export function openInPlaceOfDialog(
  router: {
    push: (_href: string) => void;
    replace: (_href: string) => void;
  },
  href: string,
): void {
  if (currentMark() === undefined) router.push(href);
  else router.replace(href);
}

function onPopState() {
  const wasWaiting = answerLimit !== null;
  if (answerLimit !== null) clearTimeout(answerLimit);
  answerLimit = null;
  isStepBackOwed = false;
  const entriesBefore = entryMarks.length;
  forgetPassedEntries();
  if (wasWaiting) {
    addMissingEntries();
    dropSpareEntries();
    return;
  }
  // The router can show the page gone back to before this runs. What opened
  // there has its entry already, and would close on the Back that opened it.
  if (entryMarks.length < entriesBefore) openLayers.pop()?.onBack();
  queueMicrotask(dropSpareEntries);
}

/**
 * The browser may have moved without a `popstate`, or not at all. If it has not
 * moved, its entry still counts and serves the next dialog. No second request:
 * a slow browser would then take both steps and leave the page. For the same
 * reason an answer after the limit counts as a press on Back.
 */
function onAnswerLimit() {
  answerLimit = null;
  forgetPassedEntries();
  addMissingEntries();
}

/** Where the browser stands says which entries are left. */
function forgetPassedEntries() {
  const left = entryMarks.findIndex((mark) => mark === currentMark()) + 1;
  if (left < entryMarks.length && answerLimit === null) isStepBackOwed = false;
  entryMarks.length = left;
}

/**
 * The browser goes back at a time of its own. A `pushState` before that leaves
 * a dialog without an entry in Chromium and WebKit, and in Firefox it cancels
 * the step and its `popstate`. So nothing is pushed while dialogs wait.
 */
function addMissingEntries() {
  if (answerLimit !== null) return;
  while (entryMarks.length < openLayers.length) {
    // The time keeps marks apart from those of before a reload.
    lastMark = Math.max(lastMark + 1, Date.now());
    window.history.pushState({ createFlowDialog: lastMark }, "");
    entryMarks.push(lastMark);
  }
}

function dropSpareEntries() {
  if (isStepBackOwed) return;
  const spare = entryMarks.length - openLayers.length;
  if (spare <= 0) return;
  if (currentMark() !== entryMarks.at(-1)) {
    // Another step has opened on top; its entry is not ours to drop.
    entryMarks.length = openLayers.length;
    return;
  }
  isStepBackOwed = true;
  answerLimit = setTimeout(onAnswerLimit, ANSWER_LIMIT_MS);
  window.history.go(-spare);
}

function openLayer(layer: DialogLayer) {
  window.addEventListener("popstate", onPopState);
  openLayers.push(layer);
  // An entry nobody took back may belong to a step the person has left.
  forgetPassedEntries();
  addMissingEntries();
}

function closeLayer(layer: DialogLayer) {
  const index = openLayers.lastIndexOf(layer);
  if (index < 0) return;
  openLayers.splice(index, 1);
  // A dialog that takes this one's place opens right after, and keeps the entry.
  queueMicrotask(dropSpareEntries);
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
