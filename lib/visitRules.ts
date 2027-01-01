const RULE_PAGES: ReadonlySet<string> = new Set([
  "archive",
  "invite",
  "r",
  "rules",
]);

/** Pages that show someone's Rule. A visit to one is not counted at all. */
export function showsARule(pathname: string): boolean {
  return RULE_PAGES.has(pathname.split("/")[1]);
}
