/**
 * The CommunityRule Anthology: each zine's address, its PDF to print and the
 * number of pages in the folded zine. `docs/guides/content-creation.md` says
 * how to add one.
 */
const ANTHOLOGY = {
  "001": {
    slug: "making-decisions-without-hierarchy",
    pdf: "001-roles-yes-bosses-no-to-print.pdf",
    pages: 20,
  },
  "002": {
    slug: "operational-security-mutual-aid",
    pdf: "002-who-holds-the-keys-to-print.pdf",
    pages: 20,
  },
  "003": {
    slug: "integrating-new-members-without-dilution",
    pdf: "003-integrating-new-members-to-print.pdf",
    pages: 16,
  },
  "004": {
    slug: "knowledge-management-and-institutional-amnesia",
    pdf: "004-the-person-who-knew-to-print.pdf",
    pages: 20,
  },
  "005": {
    slug: "resolving-active-conflicts",
    pdf: "005-the-smallest-room-to-print.pdf",
    pages: 20,
  },
  "006": {
    slug: "avoiding-burnout-sustainability-in-the-ruins",
    pdf: "006-nobody-is-the-group-to-print.pdf",
    pages: 20,
  },
  "007": {
    slug: "how-chaos-concentrates-control",
    pdf: "007-how-chaos-concentrates-control-to-print.pdf",
    pages: 24,
  },
  "008": {
    slug: "digital-mediation-and-the-death-of-nuance",
    pdf: "008-could-we-leave-tomorrow-to-print.pdf",
    pages: 28,
  },
  "009": {
    slug: "the-price-of-leaving",
    pdf: "009-the-price-of-leaving-to-print.pdf",
    pages: 28,
  },
  "010": {
    slug: "not-all-at-once",
    pdf: "010-not-all-at-once-to-print.pdf",
    pages: 16,
  },
} as const satisfies Record<
  string,
  { slug: string; pdf: string; pages: number }
>;

const ZINES = {
  ...ANTHOLOGY,
  "structure-before-crisis": {
    slug: "structure-before-crisis",
    pdf: "structure-before-crisis-to-print.pdf",
    pages: 36,
  },
} as const;

export type ZineNumber = keyof typeof ANTHOLOGY;

/** A zine's number, or the name of one that is not in the Anthology. */
export type ZineId = keyof typeof ZINES;

/** The ten of the Anthology, which name each other at their end. */
export const ZINE_NUMBERS = Object.keys(ANTHOLOGY).sort() as ZineNumber[];

export const ZINE_IDS: ZineId[] = [...ZINE_NUMBERS, "structure-before-crisis"];

/**
 * The zines with a print link. A zine is on this list only while its PDF is in
 * `public/zines/` and has the same words as its page.
 */
export const ZINES_TO_PRINT: ZineId[] = ["structure-before-crisis"];

export function zineSlug(number: ZineId): string {
  return ZINES[number].slug;
}

export function zineHref(number: ZineId): string {
  return `/blog/${ZINES[number].slug}`;
}

export function zinePdfHref(number: ZineId): string {
  return `/zines/${ZINES[number].pdf}`;
}

/** Pages of the folded zine, four to a sheet of paper. */
export function zinePages(number: ZineId): number {
  return ZINES[number].pages;
}

/** Articles with a page of their own, which `/blog/[slug]` leaves alone. */
export function isZineSlug(slug: string): boolean {
  return Object.values(ZINES).some((zine) => zine.slug === slug);
}
