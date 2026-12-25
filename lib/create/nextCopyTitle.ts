/** The longest title `publishRuleBodySchema` accepts. */
const COMMUNITY_NAME_MAX_CHARS = 48;

/** Up to 99, so a year or a street number stays part of the name. */
const NUMBERED_NAME = /^(.*\S) ([2-9]|[1-9]\d)$/;

function withNumber(name: string, number: number): string {
  const ending = ` ${number}`;
  const start = name
    .slice(0, COMMUNITY_NAME_MAX_CHARS - ending.length)
    // A cut through an emoji leaves half of it, which cannot be stored.
    .replace(/[\uD800-\uDBFF]$/, "")
    .trimEnd();
  return `${start}${ending}`;
}

/**
 * The first free number after the source's own. A name that ends in a number
 * counts on from it only when that number came from a copy: a copy of
 * "Unit 12" is "Unit 12 2", and a copy of "Oak Street 2" is "Oak Street 3".
 */
export function nextCopyTitle(
  source: { title: string; isCopy: boolean },
  ownedTitles: string[],
): string {
  const taken = new Set(ownedTitles.map((title) => title.trim()));
  let name = source.title.trim();
  let number = 2;

  const [, numbered, digits] = NUMBERED_NAME.exec(name) ?? [];
  if (numbered) {
    const own = Number(digits);
    const original =
      [...taken].find((title) => withNumber(title, own) === name) ??
      (source.isCopy ? numbered : undefined);
    if (original !== undefined) {
      name = original;
      number = own + 1;
    }
  }

  while (taken.has(withNumber(name, number))) number += 1;
  return withNumber(name, number);
}
