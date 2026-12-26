import { MAIN_CONTENT_ID } from "./mainContent";

/**
 * Puts focus on the page's `h1` without scrolling, for a new page or step.
 *
 * @param root Where to look. The page's main part when left out.
 * @returns false when there is no `h1` to focus yet.
 */
export function focusHeading(
  root: ParentNode | null = document.getElementById(MAIN_CONTENT_ID),
): boolean {
  // Some pages hold a second `h1`, hidden at this width.
  const heading = Array.from(root?.querySelectorAll("h1") ?? []).find(
    (el) => el.checkVisibility?.() ?? true,
  );
  if (!heading) return false;
  heading.tabIndex = -1;
  // Not a control: a focus ring would say it can be pressed.
  heading.style.outline = "none";
  heading.focus({ preventScroll: true });
  return true;
}
