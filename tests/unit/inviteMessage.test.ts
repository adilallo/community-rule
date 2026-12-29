import { describe, expect, it } from "vitest";
import {
  INVITE_MESSAGE_DRAFT_MAX,
  INVITE_MESSAGE_MAX,
  inviteMessageIsTooLong,
  tidyInviteMessage,
} from "../../lib/create/inviteMessage";
import {
  createFlowStateSchema,
  postRuleStakeholderBodySchema,
  publishRuleBodySchema,
} from "../../lib/server/validation/createFlowSchemas";

describe("tidyInviteMessage", () => {
  it.each([[undefined], [null], [7], [["a"]], [{}], [" \r\n\t "]])(
    "reads %j as no message",
    (value) => expect(tidyInviteMessage(value)).toBe(""),
  );

  it("keeps the line breaks and drops characters that act on the text around them", () => {
    expect(
      tidyInviteMessage(
        " One\r\nTwo\rThree\u2028Four\n\nFive\tsix\u0000\u001b \u202eback\u202c 🌱 ",
      ),
    ).toBe("One\nTwo\nThree\nFour\n\nFive six back 🌱");
  });
});

describe("the 500 characters of a message", () => {
  it.each([
    ["500 letters", "a".repeat(INVITE_MESSAGE_MAX), false],
    ["501 letters", "a".repeat(INVITE_MESSAGE_MAX + 1), true],
    ["500 emoji", "🌱".repeat(INVITE_MESSAGE_MAX), false],
    [
      "spaces around 500 letters",
      ` ${"a".repeat(INVITE_MESSAGE_MAX)}\n`,
      false,
    ],
    ["250 Windows line breaks between letters", "a\r\n".repeat(250), false],
  ])(
    "count the same on the page and in both sends: %s",
    (_name, text, tooLong) => {
      expect(inviteMessageIsTooLong(text)).toBe(tooLong);
      expect(
        publishRuleBodySchema.safeParse({
          title: "T",
          document: {},
          inviteMessage: text,
        }).success,
      ).toBe(!tooLong);
      expect(
        postRuleStakeholderBodySchema.safeParse({
          email: "rosa@example.org",
          message: text,
        }).success,
      ).toBe(!tooLong);
    },
  );

  it("do not stop a draft, so that a long text is not lost", () => {
    const inviteMessage = "a".repeat(INVITE_MESSAGE_DRAFT_MAX);
    expect(createFlowStateSchema.parse({ inviteMessage })).toEqual({
      inviteMessage,
    });
  });
});

describe("a finished Rule sent to the server", () => {
  it("loses the words an older version stored for changes", () => {
    expect(
      publishRuleBodySchema.parse({
        title: "T",
        document: { sections: [], howToSuggestChanges: "Email Maya" },
      }).document,
    ).toEqual({ sections: [] });
  });
});
