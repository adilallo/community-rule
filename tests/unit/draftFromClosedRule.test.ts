import { afterEach, describe, expect, it, vi } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  draftFromClosedRule,
  findLostFiles,
} from "../../lib/create/draftFromClosedRule";

const LOGO = "/api/uploads/11111111-1111-4111-8111-111111111111";
const FILE = "/api/uploads/22222222-2222-4222-8222-222222222222";
const KEPT_FILE = "/api/uploads/33333333-3333-4333-8333-333333333333";

const edit: CreateFlowState = {
  title: "Fern Street Farm",
  editingPublishedRuleId: "rule-1",
  inviteAttempt: { emails: ["ada@example.org"], newRule: true },
  failedInviteEmails: ["ada@example.org"],
  communityAvatarUrl: LOGO,
  communityAvatarFileName: "fern.png",
  customMethodCardFieldBlocksById: {
    "own-1": [
      {
        kind: "upload",
        id: "b1",
        blockTitle: "Map",
        assetUrl: FILE,
        fileName: "map.pdf",
      },
      {
        kind: "upload",
        id: "b2",
        blockTitle: "Plan",
        assetUrl: KEPT_FILE,
        fileName: "plan.pdf",
      },
    ],
  },
} as CreateFlowState;

describe("changes to a Rule that is gone", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("finds only the files the server says are gone", async () => {
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        asked.push(url);
        if (url === LOGO) return new Response(null, { status: 404 });
        if (url === FILE) return new Response(null, { status: 503 });
        throw new TypeError("offline");
      }),
    );
    expect([...(await findLostFiles(edit))]).toEqual([LOGO]);
    expect(asked.sort()).toEqual([LOGO, FILE, KEPT_FILE].sort());
  });

  it("counts the files of a Rule that can still be read as lost, but not those added since", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 200 })),
    );
    const ruleDocument = {
      communityAvatarUrl: LOGO,
      sections: [
        { entries: [{ blocks: [{ kind: "upload", assetUrl: FILE }] }] },
      ],
    };
    expect([...(await findLostFiles(edit, ruleDocument))].sort()).toEqual(
      [LOGO, FILE].sort(),
    );
    expect([...(await findLostFiles(edit))]).toEqual([]);
  });

  it("asks for nothing outside the site's own uploads", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await findLostFiles({
      communityAvatarUrl: "https://example.org/api/uploads/x.png",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the changes, and takes away the Rule's id, its invitations and its lost files", () => {
    const draft = draftFromClosedRule(edit, new Set([LOGO, FILE]));
    expect(draft.title).toBe("Fern Street Farm");
    for (const key of [
      "editingPublishedRuleId",
      "inviteAttempt",
      "failedInviteEmails",
      "communityAvatarUrl",
      "communityAvatarFileName",
    ]) {
      expect(draft).not.toHaveProperty(key);
    }
    const [map, plan] = draft.customMethodCardFieldBlocksById!["own-1"];
    expect(map).toEqual({ kind: "upload", id: "b1", blockTitle: "Map" });
    expect(plan).toMatchObject({ assetUrl: KEPT_FILE, fileName: "plan.pdf" });
    // The page's own state is left as it was.
    expect(edit.communityAvatarUrl).toBe(LOGO);
  });

  it("leaves files that still open", () => {
    const draft = draftFromClosedRule(edit, new Set());
    expect(draft.communityAvatarUrl).toBe(LOGO);
    expect(draft.customMethodCardFieldBlocksById).toBe(
      edit.customMethodCardFieldBlocksById,
    );
  });
});
