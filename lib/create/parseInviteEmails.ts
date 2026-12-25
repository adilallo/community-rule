import { z } from "zod";

const inviteEmailSchema = z.string().max(320).trim().toLowerCase().email();

/** Same rule as the server, which refuses the whole send over one bad address. */
export function isInviteEmail(value: string): boolean {
  return inviteEmailSchema.safeParse(value).success;
}

/** Looser than {@link isInviteEmail}: catches typing slips only. */
export const INVITE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COUNT_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
] as const;

/** Lowercase count for paste-result copy (`five`, or digits past ten). */
export function formatInviteCountWord(n: number): string {
  if (Number.isInteger(n) && n >= 0 && n <= 10) {
    return COUNT_WORDS[n] ?? String(n);
  }
  return String(n);
}

/** `Ana Test <ana@example.org>`, once or several times in a row. */
const NAMED_ADDRESSES = /^(?:[^<>]*<[^<>\s]+>)+\s*$/;

/**
 * An entry with a space in it stays whole unless every part looks like an
 * address: `jo smith@example.org` must not invite `smith@example.org`.
 */
function splitInviteEntries(raw: string): string[] {
  const pieces = raw.match(/(?:"[^"\n]*"|[^,;\r\n\t])+/g) ?? [];
  return pieces.flatMap((piece) => {
    const entry = piece.trim();
    if (!entry) return [];
    if (NAMED_ADDRESSES.test(entry)) {
      const addresses = [...entry.matchAll(/<([^<>]+)>/g)].map(
        ([, address]) => address,
      );
      return addresses.every(isInviteEmail) ? addresses : [entry];
    }
    const parts = entry.split(/\s+/);
    return parts.every((part) => part.includes("@")) ? parts : [entry];
  });
}

export type ParseInvitePasteResult = {
  added: string[];
  /** Not email addresses, as typed. */
  invalid: string[];
  /** Good addresses that did not fit under `max`. */
  overLimit: string[];
  skippedDuplicate: number;
};

/** Split a typed or pasted list into new addresses and what was left out. */
export function parseInvitePaste(
  raw: string,
  existing: readonly string[],
  max: number,
): ParseInvitePasteResult {
  const added: string[] = [];
  const invalid: string[] = [];
  const overLimit: string[] = [];
  const seen = new Set(
    existing
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0),
  );
  let skippedDuplicate = 0;

  for (const entry of splitInviteEntries(raw)) {
    if (!isInviteEmail(entry)) {
      invalid.push(entry);
      continue;
    }
    const email = entry.toLowerCase();
    if (seen.has(email)) {
      skippedDuplicate += 1;
      continue;
    }
    seen.add(email);
    if (existing.length + added.length >= max) overLimit.push(email);
    else added.push(email);
  }

  return { added, invalid, overLimit, skippedDuplicate };
}
