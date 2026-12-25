import { describe, expect, it } from "vitest";
import {
  formatInviteCountWord,
  invitedPeople,
  isInviteEmail,
  parseInvitePaste,
} from "../../lib/create/parseInviteEmails";
import { postRuleStakeholderBodySchema } from "../../lib/server/validation/createFlowSchemas";

describe("parseInviteEmails", () => {
  it("splits comma, semicolon, tab, line and space lists", () => {
    expect(
      parseInvitePaste(
        "rosa@example.org, dev@example.org; sam@example.org\nlee@example.org\tana@example.org jo@example.org",
        [],
        300,
      ),
    ).toEqual({
      added: [
        "rosa@example.org",
        "dev@example.org",
        "sam@example.org",
        "lee@example.org",
        "ana@example.org",
        "jo@example.org",
      ],
      invalid: [],
      overLimit: [],
      skippedDuplicate: 0,
    });
  });

  it("takes the address out of a mail program's name and brackets", () => {
    expect(
      parseInvitePaste(
        'Ana Test <Ana@example.org>, "Smith, Jo" <jo@example.org>; <dev@example.org>\nRosa <rosa@example.org> Lee <lee@example.org>',
        [],
        300,
      ),
    ).toMatchObject({
      added: [
        "ana@example.org",
        "jo@example.org",
        "dev@example.org",
        "rosa@example.org",
        "lee@example.org",
      ],
      invalid: [],
    });
  });

  it("keeps an address with a space whole instead of adding a part of it", () => {
    expect(
      parseInvitePaste(
        "jo smith@example.org, Ana <ana@example>, rosa@example.org",
        [],
        300,
      ),
    ).toMatchObject({
      added: ["rosa@example.org"],
      invalid: ["jo smith@example.org", "Ana <ana@example>"],
    });
  });

  it.each([
    "onerror=alert(1)>@example.org",
    "🙂@example.org",
    "jo@example",
    "a..b@example.org",
    `${"a".repeat(320)}@example.org`,
  ])("refuses %s", (address) => {
    expect(isInviteEmail(address)).toBe(false);
    expect(parseInvitePaste(address, [], 300)).toMatchObject({
      added: [],
      invalid: [address],
    });
  });

  it("accepts exactly the addresses the server accepts", () => {
    for (const address of [
      "ana+share@example.org",
      "o'neil@example.org",
      "ANA@Example.org",
      "josé@example.org",
      "a@b.c",
      "jo@example.org.",
      "not an address",
    ]) {
      const { success } = postRuleStakeholderBodySchema.safeParse({
        email: address,
      });
      expect([address, isInviteEmail(address)]).toEqual([address, success]);
    }
  });

  it("stays quick on a long line that is almost a list of names", () => {
    const started = performance.now();
    parseInvitePaste(`${"Ana <ana@example.org>  ".repeat(2000)}<`, [], 300);
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("adds valid addresses and leaves invalid tokens in the remainder", () => {
    const result = parseInvitePaste(
      "rosa@example.org, jo@example, sam@example.org",
      ["maya@example.org"],
      30,
    );
    expect(result.added).toEqual(["rosa@example.org", "sam@example.org"]);
    expect(result.invalid).toEqual(["jo@example"]);
  });

  it("skips duplicates already on the list", () => {
    const result = parseInvitePaste(
      "maya@example.org, rosa@example.org",
      ["maya@example.org"],
      30,
    );
    expect(result.added).toEqual(["rosa@example.org"]);
    expect(result.skippedDuplicate).toBe(1);
  });

  it("keeps good addresses past the limit apart from bad ones", () => {
    const result = parseInvitePaste(
      "ana@example.org, bo@example.org, cy@example.org, jo@example, ana@example.org",
      [],
      2,
    );
    expect(result).toEqual({
      added: ["ana@example.org", "bo@example.org"],
      invalid: ["jo@example"],
      overLimit: ["cy@example.org"],
      skippedDuplicate: 1,
    });
  });

  it("counts each good address once, and never the owner", () => {
    expect(
      invitedPeople(
        [
          " Ana@example.org ",
          "ana@example.org",
          "<dev@example.org>",
          "",
          "maya@example.org",
        ],
        "Maya@example.org",
      ),
    ).toEqual(["ana@example.org"]);
    expect(invitedPeople(undefined)).toEqual([]);
  });

  it("gives refused addresses and the owner none of the places", () => {
    expect(
      parseInvitePaste(
        "bo@example.org, maya@example.org, cy@example.org",
        ["ana@example.org", "<dev@example.org>", "maya@example.org"],
        2,
        "maya@example.org",
      ),
    ).toEqual({
      added: ["bo@example.org"],
      invalid: [],
      overLimit: ["cy@example.org"],
      skippedDuplicate: 1,
    });
  });

  it("uses words for counts through ten", () => {
    expect(formatInviteCountWord(5)).toBe("five");
    expect(formatInviteCountWord(11)).toBe("11");
  });
});
