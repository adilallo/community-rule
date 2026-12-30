import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAnonymousCreateFlowStorage,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  hasTransferPendingFlag,
  readAnonymousCreateFlowState,
  resetAnonymousDraftWriteTracking,
  setTransferPendingFlag,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { clearBrowserRuleData } from "../../app/(app)/create/utils/clearBrowserRuleData";
import {
  readCoreValueDetailsFromLocalStorage,
  writeCoreValueDetailsToLocalStorage,
} from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  hasCardWordsSavedFor,
  keepValue,
  readKeptValue,
} from "../../app/(app)/create/utils/openCardStorage";
import {
  dropSavedGuestDraft,
  openDraftCopy,
} from "../../app/(app)/create/utils/openDraftCopy";
import {
  DRAFT_KEY,
  draftCopyAccount,
  draftCopyNow,
  draftGoesTo,
  forgetLastAccount,
  isDraftAccountAwaited,
  lastAccountId,
  leaveDraftCopy,
  nextCopy,
  offerServerAccount,
  ownCopy,
  PLAIN_COPY,
  rememberLastAccount,
  resetDraftAccount,
  whenDraftAccountKnown,
  withDraftCopy,
  withEarlyDraftCopy,
} from "../../lib/create/draftAccount";
import { readLogoDraft } from "../../lib/create/logoDraft";

const ana = { id: "account-ana", email: "ana@example.org" };
const ben = { id: "account-ben", email: "ben@example.org" };

const words = (meaning: string) => ({
  details: { meaning, signals: "" },
  blocks: null,
});

/** A new page load in this browser, or another tab: only the storage is shared. */
function reload(path = "/create/community-name") {
  resetDraftAccount();
  resetAnonymousDraftWriteTracking();
  window.history.replaceState(null, "", path);
}

function visit(user: typeof ana | null, path?: string) {
  reload(path);
  if (user) rememberLastAccount(user);
  openDraftCopy(user?.id ?? null, "create");
  return readAnonymousCreateFlowState().title;
}

const write = (title: string) => writeAnonymousCreateFlowState({ title });

/** The copies with a draft, and its title. */
const stored = () =>
  Object.fromEntries(
    Object.keys(localStorage)
      .filter((name) => name === DRAFT_KEY || name.startsWith(`${DRAFT_KEY}:`))
      .map((name) => [
        name.slice(DRAFT_KEY.length),
        JSON.parse(localStorage.getItem(name) ?? "{}").title,
      ]),
  );

function stubPageLoad(path: string) {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    { name: `https://example.org${path}` } as PerformanceEntry,
  ]);
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  reload();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  reload("/");
});

describe("the browser keeps a draft for each account", () => {
  it.each<{
    name: string;
    before: [typeof ana | null, string][];
    then: typeof ana | null;
    shows: string | undefined;
    keeps: Record<string, string>;
  }>([
    {
      name: "an account finds its own draft again",
      before: [[ana, "Garden"]],
      then: ana,
      shows: "Garden",
      keeps: { [ownCopy(ana.id)]: "Garden" },
    },
    {
      name: "another account starts with none",
      before: [[ana, "Garden"]],
      then: ben,
      shows: undefined,
      keeps: { [ownCopy(ana.id)]: "Garden" },
    },
    {
      name: "each account has its own",
      before: [
        [ana, "Garden"],
        [ben, "Tenants"],
      ],
      then: ana,
      shows: "Garden",
      keeps: { [ownCopy(ana.id)]: "Garden", [ownCopy(ben.id)]: "Tenants" },
    },
    {
      name: "the last account's draft shows after its login has ended",
      before: [[ana, "Garden"]],
      then: null,
      shows: "Garden",
      keeps: { [ownCopy(ana.id)]: "Garden" },
    },
    {
      name: "what is written after the login has ended is the account's",
      before: [
        [ana, "Garden"],
        [null, "Garden club"],
      ],
      then: ana,
      shows: "Garden club",
      keeps: { [ownCopy(ana.id)]: "Garden club" },
    },
    {
      name: "a guest's draft goes on in the account that logs in",
      before: [[null, "Garden"]],
      then: ana,
      shows: "Garden",
      keeps: { [ownCopy(ana.id)]: "Garden" },
    },
  ])("$name", ({ before, then, shows, keeps }) => {
    for (const [user, title] of before) {
      visit(user);
      write(title);
    }
    expect(visit(then)).toBe(shows);
    expect(stored()).toEqual(keeps);
  });

  it("keeps a guest's draft until the account's own has ended", () => {
    visit(ana);
    write("Garden");
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: "Tenants" }));
    expect(visit(ana)).toBe("Garden");
    expect(stored()).toEqual({
      [ownCopy(ana.id)]: "Garden",
      [nextCopy(ana.id)]: "Tenants",
    });
    clearAnonymousCreateFlowStorage();
    expect(visit(ana)).toBe("Tenants");
    expect(stored()).toEqual({ [ownCopy(ana.id)]: "Tenants" });
  });

  it("leaves a third draft where it is", () => {
    visit(ana);
    write("Garden");
    for (const title of ["Tenants", "Library"]) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title }));
      expect(visit(ana)).toBe("Garden");
    }
    expect(stored()).toEqual({
      [ownCopy(ana.id)]: "Garden",
      [nextCopy(ana.id)]: "Tenants",
      [PLAIN_COPY]: "Library",
    });
  });
});

describe("moving a guest's draft into the account", () => {
  function guestDraft() {
    visit(null);
    write("Garden");
    setTransferPendingFlag("save-1");
    writeCoreValueDetailsToLocalStorage({ c1: { meaning: "m", signals: "s" } });
    keepValue(undefined, "v1", words("Care"));
    return readLogoDraft();
  }

  function expectWhole(logo: string) {
    expect(readAnonymousCreateFlowState().title).toBe("Garden");
    expect(hasTransferPendingFlag()).toBe(true);
    expect(readCoreValueDetailsFromLocalStorage()).toHaveProperty("c1");
    expect(readKeptValue(undefined, "v1")).toEqual(words("Care"));
    expect(readLogoDraft()).toBe(logo || "0");
  }

  it("takes everything along and leaves nothing", () => {
    const logo = guestDraft();
    visit(ana);
    expectWhole(logo);
    withDraftCopy(PLAIN_COPY, () => {
      expect(readAnonymousCreateFlowState()).toEqual({});
      expect(hasTransferPendingFlag()).toBe(false);
      expect(readCoreValueDetailsFromLocalStorage()).toEqual({});
      expect(readKeptValue(undefined, "v1")).toBeUndefined();
      expect(readLogoDraft()).not.toBe(logo);
    });
  });

  /** Runs `atChange` before each change of the storage, and makes it if true. */
  function watchChanges(atChange: () => boolean) {
    const { setItem, removeItem } = Storage.prototype;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      ...args
    ) {
      if (atChange()) setItem.apply(this, args);
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(function (
      this: Storage,
      ...args
    ) {
      if (atChange()) removeItem.apply(this, args);
    });
  }

  const everyChange = Array.from({ length: 24 }, (_, i) => i);

  it.each(everyChange)(
    "loses and doubles nothing when the tab closes after change %i",
    (last) => {
      const logo = guestDraft();
      let changes = 0;
      watchChanges(() => changes++ < last);
      visit(ana);
      vi.restoreAllMocks();
      expect(changes).toBeGreaterThan(last);

      for (let i = 0; i < 2; i += 1) {
        visit(ana);
        expectWhole(logo);
        expect(stored()).toEqual({ [ownCopy(ana.id)]: "Garden" });
      }
    },
  );

  it.each(everyChange)(
    "loses and doubles nothing when another tab moves it at change %i",
    (at) => {
      const logo = guestDraft();
      let changes = 0;
      watchChanges(() => {
        changes += 1;
        if (changes === at + 1) openDraftCopy(ana.id, "create");
        return true;
      });
      visit(ana);
      vi.restoreAllMocks();
      expectWhole(logo);
      expect(stored()).toEqual({ [ownCopy(ana.id)]: "Garden" });
      visit(ana);
      expectWhole(logo);
    },
  );

  it("stays with the guest's draft while the storage is full", () => {
    const logo = guestDraft();
    rememberLastAccount(ana);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(visit(ana)).toBe("Garden");
    expect(draftCopyNow()).toBe(PLAIN_COPY);
    vi.restoreAllMocks();
    expect(visit(ana)).toBe("Garden");
    expect(draftCopyNow()).toBe(ownCopy(ana.id));
    expect(readKeptValue(undefined, "v1")).toEqual(words("Care"));
    expect(logo).toBeDefined();
  });

  it("opens with the storage blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(visit(ana)).toBeUndefined();
  });

  it("goes on in a tab that was open meanwhile", () => {
    visit(null);
    write("Garden");
    const rev = localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    // The other tab, which leaves this one's memory as it is.
    const own = ownCopy(ana.id);
    rememberLastAccount(ana);
    localStorage.setItem(DRAFT_KEY + own, localStorage.getItem(DRAFT_KEY)!);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY + own, rev!);
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);

    expect(write("Garden club")).toEqual({ ok: true });
    expect(stored()).toEqual({ [own]: "Garden club" });
  });

  it("takes a draft that an open older page writes for a guest's", () => {
    visit(ana);
    write("Garden");
    visit(ben);
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: "Tenants" }));
    expect(visit(ben)).toBe("Tenants");
    expect(visit(ana)).toBe("Garden");
  });
});

describe("a guest's draft that a login link has saved", () => {
  function twoDrafts() {
    visit(ana);
    write("Garden");
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ title: "Tenants", communitySaveEmail: ana.email }),
    );
    withDraftCopy(PLAIN_COPY, () =>
      keepValue(undefined, "v1", words("Shelter")),
    );
    visit(ana);
  }

  it("does not come up again, and its words wait for the saved one", () => {
    twoDrafts();
    dropSavedGuestDraft(ana.id, { title: "Tenants", currentStep: "review" });
    expect(stored()).toEqual({ [ownCopy(ana.id)]: "Garden" });
    expect(readKeptValue(undefined, "v1")).toBeUndefined();
    expect(hasCardWordsSavedFor(ana.id)).toBe(true);
  });

  it.each([
    ["holds other answers", { title: "Tenants union" }],
    ["is gone from the account", null],
  ])("stays when the saved one %s", (_name, saved) => {
    twoDrafts();
    dropSavedGuestDraft(ana.id, saved);
    expect(stored()).toHaveProperty([nextCopy(ana.id)], "Tenants");
  });

  it("stays while its logo is only in this browser", () => {
    visit(ana);
    write("Garden");
    const draft = { title: "Tenants", communityAvatarFileName: "logo.png" };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    visit(ana);
    dropSavedGuestDraft(ana.id, draft);
    expect(stored()).toHaveProperty([nextCopy(ana.id)], "Tenants");
    dropSavedGuestDraft(ana.id, { ...draft, communityAvatarUrl: "/logo" });
    expect(stored()).toEqual({ [ownCopy(ana.id)]: "Garden" });
  });

  it("never takes the draft this page shows", () => {
    visit(ana);
    write("Garden");
    dropSavedGuestDraft(ana.id, { title: "Garden" });
    expect(stored()).toEqual({ [ownCopy(ana.id)]: "Garden" });
    // The next write is compared with what this page has seen.
    expect(write("Garden club")).toEqual({ ok: true });
  });
});

describe("Log out", () => {
  it("clears the account's drafts and keeps another account's", () => {
    visit(ben);
    write("Tenants");
    keepValue(undefined, "v1", words("Shelter"));
    visit(ana);
    write("Garden");
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: "Library" }));
    visit(ana);
    clearBrowserRuleData(ana.id);
    expect(stored()).toEqual({ [ownCopy(ben.id)]: "Tenants" });
    expect(lastAccountId()).toBeNull();
    expect(visit(null)).toBeUndefined();
    expect(visit(ben)).toBe("Tenants");
    expect(readKeptValue(undefined, "v1")).toEqual(words("Shelter"));
  });

  it("clears the last account's when the page does not know who it was", () => {
    visit(ana);
    write("Garden");
    clearBrowserRuleData();
    expect(stored()).toEqual({});
  });

  it("in another tab leaves the draft of an open page findable", () => {
    visit(ana);
    write("Garden");
    forgetLastAccount();
    write("Garden club");
    expect(visit(null)).toBe("Garden club");
  });
});

describe("before the session has answered", () => {
  it("Create shows only a guest's draft", () => {
    visit(ana);
    write("Garden");
    reload();
    expect(isDraftAccountAwaited()).toBe(true);
    expect(readAnonymousCreateFlowState()).toEqual({});
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: "Tenants" }));
    expect(readAnonymousCreateFlowState().title).toBe("Tenants");
  });

  it("nothing is awaited where no account has a draft", () => {
    rememberLastAccount(ana);
    write("Garden");
    expect(isDraftAccountAwaited()).toBe(false);
  });

  it("opening ends the wait", async () => {
    visit(ana);
    write("Garden");
    reload();
    const known = whenDraftAccountKnown();
    openDraftCopy(ana.id, "create");
    await known;
    expect(isDraftAccountAwaited()).toBe(false);
  });

  it.each([
    ["the last account", ana.id, "Garden"],
    ["nobody", null, "Garden"],
    ["another account", ben.id, undefined],
  ])("a page load for %s", (_name, account, shows) => {
    visit(ana);
    write("Garden");
    reload();
    stubPageLoad("/create/community-name");
    offerServerAccount(account);
    expect(readAnonymousCreateFlowState().title).toBe(shows);
    expect(isDraftAccountAwaited()).toBe(shows === undefined);
  });

  it("the page load's answer does not count for a page reached within the site", () => {
    visit(ana);
    write("Garden");
    reload();
    stubPageLoad("/profile");
    offerServerAccount(ana.id);
    expect(readAnonymousCreateFlowState()).toEqual({});
  });

  it("nor after Create was left and opened again", async () => {
    visit(ana);
    write("Garden");
    reload();
    stubPageLoad("/create/community-name");
    offerServerAccount(ana.id);
    openDraftCopy(ana.id, "create");
    leaveDraftCopy();
    await Promise.resolve();
    // Someone else has logged in, in another tab.
    rememberLastAccount(ben);
    offerServerAccount(ana.id);
    expect(readAnonymousCreateFlowState()).toEqual({});
    openDraftCopy(ben.id, "create");
    expect(readAnonymousCreateFlowState()).toEqual({});
  });

  it("what Profile opened does not count on Create", () => {
    visit(ana);
    write("Garden");
    reload("/profile");
    openDraftCopy(ana.id, "profile");
    expect(readAnonymousCreateFlowState().title).toBe("Garden");
    // React draws the next page before the address changes.
    expect(withEarlyDraftCopy(draftCopyNow)).toBe(PLAIN_COPY);
    window.history.replaceState(null, "", "/create/community-name");
    expect(draftCopyNow()).toBe(PLAIN_COPY);
  });
});

describe("draftGoesTo", () => {
  it("lets a guest's draft go to any address", () => {
    visit(null);
    write("Garden");
    expect(draftCopyAccount()).toBeUndefined();
    expect(draftGoesTo("someone@example.org")).toBe(true);
  });

  it("lets an account's draft go to its own address only", () => {
    visit(ana);
    write("Garden");
    visit(null);
    expect(draftCopyAccount()).toBe(ana.id);
    expect(draftGoesTo(" Ana@Example.org ")).toBe(true);
    expect(draftGoesTo(ben.email)).toBe(false);
  });
});
