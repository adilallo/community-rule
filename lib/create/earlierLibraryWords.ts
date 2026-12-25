const EARLIER_LAST_SENTENCE =
  / We acknowledge a tension with [^()]+ \([^()]*\)\.$/;
const EARLIER_SHARE_REASON =
  ", so every high bar in this Rule uses the same number.";
const SHARE_REASON = ", unless another agreement sets its own share.";

/**
 * Words saved from the library before 25 December 2026, as the library has
 * them now. Only for comparing: without it a first draft nobody touched reads
 * as the community's own words. Never save or show the result.
 */
export function asTodaysLibraryWords(saved: string): string {
  return saved
    .replace(EARLIER_LAST_SENTENCE, "")
    .replace(EARLIER_SHARE_REASON, SHARE_REASON);
}
