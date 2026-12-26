import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const searchPlacesMock = vi.fn();
const databaseConfiguredMock = vi.fn(() => true);
vi.mock("../../lib/server/placeSearch", () => ({
  searchPlaces: (text: string) => searchPlacesMock(text),
}));
vi.mock("../../lib/server/env", async (original) => ({
  ...(await original<typeof import("../../lib/server/env")>()),
  isDatabaseConfigured: () => databaseConfiguredMock(),
}));

import * as route from "../../app/api/places/search/route";
import { PLACE_SEARCHES_IP_PER_HOUR } from "../../lib/server/accountCaps";

const TYPED = "Fernhill by the invented river";
const FERNHILL = {
  id: 1001,
  label: "Fernhill, Colorado",
  name: "Fernhill",
  county: "Alder County",
  state: "Colorado",
  country: "United States",
};

let nextNetwork = 0;
function search(
  body: unknown,
  {
    network = `10.0.0.${(nextNetwork += 1)}`,
    headers = {},
    post = route.POST,
  } = {},
) {
  return post(
    new NextRequest("https://communityrule.test/api/places/search", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": network,
        ...headers,
      },
      body: JSON.stringify(body),
    }),
    undefined,
  );
}

describe("POST /api/places/search", () => {
  let printed: string[];

  beforeEach(() => {
    printed = [];
    searchPlacesMock.mockReset().mockResolvedValue([FERNHILL]);
    databaseConfiguredMock.mockReturnValue(true);
    for (const method of ["log", "info", "warn", "error", "debug"] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        printed.push(JSON.stringify(args));
      });
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("gives the matches", async () => {
    const response = await search({ text: "  fernh " });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ places: [FERNHILL] });
    expect(searchPlacesMock).toHaveBeenCalledWith("fernh");
  });

  it("tells no match from a failed search and from a list never loaded", async () => {
    searchPlacesMock.mockResolvedValueOnce([]);
    const none = await search({ text: TYPED });
    expect(none.status).toBe(200);
    expect(await none.json()).toEqual({ places: [] });

    searchPlacesMock.mockRejectedValueOnce(new Error("down"));
    const failed = await search({ text: TYPED });
    searchPlacesMock.mockResolvedValueOnce(null);
    const neverLoaded = await search({ text: TYPED });
    databaseConfiguredMock.mockReturnValue(false);
    const noDatabase = await search({ text: TYPED });
    for (const response of [failed, neverLoaded, noDatabase]) {
      expect(response.status).toBe(503);
      expect((await response.json()).error.code).toBe("db_unavailable");
    }
  });

  it.each([
    [{ text: "f" }],
    [{ text: "   f   " }],
    [{ text: "f".repeat(201) }],
    [{ text: 5 }],
    [{}],
  ])("refuses text that is too short, too long or missing", async (body) => {
    const response = await search(body);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("validation_error");
    expect(searchPlacesMock).not.toHaveBeenCalled();
  });

  it("never logs or sends back what was typed", async () => {
    const answers: string[] = [];
    searchPlacesMock.mockRejectedValueOnce(
      new Error(`invalid input: "${TYPED}"`),
    );
    answers.push(await (await search({ text: TYPED })).text());
    searchPlacesMock.mockResolvedValueOnce([]);
    answers.push(await (await search({ text: TYPED })).text());
    answers.push(await (await search({ text: TYPED.repeat(20) })).text());
    expect(printed.length).toBeGreaterThan(0);
    for (const text of [...printed, ...answers]) {
      expect(text).not.toContain("invented river");
    }
  });

  it("refuses a request that another site started", async () => {
    const response = await search(
      { text: TYPED },
      { headers: { "sec-fetch-site": "cross-site" } },
    );
    expect(response.status).toBe(403);
  });

  it("stops one network after its searches for the hour, and no other", async () => {
    vi.useFakeTimers();
    vi.resetModules();
    const { POST: post } = await import("../../app/api/places/search/route");
    const again = () =>
      search({ text: "fern" }, { network: "192.0.2.7", post });
    for (let n = 0; n < PLACE_SEARCHES_IP_PER_HOUR; n += 1) {
      expect((await again()).status).toBe(200);
    }
    const refused = await again();
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("retry-after"))).toBe(60 * 60);
    expect((await search({ text: "fern" }, { post })).status).toBe(200);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect((await again()).status).toBe(200);
  });
});
