import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import type { RuleStakeholderListItem } from "../../lib/create/api";
import {
  listAfterReading,
  readInviteList,
  takenOffInviteList,
} from "../../lib/create/inviteList";

const row = (
  email: string,
  status: RuleStakeholderListItem["status"],
): RuleStakeholderListItem => ({
  id: `row-${email}`,
  email,
  invitedAt: "2026-12-20T10:00:00.000Z",
  acceptedAt: null,
  status,
});

describe("takenOffInviteList", () => {
  const inviteAttempt = {
    emails: ["ana@example.org", "sam@example.org"],
    newRule: true,
    sent: ["sam@example.org"],
  };

  it("names people an earlier send tried who are not on the list", () => {
    expect(
      takenOffInviteList({
        stakeholderEmails: ["Ana@example.org", "new@example.org"],
        failedInviteEmails: ["ana@example.org", "kim@example.org"],
        inviteAttempt,
      }),
    ).toEqual(["sam@example.org", "kim@example.org"]);
  });

  it("names nobody before a send, or while everyone is still listed", () => {
    expect(takenOffInviteList({})).toEqual([]);
    expect(
      takenOffInviteList({
        stakeholderEmails: inviteAttempt.emails,
        inviteAttempt,
      }),
    ).toEqual([]);
  });
});

describe("readInviteList", () => {
  it("has everyone wait before the first send, without the owner", () => {
    expect(
      readInviteList(
        { stakeholderEmails: ["Ana@example.org", "maya@example.org"] },
        "maya@example.org",
      ),
    ).toEqual({ waiting: ["ana@example.org"], notSent: [], sent: [] });
  });

  it("tells apart who has their mail, who does not and who is new", () => {
    expect(
      readInviteList({
        stakeholderEmails: ["new@example.org", "ana@example.org", "sam@example.org"],
        failedInviteEmails: ["ana@example.org"],
        inviteAttempt: {
          emails: ["ana@example.org", "sam@example.org"],
          newRule: true,
          sent: ["sam@example.org"],
        },
      }),
    ).toEqual({
      waiting: ["new@example.org"],
      notSent: ["ana@example.org"],
      sent: ["sam@example.org"],
    });
  });

  it("forgets people who were taken off the list", () => {
    expect(
      readInviteList({
        stakeholderEmails: [],
        failedInviteEmails: ["ana@example.org"],
        inviteAttempt: {
          emails: ["ana@example.org", "sam@example.org"],
          newRule: true,
          sent: ["sam@example.org"],
        },
      }),
    ).toEqual({ waiting: [], notSent: [], sent: [] });
  });

  it("trusts a failed mail over an older answer that it was sent", () => {
    expect(
      readInviteList({
        stakeholderEmails: ["ana@example.org"],
        failedInviteEmails: ["ana@example.org"],
        inviteAttempt: {
          emails: ["ana@example.org"],
          newRule: false,
          sent: ["ana@example.org"],
        },
      }).sent,
    ).toEqual([]);
  });
});

describe("listAfterReading", () => {
  it("changes nothing when the server knows nobody on the list", () => {
    const state: CreateFlowState = { stakeholderEmails: ["ana@example.org"] };
    expect(listAfterReading(state, [])).toBeNull();
    expect(
      listAfterReading(state, [
        row("sam@example.org", "pending"),
        row("rosa@example.org", "accepted"),
      ]),
    ).toBeNull();
  });

  it("takes people off who have their mail, and off the attempt", () => {
    expect(
      listAfterReading(
        {
          stakeholderEmails: ["ana@example.org", "sam@example.org"],
          failedInviteEmails: ["ana@example.org"],
          inviteAttempt: {
            emails: ["ana@example.org", "sam@example.org"],
            newRule: true,
          },
        },
        [row("Sam@example.org", "pending"), row("ana@example.org", "unsent")],
      ),
    ).toEqual({
      stakeholderEmails: ["ana@example.org"],
      failedInviteEmails: ["ana@example.org"],
      inviteAttempt: { emails: ["ana@example.org"], newRule: true },
    });
  });

  it("puts people on the list whose mail did not go out", () => {
    expect(
      listAfterReading({ stakeholderEmails: ["new@example.org"] }, [
        row("ana@example.org", "unsent"),
      ]),
    ).toEqual({
      stakeholderEmails: ["new@example.org", "ana@example.org"],
      failedInviteEmails: ["ana@example.org"],
      inviteAttempt: { emails: ["ana@example.org"], newRule: false },
    });
  });

  it("leaves someone on the list whose mail is on its way", () => {
    expect(
      listAfterReading({ stakeholderEmails: ["ana@example.org"] }, [
        row("ana@example.org", "sending"),
      ]),
    ).toBeNull();
  });

  it("says nothing new on the second reading", () => {
    const rows = [
      row("ana@example.org", "unsent"),
      row("sam@example.org", "pending"),
    ];
    const state = { stakeholderEmails: ["sam@example.org"] };
    const next = { ...state, ...listAfterReading(state, rows) };
    expect(listAfterReading(next, rows)).toBeNull();
  });
});
