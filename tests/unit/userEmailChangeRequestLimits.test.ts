import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const currentUser = { id: "u1", email: "u1@example.com" };

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "pepper",
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    user: { findUnique: vi.fn(async () => null) },
    emailChangeToken: {
      findUnique: vi.fn(async () => null),
      upsert: vi.fn(async () => ({})),
    },
  },
}));

vi.mock("../../lib/server/mail", () => ({
  sendEmailChangeEmail: vi.fn(async () => undefined),
  sendEmailChangeNoticeToCurrentAddress: vi.fn(async () => undefined),
}));

vi.mock("../../lib/server/session", () => ({
  getSession: async () => ({ kind: "login", user: { ...currentUser } }),
}));

import { POST } from "../../app/api/user/email-change/request/route";

function request(userId: string, newEmail: string, ip: string) {
  currentUser.id = userId;
  currentUser.email = `${userId}@example.com`;
  return POST(
    new NextRequest("https://x.test/api/user/email-change/request", {
      method: "POST",
      body: JSON.stringify({ newEmail }),
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": ip,
        "x-shown-account": userId,
      },
    }),
    undefined,
  );
}

describe("email change request limits, with the real limiter", () => {
  it("does not spend the address's turn when the network is refused", async () => {
    expect((await request("u1", "a@example.org", "10.1.0.1")).status).toBe(200);
    expect((await request("u2", "b@example.org", "10.1.0.1")).status).toBe(429);
    expect((await request("u2", "b@example.org", "10.1.0.2")).status).toBe(200);
  });

  it("does not spend the address's or network's turn when the account is refused", async () => {
    expect((await request("u3", "c@example.org", "10.1.1.1")).status).toBe(200);
    expect((await request("u3", "d@example.org", "10.1.1.2")).status).toBe(429);
    expect((await request("u4", "d@example.org", "10.1.1.2")).status).toBe(200);
  });
});
