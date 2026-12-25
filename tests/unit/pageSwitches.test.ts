import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import cookies from "../../messages/en/pages/cookies.json";
import terms from "../../messages/en/pages/terms.json";
import {
  enabledPages,
  findBlanks,
  isPageEnabled,
  pageLiveDate,
  privacyPolicyUrl,
  type SwitchedPage,
} from "../../lib/pageSwitches";

const SETTINGS: Record<SwitchedPage, string> = {
  privacy: "ENABLE_PRIVACY_POLICY",
  terms: "ENABLE_TERMS",
  kit: "ENABLE_KIT",
  press: "ENABLE_PRESS",
};
const PAGES = Object.keys(SETTINGS) as SwitchedPage[];
const ALL_OFF = { privacy: false, terms: false, kit: false, press: false };

function switchAll(value: string) {
  for (const setting of Object.values(SETTINGS)) vi.stubEnv(setting, value);
}

beforeEach(() => switchAll(""));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.doUnmock("../../messages/en/pages/terms.json");
  vi.resetModules();
  delete (globalThis as { __pagesHeldBack?: unknown }).__pagesHeldBack;
});

/** The switches as they would be if a blank were left in the terms. */
async function loadWithBlankTerms() {
  vi.resetModules();
  vi.doMock("../../messages/en/pages/terms.json", () => ({
    default: { ...terms, intro: ["In force from [day]. Ask [name]."] },
  }));
  return import("../../lib/pageSwitches");
}

describe("page switches", () => {
  it("are off when nothing is set", () => {
    expect(enabledPages()).toEqual(ALL_OFF);
  });

  it.each(PAGES)("turn on %s alone, and only with the word true", (page) => {
    for (const value of ["yes", "1", "TRUE", "false"]) {
      vi.stubEnv(SETTINGS[page], value);
      expect(isPageEnabled(page)).toBe(false);
    }
    vi.stubEnv(SETTINGS[page], "true");
    expect(enabledPages()).toEqual({ ...ALL_OFF, [page]: true });
  });

  it.each(PAGES)("do not turn on %s from a build-time value", (page) => {
    vi.stubEnv(`NEXT_PUBLIC_${SETTINGS[page]}`, "true");
    expect(isPageEnabled(page)).toBe(false);
  });

  it("give the privacy address only while that page is on", () => {
    expect(privacyPolicyUrl("https://communityrule.info")).toBeNull();
    vi.stubEnv("ENABLE_PRIVACY_POLICY", "true");
    expect(privacyPolicyUrl("https://communityrule.info/")).toBe(
      "https://communityrule.info/privacy",
    );
  });
});

describe("text in square brackets", () => {
  it("is found anywhere in a page's texts", () => {
    expect(
      findBlanks({
        title: "Terms",
        sections: [{ body: "In force from [day]." }, { items: ["[N] groups"] }],
      }),
    ).toEqual(["[day]", "[N]"]);
  });

  it("is found when one of the two brackets is missing", () => {
    expect(findBlanks("Reply within [N hours.")).toEqual(["[N hours."]);
    expect(findBlanks("Reply within N] hours.")).toEqual(["]"]);
  });

  it("is not a link", () => {
    expect(
      findBlanks([
        "[the kit](/kit)",
        "[MEDLab](https://www.colorado.edu/lab/medlab/)",
        "[Email us](mailto:medlab@colorado.edu)",
        "[Ask an organizer](dialog:ask-organizer)",
      ]),
    ).toEqual([]);
    expect(findBlanks("[the kit](/kit) from [day]")).toEqual(["[day]"]);
    expect(findBlanks("[the kit](address)")).toEqual(["[the kit]"]);
    expect(findBlanks("[the kit](/kit/[version])")).toEqual([
      "[the kit]",
      "[version]",
    ]);
  });

  it("is on none of the four pages today", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    switchAll("true");
    expect(enabledPages()).toEqual({
      privacy: true,
      terms: true,
      kit: true,
      press: true,
    });
    expect(findBlanks(cookies)).toEqual([]);
    expect(log).not.toHaveBeenCalled();
  });

  it("keeps a page off and says so once, without stopping the server", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    switchAll("true");
    const switches = await loadWithBlankTerms();
    for (let i = 0; i < 3; i += 1) {
      expect(switches.enabledPages()).toEqual({
        privacy: true,
        terms: false,
        kit: true,
        press: true,
      });
    }
    // The bundler can load the file twice in one server.
    expect((await loadWithBlankTerms()).isPageEnabled("terms")).toBe(false);
    expect(log.mock.calls).toEqual([
      [
        "/terms is switched on (ENABLE_TERMS=true) but still has text in square brackets: [day], [name]. The page stays off.",
      ],
    ]);
  });

  it("logs nothing about a page that is off anyway", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await loadWithBlankTerms()).isPageEnabled("terms")).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it("stops a build only when the page is on", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await expect(loadWithBlankTerms()).resolves.toBeDefined();
    vi.stubEnv("ENABLE_TERMS", "true");
    await expect(loadWithBlankTerms()).rejects.toThrow(
      "/terms is switched on (ENABLE_TERMS=true) but still has text in square brackets: [day], [name]",
    );
  });
});

describe("the day a page went live", () => {
  it("is the day in its setting", () => {
    vi.stubEnv("PRIVACY_POLICY_LIVE_DATE", "2027-02-01");
    vi.stubEnv("TERMS_LIVE_DATE", " 2027-02-18 ");
    vi.stubEnv("KIT_LIVE_DATE", "2028-02-29");
    expect(pageLiveDate("privacy")).toBe("2027-02-01");
    expect(pageLiveDate("terms")).toBe("2027-02-18");
    expect(pageLiveDate("kit")).toBe("2028-02-29");
    expect(pageLiveDate("press")).toBeNull();
  });

  it.each([
    "",
    "soon",
    "18 February 2027",
    "2027-2-18",
    "2027-02-30",
    "2027-13-01",
    "2027-02-18T06:00:00-07:00",
  ])("is unknown when the setting is '%s'", (value) => {
    vi.stubEnv("TERMS_LIVE_DATE", value);
    expect(pageLiveDate("terms")).toBeNull();
  });
});
