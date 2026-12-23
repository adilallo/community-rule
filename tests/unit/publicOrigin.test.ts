import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicOrigin } from "../../lib/server/publicOrigin";
import { redirectWithRequestId } from "../../lib/server/redirectWithRequestId";

const SITE = "https://staging.communityrule.info";
const forged = {
  "x-forwarded-host": "evil.example",
  "x-forwarded-proto": "https",
};
const request = (headers: Record<string, string> = {}) =>
  new NextRequest("http://0.0.0.0:3000/api/x", { headers });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getPublicOrigin", () => {
  it("uses the configured site address over a forged X-Forwarded-Host", () => {
    vi.stubEnv("CLOUDRON_APP_ORIGIN", SITE);
    expect(getPublicOrigin(request(forged))).toBe(SITE);
    expect(getPublicOrigin(request())).toBe(SITE);
  });

  it("drops a trailing slash or path from the configured address", () => {
    vi.stubEnv("CLOUDRON_APP_ORIGIN", ` ${SITE}/ `);
    expect(getPublicOrigin(request())).toBe(SITE);
  });

  it("keeps redirects on the configured site", () => {
    vi.stubEnv("CLOUDRON_APP_ORIGIN", SITE);
    const res = redirectWithRequestId(request(forged), "/profile", "id-1");
    expect(res.headers.get("location")).toBe(`${SITE}/profile`);
  });

  it.each(["", "staging.communityrule.info", "localhost:3000", "javascript:x"])(
    "falls back to the proxy headers, then the request, when it is %j",
    (value) => {
      vi.stubEnv("CLOUDRON_APP_ORIGIN", value);
      expect(
        getPublicOrigin(
          request({ "x-forwarded-host": "a.example, b.example" }),
        ),
      ).toBe("https://a.example");
      expect(getPublicOrigin(request())).toBe("http://0.0.0.0:3000");
    },
  );
});
