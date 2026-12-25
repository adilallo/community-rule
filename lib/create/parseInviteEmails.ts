import { z } from "zod";

const inviteEmailSchema = z.string().max(320).trim().toLowerCase().email();

/** The server sends to no other address: it saves the Rule and names the rest. */
export function isInviteEmail(value: string): boolean {
  return inviteEmailSchema.safeParse(value).success;
}

/**
 * Who a list invites, each once: refused addresses and the owner's own take
 * none of the places. Every check against the limit counts with this.
 */
export function invitedPeople(
  emails: readonly string[] | undefined,
  ownerEmail?: string | null,
): string[] {
  const owner = ownerEmail?.trim().toLowerCase();
  const people = new Set(
    (emails ?? []).filter(isInviteEmail).map((e) => e.trim().toLowerCase()),
  );
  if (owner) people.delete(owner);
  return [...people];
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

/**
 * Split a typed or pasted list into new addresses and what was left out. The
 * owner's own address counts as a repeat.
 */
export function parseInvitePaste(
  raw: string,
  existing: readonly string[],
  max: number,
  ownerEmail?: string | null,
): ParseInvitePasteResult {
  const added: string[] = [];
  const invalid: string[] = [];
  const overLimit: string[] = [];
  const seen = new Set(
    [...existing, ownerEmail ?? ""]
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0),
  );
  const alreadyInvited = invitedPeople(existing, ownerEmail).length;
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
    if (alreadyInvited + added.length >= max) overLimit.push(email);
    else added.push(email);
  }

  return { added, invalid, overLimit, skippedDuplicate };
}
