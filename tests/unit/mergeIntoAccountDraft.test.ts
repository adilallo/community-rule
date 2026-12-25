import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { MAX_SELECTED_CORE_VALUES } from "../../lib/create/coreValueChipFacet";
import { mergeIntoAccountDraft } from "../../lib/create/mergeIntoAccountDraft";
import { MAX_STAKEHOLDER_EMAILS } from "../../lib/create/stakeholderLimits";

const row = (id: string, state = "unselected", label = id) => ({
  id,
  label,
  state,
});

const account: CreateFlowState = {
  title: "Garden coop",
  communityContext: "We tend a shared garden.",
  communityLocation: "York",
  currentStep: "core-values",
  selectedCommunitySizeIds: ["two"],
  selectedMaturityIds: ["established"],
  selectedScaleIds: ["local"],
  selectedCoreValueIds: ["ecology"],
  setupTraits: { risky: true },
};

describe("mergeIntoAccountDraft", () => {
  it("keeps every saved answer when nothing was added", () => {
    expect(mergeIntoAccountDraft(account, {})).toEqual(account);
  });

  it("puts typed text on top, and reads an empty box as no answer", () => {
    expect(
      mergeIntoAccountDraft(account, {
        title: "River",
        communityLocation: " ",
      }),
    ).toEqual({ ...account, title: "River" });
  });

  it("replaces a single pick and adds to a list of picks", () => {
    expect(
      mergeIntoAccountDraft(account, {
        selectedCommunitySizeIds: ["one"],
        selectedMaturityIds: [],
        selectedScaleIds: ["global"],
        setupTraits: { risky: false, network: true },
      }),
    ).toMatchObject({
      selectedCommunitySizeIds: ["one"],
      selectedMaturityIds: ["established"],
      selectedScaleIds: ["global", "local"],
      setupTraits: { risky: true, network: true },
    });
  });

  it("never moves the save or the finish of one draft to another", () => {
    const own = { serverDraftRevision: "2026-01-02T00:00:00.000Z" };
    const page = {
      title: "River",
      serverDraftRevision: "2026-01-01T00:00:00.000Z",
      lastFinish: "abc",
    };
    expect(mergeIntoAccountDraft({ ...account, ...own }, page)).toEqual({
      ...account,
      ...own,
      title: "River",
    });
    expect(mergeIntoAccountDraft({}, page)).toEqual({ title: "River" });
  });

  it("stays on the step the person is on", () => {
    expect(
      mergeIntoAccountDraft(account, { currentStep: "community-size" })
        .currentStep,
    ).toBe("community-size");
  });

  it("keeps one main kind, with the other kinds of both", () => {
    const merged = mergeIntoAccountDraft(
      {
        selectedOrganizationTypeIds: ["coop", "club"],
        communityStructureChipSnapshots: {
          organizationTypes: [
            row("coop", "selected"),
            row("own", "unselected"),
          ],
          otherOrganizationTypes: [row("club", "selected"), row("union")],
        },
      },
      {
        selectedOrganizationTypeIds: ["mutualAid", "union"],
        communityStructureChipSnapshots: {
          organizationTypes: [row("coop"), row("mutualAid", "selected")],
          otherOrganizationTypes: [row("club"), row("union", "selected")],
        },
      },
    );
    expect(merged.selectedOrganizationTypeIds).toEqual([
      "mutualAid",
      "club",
      "union",
    ]);
    expect(merged.communityStructureChipSnapshots).toEqual({
      organizationTypes: [
        row("coop"),
        row("own"),
        row("mutualAid", "selected"),
      ],
      otherOrganizationTypes: [
        row("club", "selected"),
        row("union", "selected"),
      ],
    });
  });

  it("holds joined lists to what the server accepts, the new picks first", () => {
    const values = (name: string, count: number) =>
      Array.from({ length: count }, (_, i) => `${name}${i}`);
    const merged = mergeIntoAccountDraft(
      {
        selectedCoreValueIds: values("a", MAX_SELECTED_CORE_VALUES),
        stakeholderEmails: values("a", MAX_STAKEHOLDER_EMAILS),
        coreValuesChipsSnapshot: [
          row("a0", "selected"),
          row(`a${MAX_SELECTED_CORE_VALUES - 1}`, "selected"),
        ],
      },
      {
        selectedCoreValueIds: ["new"],
        stakeholderEmails: ["new"],
        coreValuesChipsSnapshot: [row("new", "selected")],
      },
    );
    expect(merged.selectedCoreValueIds).toHaveLength(MAX_SELECTED_CORE_VALUES);
    expect(merged.selectedCoreValueIds?.[0]).toBe("new");
    expect(merged.stakeholderEmails).toHaveLength(MAX_STAKEHOLDER_EMAILS);
    expect(merged.coreValuesChipsSnapshot).toEqual([
      row("a0", "selected"),
      row(`a${MAX_SELECTED_CORE_VALUES - 1}`),
      row("new", "selected"),
    ]);
  });

  it("takes a value's words from the page only when it was picked there", () => {
    const words = (meaning: string) => ({ meaning, signals: "" });
    expect(
      mergeIntoAccountDraft(
        {
          selectedCoreValueIds: ["ecology", "care"],
          coreValueDetailsByChipId: {
            ecology: words("saved"),
            care: words("saved"),
          },
        },
        {
          selectedCoreValueIds: ["care"],
          coreValueDetailsByChipId: {
            ecology: words("old"),
            care: words("new"),
          },
        },
      ).coreValueDetailsByChipId,
    ).toEqual({ ecology: words("saved"), care: words("new") });
  });

  it("does not show the old picture under a new picture's name", () => {
    expect(
      mergeIntoAccountDraft(
        {
          communityAvatarUrl: "/api/uploads/old",
          communityAvatarFileName: "old.png",
        },
        { communityAvatarFileName: "new.png" },
      ),
    ).toEqual({ communityAvatarFileName: "new.png" });
  });

  it("keeps fields it does not know", () => {
    expect(
      mergeIntoAccountDraft({ serverDraftRevision: "7" }, { title: "River" }),
    ).toEqual({ serverDraftRevision: "7", title: "River" });
  });
});
