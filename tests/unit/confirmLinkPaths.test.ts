import { describe, expect, it } from "vitest";
import {
  emailChangeConfirmPath,
  emailChangeFailurePath,
  emailChangeVerifyPath,
  inviteConfirmPath,
  inviteVerifyPath,
  magicLinkConfirmPath,
  magicLinkVerifyPath,
  stakeholderWrongAccountLoginPath,
} from "../../lib/create/confirmLinkPaths";

describe("confirmLinkPaths", () => {
  it("encodes tokens on confirm and verify URLs", () => {
    expect(magicLinkConfirmPath("a+b")).toBe("/login/confirm?token=a%2Bb");
    expect(magicLinkVerifyPath("a+b")).toBe(
      "/api/auth/magic-link/verify?token=a%2Bb",
    );
    expect(emailChangeConfirmPath("a+b")).toBe(
      "/email-change/confirm?token=a%2Bb",
    );
    expect(emailChangeVerifyPath("a+b")).toBe(
      "/api/user/email-change/verify?token=a%2Bb",
    );
  });

  it("keeps copy=1 on invitation confirm and verify URLs", () => {
    expect(inviteConfirmPath("abc1234567", { copy: true })).toBe(
      "/invite/confirm?token=abc1234567&copy=1",
    );
    expect(inviteVerifyPath("abc1234567", { copy: true })).toBe(
      "/api/invites/rule-stakeholder/verify?token=abc1234567&copy=1",
    );
  });

  it("keeps the invite on login so log out can open it again", () => {
    expect(
      stakeholderWrongAccountLoginPath({
        token: "a+b",
        invitedEmail: "a@example.com",
        signedInEmail: "b@example.com",
        copy: true,
      }),
    ).toBe(
      "/login?error=stakeholder_wrong_account&invited=a%40example.com&signedIn=b%40example.com&next=%2Finvite%2Fconfirm%3Ftoken%3Da%252Bb%26copy%3D1",
    );
  });

  it("sends a failed email change to a page that shows the message", () => {
    expect(emailChangeFailurePath("taken", { isLoggedIn: true })).toBe(
      "/profile?error=email_change_taken",
    );
    expect(emailChangeFailurePath("taken", { isLoggedIn: false })).toBe(
      "/email-change/confirm?error=email_change_taken",
    );
  });
});
