import metadata from "../messages/en/metadata.json";
import about from "../messages/en/pages/about.json";
import kit from "../messages/en/pages/kit.json";
import press from "../messages/en/pages/press.json";
import privacy from "../messages/en/pages/privacy.json";
import terms from "../messages/en/pages/terms.json";
import workshops from "../messages/en/pages/workshops.json";

export type SwitchedPage = "privacy" | "terms" | "kit" | "press";

export type EnabledPages = Record<SwitchedPage, boolean>;

/**
 * Pages held back until someone has read them. A page is on only while its
 * setting is the string `true` when the page is asked for; a build-time
 * `NEXT_PUBLIC_` value does not count. Off means a 404 and no link anywhere.
 */
const PAGE_SWITCHES: Record<
  SwitchedPage,
  { setting: string; dateSetting?: string; texts: unknown }
> = {
  privacy: {
    setting: "ENABLE_PRIVACY_POLICY",
    dateSetting: "PRIVACY_POLICY_LIVE_DATE",
    texts: [metadata.privacy, privacy],
  },
  terms: {
    setting: "ENABLE_TERMS",
    dateSetting: "TERMS_LIVE_DATE",
    texts: [metadata.terms, terms],
  },
  kit: {
    setting: "ENABLE_KIT",
    dateSetting: "KIT_LIVE_DATE",
    texts: [metadata.kit, kit],
  },
  press: {
    setting: "ENABLE_PRESS",
    texts: [metadata.press, press, about.fourQuestions, workshops.whoRunsIt],
  },
};

const PAGES = Object.keys(PAGE_SWITCHES) as SwitchedPage[];

const MARKDOWN_LINK =
  /\[[^\][]+\]\((?:\/|https?:\/\/|mailto:|dialog:)[^)\][]*\)/g;
const BLANK = /\[[^\][]*\]?|\]/g;

/** Text in square brackets that is not a link: a fact still to be filled in. */
export function findBlanks(texts: unknown): string[] {
  if (typeof texts === "string") {
    return texts.replace(MARKDOWN_LINK, "").match(BLANK) ?? [];
  }
  if (Array.isArray(texts)) return texts.flatMap(findBlanks);
  if (texts && typeof texts === "object") {
    return Object.entries(texts).flatMap(([key, value]) =>
      key.startsWith("_") ? [] : findBlanks(value),
    );
  }
  return [];
}

function isSwitchOn(page: SwitchedPage): boolean {
  return process.env[PAGE_SWITCHES[page].setting] === "true";
}

const blanksByPage = new Map<SwitchedPage, string[]>();

function blanksOn(page: SwitchedPage): string[] {
  const known = blanksByPage.get(page);
  if (known) return known;
  const blanks = findBlanks(PAGE_SWITCHES[page].texts);
  blanksByPage.set(page, blanks);
  return blanks;
}

function blanksMessage(page: SwitchedPage): string {
  const { setting } = PAGE_SWITCHES[page];
  return `/${page} is switched on (${setting}=true) but still has text in square brackets: ${blanksOn(page).join(", ")}`;
}

// The bundler can load this file more than once in one server.
const reported = ((
  globalThis as { __pagesHeldBack?: Set<SwitchedPage> }
).__pagesHeldBack ??= new Set());

export function isPageEnabled(page: SwitchedPage): boolean {
  if (!isSwitchOn(page)) return false;
  if (blanksOn(page).length === 0) return true;
  if (!reported.has(page)) {
    reported.add(page);
    console.error(`${blanksMessage(page)}. The page stays off.`);
  }
  return false;
}

export function enabledPages(): EnabledPages {
  return {
    privacy: isPageEnabled("privacy"),
    terms: isPageEnabled("terms"),
    kit: isPageEnabled("kit"),
    press: isPageEnabled("press"),
  };
}

/**
 * The day the page went live, as `YYYY-MM-DD`. Only the person who sets the
 * switch knows it, so it is a setting too. Null when it is missing or no day
 * in the calendar.
 */
export function pageLiveDate(page: SwitchedPage): string | null {
  const { dateSetting } = PAGE_SWITCHES[page];
  const value = dateSetting ? process.env[dateSetting]?.trim() : undefined;
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(`${value}T00:00:00Z`);
  // JavaScript turns 30 February into 2 March.
  return !Number.isNaN(day.getTime()) &&
    day.toISOString().slice(0, 10) === value
    ? value
    : null;
}

/** Absolute /privacy URL, or null while that page is off. */
export function privacyPolicyUrl(origin: string): string | null {
  if (!isPageEnabled("privacy")) return null;
  return `${origin.replace(/\/$/, "")}/privacy`;
}

// `next build` loads every page, so this stops it. A server never gets here:
// it starts and keeps the page off instead.
if (process.env.NEXT_PHASE === "phase-production-build") {
  const unfinished = PAGES.filter(
    (page) => isSwitchOn(page) && blanksOn(page).length > 0,
  );
  if (unfinished.length > 0) {
    throw new Error(unfinished.map(blanksMessage).join("\n"));
  }
}
