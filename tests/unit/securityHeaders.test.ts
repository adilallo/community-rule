import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";
import { NO_INDEX_ROBOTS } from "../../lib/siteMetadata";

describe("security headers", () => {
  it("drops X-Powered-By and sends a same-origin CSP", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rows = await nextConfig.headers();
    const globalHeaders = rows.find((row) => row.source === "/(.*)")?.headers;
    expect(globalHeaders).toBeDefined();
    const byKey = Object.fromEntries(
      (globalHeaders ?? []).map((header) => [header.key, header.value]),
    );
    expect(byKey["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(byKey["Content-Security-Policy"]).toContain(
      "; script-src 'self' 'unsafe-inline'; ",
    );
    expect(byKey["Content-Security-Policy"]).toContain(
      "; connect-src 'self'; ",
    );
    expect(byKey["Content-Security-Policy"]).not.toMatch(/https?:/);
    expect(byKey["Content-Security-Policy"]).toContain("style-src 'self'");
    expect(byKey["Content-Security-Policy"]).toContain("font-src 'self'");
    expect(byKey["Content-Security-Policy"]).toContain("img-src 'self'");
    expect(byKey["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(byKey["Referrer-Policy"]).toBe("same-origin");
  });
});

describe("share link indexing header", () => {
  it("sends the same directives as the page's robots meta, on share links only", async () => {
    const rows = (await nextConfig.headers()).filter((row) =>
      row.headers.some((header) => header.key === "X-Robots-Tag"),
    );
    expect(rows.map((row) => row.source)).toEqual(["/r/:path*"]);
    expect(NO_INDEX_ROBOTS).toEqual({ index: false, follow: false });
    expect(rows[0].headers).toEqual([
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ]);
  });
});
