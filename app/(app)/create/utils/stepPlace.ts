import { playMotion } from "../../../../lib/motion";

/** The step itself and, on wide screens, the column that scrolls inside it. */
const SCROLLERS = [
  "[data-create-flow-main]",
  "[data-create-flow-keep-place-scroll]",
  "[data-create-flow-rule-column]",
] as const;

const CONTROLS = "a[href], button, input, select, textarea, [tabindex]";
const HEADINGS = "h1, h2, h3, h4, h5, h6";
/** React makes these up again each time a step opens. */
const GENERATED_ID = /^[_:«]r/i;

/** How long a step that was opened again may take to be as tall as before. */
const GROW_WAIT_MS = 1000;
const READER_ACTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

type ControlName = { id: string } | { tag: string; name: string; nth: number };

/** Where someone was on a step, for when they come back to it. */
export interface StepPlace {
  scrolled: Array<{ selector: string; top: number }>;
  windowTop: number;
  pressed: ControlName | null;
  words: ReadonlySet<string>;
}

/** The control that was pressed or took focus. A heading only has it to be read. */
export function controlOf(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const control = target.closest<HTMLElement>(CONTROLS);
  return control?.matches(`main, ${HEADINGS}`) ? null : control;
}

const nameOf = (control: HTMLElement) =>
  control.getAttribute("aria-label") ?? control.textContent?.trim() ?? "";

function sameControls(main: HTMLElement, tag: string, name: string) {
  return [...main.querySelectorAll<HTMLElement>(tag)].filter(
    (control) => nameOf(control) === name,
  );
}

function controlName(
  main: HTMLElement,
  control: HTMLElement | null,
): ControlName | null {
  if (!control || !main.contains(control)) return null;
  if (control.id && !GENERATED_ID.test(control.id)) return { id: control.id };
  const tag = control.localName;
  const name = nameOf(control);
  return { tag, name, nth: sameControls(main, tag, name).indexOf(control) };
}

function findControl(main: HTMLElement, control: ControlName) {
  return "id" in control
    ? document.getElementById(control.id)
    : sameControls(main, control.tag, control.name)[control.nth];
}

/** Each element with words of its own. */
function wordsIn(main: HTMLElement): Map<Element, string> {
  const words = new Map<Element, string>();
  const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const { parentElement, textContent } = texts.currentNode;
    const text = textContent?.trim();
    if (!parentElement || !text) continue;
    words.set(parentElement, `${words.get(parentElement) ?? ""}${text}`);
  }
  return words;
}

export function readStepPlace(
  main: HTMLElement,
  pressed: HTMLElement | null,
): StepPlace {
  return {
    scrolled: SCROLLERS.flatMap((selector) => {
      const top = document.querySelector(selector)?.scrollTop;
      return top ? [{ selector, top }] : [];
    }),
    windowTop: window.scrollY,
    pressed: controlName(main, pressed),
    words: new Set(wordsIn(main).values()),
  };
}

/** @returns Whether the step is tall enough to be where it was. */
function scrollToStepPlace({ scrolled, windowTop }: StepPlace): boolean {
  if (windowTop) window.scrollTo({ top: windowTop, behavior: "instant" });
  let isThere = Math.abs(window.scrollY - windowTop) < 1;
  for (const { selector, top } of scrolled) {
    const box = document.querySelector(selector);
    if (box) box.scrollTop = top;
    if (!box || Math.abs(box.scrollTop - top) >= 1) isThere = false;
  }
  return isThere;
}

/**
 * Puts a step back where it was, before it is drawn, with focus on what was
 * pressed. A step that is still filling itself is held there until it is as
 * tall as before or someone scrolls.
 *
 * @returns Stops the holding.
 */
export function showStepPlace(main: HTMLElement, place: StepPlace): () => void {
  if (place.pressed) {
    findControl(main, place.pressed)?.focus({ preventScroll: true });
  }
  if (scrollToStepPlace(place)) return () => {};

  const giveUpAt = performance.now() + GROW_WAIT_MS;
  let frame = 0;
  const stop = () => {
    window.cancelAnimationFrame(frame);
    READER_ACTS.forEach((act) => window.removeEventListener(act, stop, true));
  };
  const hold = () => {
    if (scrollToStepPlace(place) || performance.now() > giveUpAt) stop();
    else frame = window.requestAnimationFrame(hold);
  };
  frame = window.requestAnimationFrame(hold);
  READER_ACTS.forEach((act) => window.addEventListener(act, stop, true));
  return stop;
}

/** Fades in the words that were not there before. The rest is there at once. */
export function fadeInNewWords(main: HTMLElement, { words }: StepPlace): void {
  for (const [element, text] of wordsIn(main)) {
    if (!words.has(text)) playMotion(element, "motion-new-words");
  }
}

let isComingBack = false;
const leftOpen = new Set<string>();

/** Call before Back opens a step, and with `false` before another button does. */
export function setComingBack(comingBack: boolean): void {
  isComingBack = comingBack;
}

export const isStepComingBack = () => isComingBack;

/** Whether Back is opening a list that was left open. */
export const wasLeftOpen = (list: string) =>
  isComingBack && leftOpen.has(list);

export function rememberOpen(list: string, isOpen: boolean): void {
  if (isOpen) leftOpen.add(list);
  else leftOpen.delete(list);
}
