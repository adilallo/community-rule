/**
 * The CommunityRule Anthology. A zine is on when it names its PDF. Without one
 * its address keeps opening the older article, and its pages, pictures and PDF
 * must stay out of this repository, which anyone can read.
 *
 * To turn one on, add its files (`docs/guides/content-creation.md`) and its PDF
 * name here.
 */
const ZINES = {
  "001": {
    slug: "making-decisions-without-hierarchy",
    pdf: "001-roles-yes-bosses-no-to-print.pdf",
  },
  "002": {
    slug: "operational-security-mutual-aid",
    pdf: "002-who-holds-the-keys-to-print.pdf",
  },
  "003": {
    slug: "integrating-new-members-without-dilution",
    pdf: "003-integrating-new-members-to-print.pdf",
  },
  "004": { slug: "knowledge-management-and-institutional-amnesia", pdf: null },
  "005": {
    slug: "resolving-active-conflicts",
    pdf: "005-the-smallest-room-to-print.pdf",
  },
  "006": { slug: "avoiding-burnout-sustainability-in-the-ruins", pdf: null },
  "007": {
    slug: "how-chaos-concentrates-control",
    pdf: "007-how-chaos-concentrates-control-to-print.pdf",
  },
  "008": { slug: "digital-mediation-and-the-death-of-nuance", pdf: null },
  "009": {
    slug: "the-price-of-leaving",
    pdf: "009-the-price-of-leaving-to-print.pdf",
  },
  "010": {
    slug: "not-all-at-once",
    pdf: "010-not-all-at-once-to-print.pdf",
  },
} as const satisfies Record<string, { slug: string; pdf: string | null }>;

export type ZineNumber = keyof typeof ZINES;

export const ZINE_NUMBERS = Object.keys(ZINES).sort() as ZineNumber[];

export function zineSlug(number: ZineNumber): string {
  return ZINES[number].slug;
}

export function zineHref(number: ZineNumber): string {
  return `/blog/${ZINES[number].slug}`;
}

/** `null` while the zine is held back. */
export function zinePdfHref(number: ZineNumber): string | null {
  const { pdf } = ZINES[number];
  return pdf ? `/zines/${pdf}` : null;
}

/** Articles with a page of their own, which `/blog/[slug]` leaves alone. */
export function isZineSlug(slug: string): boolean {
  return Object.values(ZINES).some((zine) => zine.pdf && zine.slug === slug);
}
