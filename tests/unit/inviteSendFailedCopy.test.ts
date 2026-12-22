import { describe, expect, it } from "vitest";
import {
  formatInviteAddressList,
  formatInviteSendFailedCopy,
} from "../../lib/create/inviteSendFailedCopy";
import messages from "../../messages/en/index";

const copy = messages.create.reviewAndComplete.confirmStakeholders;

describe("invite send-failed copy", () => {
  it("names two addresses in the alert", () => {
    expect(formatInviteAddressList(["a@x.test", "b@x.test"])).toBe(
      "a@x.test and b@x.test",
    );
    const formatted = formatInviteSendFailedCopy(
      ["a@x.test", "b@x.test"],
      copy,
    );
    expect(formatted.title).toBe("Two invitations did not send");
    expect(formatted.description).toBe(
      "Check a@x.test and b@x.test and send again.",
    );
  });
});
