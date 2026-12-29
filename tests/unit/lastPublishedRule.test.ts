import { afterEach, describe, expect, it } from "vitest";
import {
  CREATE_FLOW_LAST_PUBLISHED_KEY,
  GUEST_COMPLETED_BANNER,
  clearLastPublishedRule,
  finishedAtIso,
  readLastPublishedRule,
  storedRuleFromDetail,
  storedRuleToExportSource,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";

describe("finishedAtIso", () => {
  it("normalizes strings and dates", () => {
    expect(finishedAtIso("2026-11-08T12:00:00.000Z")).toBe(
      "2026-11-08T12:00:00.000Z",
    );
    expect(finishedAtIso(new Date("2026-11-08T12:00:00.000Z"))).toBe(
      "2026-11-08T12:00:00.000Z",
    );
  });

  it("returns undefined for empty or invalid values", () => {
    expect(finishedAtIso("")).toBeUndefined();
    expect(finishedAtIso("not-a-date")).toBeUndefined();
    expect(finishedAtIso(null)).toBeUndefined();
  });
});

describe("storedRuleFromDetail", () => {
  const detail = {
    id: "rule-1",
    title: "Garden coop",
    summary: null,
    document: { sections: [] },
    createdAt: "2026-11-08T12:00:00.000Z",
  };

  it("keeps what the finished Rule page and the edit need", () => {
    expect(
      storedRuleFromDetail({ ...detail, ownerEmail: "ana@example.org" }),
    ).toEqual({
      id: "rule-1",
      title: "Garden coop",
      summary: null,
      document: { sections: [] },
      finishedAt: "2026-11-08T12:00:00.000Z",
      ownerEmail: "ana@example.org",
      agreement: { recorded: false, date: null, how: null, changed: false },
    });
    expect(storedRuleFromDetail(detail)).not.toHaveProperty("ownerEmail");
  });

  it.each([null, [], "words"])("is null for the document %j", (document) => {
    expect(storedRuleFromDetail({ ...detail, document })).toBeNull();
  });
});

describe("guest completed banner", () => {
  afterEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  });

  it("round-trips the claim hint", () => {
    writeLastPublishedRule({
      id: "rule-1",
      title: "Garden coop",
      document: { sections: [] },
      guestBanner: GUEST_COMPLETED_BANNER.claimHint,
    });
    expect(readLastPublishedRule()?.guestBanner).toBe(
      GUEST_COMPLETED_BANNER.claimHint,
    );
  });

  it("drops an unknown guestBanner value", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        id: "rule-1",
        title: "Garden coop",
        document: { sections: [] },
        guestBanner: "nope",
      }),
    );
    expect(readLastPublishedRule()?.guestBanner).toBeUndefined();
  });
});

describe("clearLastPublishedRule", () => {
  afterEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  });

  it("removes the stored finished Rule", () => {
    writeLastPublishedRule({
      id: "rule-1",
      title: "Garden coop",
      document: { sections: [] },
    });
    expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).not.toBeNull();
    clearLastPublishedRule();
    expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
  });

  it("does nothing when the key is already missing", () => {
    expect(() => clearLastPublishedRule()).not.toThrow();
    expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
  });
});

describe("owner email and agreement", () => {
  afterEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  });

  it("round-trips the pen holder and agreement", () => {
    writeLastPublishedRule({
      id: "rule-1",
      title: "Garden coop",
      document: { sections: [] },
      ownerEmail: "Pen@Example.com",
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "Show of hands",
        changed: true,
      },
    });
    expect(readLastPublishedRule()).toMatchObject({
      ownerEmail: "pen@example.com",
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "Show of hands",
        changed: true,
      },
    });
  });

  it("treats a missing agreement as not yet agreed for export", () => {
    expect(
      storedRuleToExportSource({
        id: "rule-1",
        title: "Garden coop",
        document: {},
      }).agreementRecorded,
    ).toBe(false);
  });
});
