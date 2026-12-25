import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "pepper",
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    magicLinkToken: {
      deleteMany: vi.fn(async () => ({ count: 0 })),
      create: vi.fn(async () => ({ id: "row", createdAt: new Date() })),
    },
  },
}));

vi.mock("../../lib/server/mail", () => ({
  sendMagicLinkEmail: vi.fn(async () => undefined),
  sendSaveProgressEmail: vi.fn(async () => undefined),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  snapshotGuestClaimHashesFromCookie: vi.fn(async () => []),
}));

import { POST } from "../../app/api/auth/magic-link/request/route";

function request(email: string, ip: string) {
  return POST(
    new NextRequest("https://x.test/api/auth/magic-link/request", {
      method: "POST",
      body: JSON.stringify({ email }),
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
    }),
    undefined,
  );
}

describe("magic link request limits, with the real limiter", () => {
  it("does not spend an address's turn when the network is refused", async () => {
    expect((await request("first@example.com", "10.0.0.1")).status).toBe(200);
    expect((await request("second@example.com", "10.0.0.1")).status).toBe(429);
    expect((await request("second@example.com", "10.0.0.2")).status).toBe(200);
  });

  it("does not spend the network's turn when the address is refused", async () => {
    expect((await request("third@example.com", "10.0.1.1")).status).toBe(200);
    expect((await request("third@example.com", "10.0.1.2")).status).toBe(429);
    expect((await request("fourth@example.com", "10.0.1.2")).status).toBe(200);
  });
});
