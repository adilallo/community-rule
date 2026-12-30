import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  refuseOtherAccount,
  refuseUnlessShownAccount,
} from "../../lib/server/shownAccount";
import { shownAccountHeaders } from "../../lib/shownAccountHeader";

const naming = (userId?: string) =>
  new NextRequest("https://x.test/api/drafts/me", {
    headers: shownAccountHeaders(userId),
  });

describe("refuseUnlessShownAccount", () => {
  it("lets the account through that the page shows", () => {
    expect(refuseUnlessShownAccount(naming("oak"), "oak")).toBeNull();
  });

  it("applies only to the account the page shows", async () => {
    const res = refuseUnlessShownAccount(naming("oak"), "elm");
    expect(res?.status).toBe(409);
    expect(await res?.json()).toMatchObject({
      error: { code: "other_account" },
    });
  });

  it("asks for a login when an account is named and nobody is logged in", () => {
    expect(refuseUnlessShownAccount(naming("oak"), null)?.status).toBe(401);
  });

  it.each(["oak", null])("lets a request through that names none: %s", (id) => {
    expect(refuseUnlessShownAccount(naming(), id)).toBeNull();
  });
});

describe("refuseOtherAccount", () => {
  it("does not take a request that names none", () => {
    expect(refuseOtherAccount(naming(), "oak")?.status).toBe(409);
  });
});
