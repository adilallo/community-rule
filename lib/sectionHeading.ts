/** The section bar is 48 tall. A heading lands 16 under it. */
export const SECTION_LANDING_OFFSET = 64;

/** `id` may sit on the heading or on the section around it. */
export function findSectionHeading(id: string): HTMLElement | null {
  const element = document.getElementById(id);
  if (!element || element.matches("h1, h2, h3")) return element;
  return element.querySelector<HTMLElement>("h2");
}

export function goToSection(id: string): void {
  const heading = findSectionHeading(id);
  if (!heading) return;
  if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  const ownMargin = heading.style.scrollMarginTop;
  heading.style.scrollMarginTop = `${SECTION_LANDING_OFFSET}px`;
  heading.scrollIntoView({ block: "start", behavior: "instant" });
  heading.style.scrollMarginTop = ownMargin;
  heading.focus({ preventScroll: true });
}
