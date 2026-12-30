import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  pinDraftCopy,
  resetDraftAccount,
  withDraftCopy,
} from "../../lib/create/draftAccount";
import {
  LOGO_DRAFT_KEY,
  readLogoDraft,
  startNextLogoDraft,
} from "../../lib/create/logoDraft";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
  storePendingCommunityAvatarFile,
} from "../../lib/create/pendingCommunityAvatarUpload";

/**
 * What these functions keep. Every request ends later, as in a browser, where
 * the test may already be on the next draft.
 */
let records: Map<string, unknown>;
const later = (run: () => void) => setTimeout(run, 0);

function fakeIndexedDb() {
  const request = (result: () => unknown) => {
    const pending: { result?: unknown; onsuccess?: () => void } = {};
    later(() => {
      pending.result = result();
      pending.onsuccess?.();
    });
    return pending;
  };
  const store = {
    get: (key: string) => request(() => records.get(key)),
    put: (value: unknown, key: string) =>
      request(() => records.set(key, value)),
    openCursor: () => {
      const keys = [...records.keys()];
      const pending: { result?: unknown; onsuccess?: () => void } = {};
      const step = () => {
        const key = keys.shift();
        pending.result =
          key === undefined
            ? null
            : {
                value: records.get(key),
                delete: () => records.delete(key),
                continue: () => later(step),
              };
        pending.onsuccess?.();
      };
      later(step);
      return pending;
    },
  };
  const db = {
    objectStoreNames: { contains: () => true },
    transaction: () => {
      const tx: { oncomplete?: () => void; objectStore: () => typeof store } = {
        objectStore: () => store,
      };
      setTimeout(() => tx.oncomplete?.(), 20);
      return tx;
    },
    close: () => {},
  };
  return { open: () => request(() => db) };
}

const file = (name: string) => new File(["x"], name, { type: "image/png" });
const stagedName = async () => (await readPendingCommunityAvatarFile())?.name;

beforeEach(() => {
  records = new Map();
  localStorage.clear();
  vi.stubGlobal("indexedDB", fakeIndexedDb());
});

afterEach(() => {
  resetDraftAccount();
  vi.unstubAllGlobals();
});

describe("the staged logo", () => {
  it("is there for the draft it was picked for", async () => {
    await storePendingCommunityAvatarFile(file("garden.png"));
    expect(await stagedName()).toBe("garden.png");
    await clearPendingCommunityAvatarFile();
    expect(records.size).toBe(0);
  });

  it("is not there for the next draft, even before it is removed", async () => {
    await storePendingCommunityAvatarFile(file("garden.png"));
    const removal = clearPendingCommunityAvatarFile();
    startNextLogoDraft();
    expect(await stagedName()).toBeUndefined();
    await removal;
    expect(records.size).toBe(0);
  });

  it("of the next draft survives the removal of the one before", async () => {
    await storePendingCommunityAvatarFile(file("garden.png"));
    const before = readLogoDraft();
    startNextLogoDraft();
    await storePendingCommunityAvatarFile(file("tenants.png"));
    await clearPendingCommunityAvatarFile(before);
    expect(await stagedName()).toBe("tenants.png");
  });

  it("left behind by any other draft goes with the next removal", async () => {
    await storePendingCommunityAvatarFile(file("garden.png"));
    startNextLogoDraft();
    startNextLogoDraft();
    await clearPendingCommunityAvatarFile();
    expect(records.size).toBe(0);
  });

  it("picked before files were kept with a draft is still there once", async () => {
    records.set("pending", file("garden.png"));
    expect(await stagedName()).toBe("garden.png");
    startNextLogoDraft();
    expect(await stagedName()).toBeUndefined();
  });
});

describe("the staged logos of two drafts in one browser", () => {
  const garden = ":garden-account";

  it("stay apart, and removing one leaves the other", async () => {
    startNextLogoDraft();
    await storePendingCommunityAvatarFile(file("tenants.png"));
    withDraftCopy(garden, startNextLogoDraft);
    await withDraftCopy(garden, () =>
      storePendingCommunityAvatarFile(file("garden.png")),
    );
    expect(await stagedName()).toBe("tenants.png");
    pinDraftCopy("garden-account", "create", garden);
    expect(await stagedName()).toBe("garden.png");
    await clearPendingCommunityAvatarFile();
    expect(await stagedName()).toBeUndefined();
    resetDraftAccount();
    expect(await stagedName()).toBe("tenants.png");
  });

  it("find a logo picked before drafts had numbers", async () => {
    records.set("pending", file("garden.png"));
    localStorage.setItem(LOGO_DRAFT_KEY + garden, "0");
    startNextLogoDraft();
    expect(await stagedName()).toBeUndefined();
    pinDraftCopy("garden-account", "create", garden);
    expect(await stagedName()).toBe("garden.png");
  });

  it("never get the same number", () => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    startNextLogoDraft();
    withDraftCopy(garden, startNextLogoDraft);
    vi.restoreAllMocks();
    expect(withDraftCopy(garden, readLogoDraft)).not.toBe(readLogoDraft());
  });
});

describe("readLogoDraft", () => {
  it("changes with every switch, also two in one moment", () => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    const seen = [readLogoDraft()];
    for (let i = 0; i < 2; i += 1) {
      startNextLogoDraft();
      seen.push(readLogoDraft());
    }
    vi.restoreAllMocks();
    expect(new Set(seen).size).toBe(3);
    expect(localStorage.getItem(LOGO_DRAFT_KEY)).toBe(seen[2]);
  });

  it("changes in this tab when the browser refuses to store it", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    const before = readLogoDraft();
    startNextLogoDraft();
    vi.restoreAllMocks();
    expect(readLogoDraft()).not.toBe(before);
  });
});
