import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { readOneTimeLinkToken } from "../../lib/server/oneTimeLinkToken";

describe("readOneTimeLinkToken", () => {
  it("reads a token from the query string", async () => {
    const request = new NextRequest(
      "https://x.test/api/auth/magic-link/verify?token=abcdefghijkl",
    );
    await expect(readOneTimeLinkToken(request)).resolves.toBe("abcdefghijkl");
  });

  it("returns null for a short query token", async () => {
    const request = new NextRequest(
      "https://x.test/api/auth/magic-link/verify?token=short",
    );
    await expect(readOneTimeLinkToken(request)).resolves.toBeNull();
  });

  it("reads a token from a JSON body when the query is empty", async () => {
    const request = new NextRequest(
      "https://x.test/api/auth/magic-link/verify",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "abcdefghijkl" }),
      },
    );
    await expect(readOneTimeLinkToken(request)).resolves.toBe("abcdefghijkl");
  });
});
