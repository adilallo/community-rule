export type LiveRegionElements = {
  polite: HTMLElement;
  assertive: HTMLElement;
};

/**
 * Lets the screen catch up first, so a result that closes a dialog is not
 * written into the dialog that leaves.
 */
const SPEAK_AFTER_MS = 100;

/** Long enough to be read out, short enough not to be found again later. */
const CLEAR_AFTER_MS = 7000;

const openRegions: LiveRegionElements[] = [];

/** Only for `LiveRegions`. The pair added last speaks. */
export function addLiveRegions(regions: LiveRegionElements): () => void {
  openRegions.push(regions);
  return () => {
    openRegions.splice(openRegions.indexOf(regions), 1);
  };
}

function speak(tone: keyof LiveRegionElements, text: string): void {
  window.setTimeout(() => {
    // A new line each time: the same words twice are then spoken twice.
    const line = document.createElement("p");
    line.textContent = text;
    openRegions.at(-1)?.[tone].append(line);
    window.setTimeout(() => line.remove(), CLEAR_AFTER_MS);
  }, SPEAK_AFTER_MS);
}

/** Tells a screen reader about a result, when it has finished speaking. */
export function announce(text: string): void {
  speak("polite", text);
}

/**
 * Tells a screen reader at once that something failed. Not for `error` on a
 * dialog, which is already spoken.
 */
export function announceFailure(text: string): void {
  speak("assertive", text);
}
