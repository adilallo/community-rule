const RULE_PAGES: ReadonlySet<string> = new Set([
  "archive",
  "invite",
  "r",
  "rules",
]);

/** "Read the whole Rule", opened from Review and closed back to it. */
export function readsADraft(pathname: string): boolean {
  return /^\/create\/read\/*$/.test(pathname);
}

/** Pages that show someone's Rule. A visit to one is not counted at all. */
export function showsARule(pathname: string): boolean {
  return RULE_PAGES.has(pathname.split("/")[1]) || readsADraft(pathname);
}
