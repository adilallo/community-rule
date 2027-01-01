import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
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

  it.each<[string, CreateFlowState]>([
    ["nothing else", {}],
    ["a leftover summary", { summary: "We mend bikes." }],
  ])(
    "keeps a description the account has only as summary beside an emptied box with %s",
    (_, rest) => {
      const merged = mergeIntoAccountDraft(
        { title: "Garden coop", summary: "We tend a shared garden." },
        { communityContext: "", ...rest },
      );
      expect(buildPublishPayload(merged)).toMatchObject({
        summary: "We tend a shared garden.",
      });
    },
  );

  it("keeps an emptied description empty when the account has none", () => {
    const merged = mergeIntoAccountDraft(
      { title: "Garden coop" },
      { communityContext: "", summary: "We mend bikes." },
    );
    expect(merged.communityContext).toBe("");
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

  it.each([
    ["forProfit", "nonprofit"],
    ["nonprofit", "forProfit"],
  ])("lets the page's %s rule out the saved %s", (here, saved) => {
    const merged = mergeIntoAccountDraft(
      {
        selectedOrganizationTypeIds: ["dao", saved, "collective"],
        communityStructureChipSnapshots: {
          otherOrganizationTypes: [
            row(saved, "selected"),
            row("collective", "selected"),
          ],
        },
      },
      { selectedOrganizationTypeIds: [here] },
    );
    expect(merged.selectedOrganizationTypeIds).toEqual([here, "collective"]);
    expect(
      merged.communityStructureChipSnapshots?.otherOrganizationTypes,
    ).toEqual([row(saved), row("collective", "selected")]);
  });

  it("leaves both kinds of a finished Rule that is edited", () => {
    const edit = {
      editingPublishedRuleId: "rule-1",
      selectedOrganizationTypeIds: ["forProfit", "nonprofit"],
    };
    expect(mergeIntoAccountDraft(edit, { title: "River" })).toMatchObject(edit);
  });

  it("holds joined lists to what the server accepts, the new picks first", () => {
    const values = (name: string, count: number) =>
      Array.from({ length: count }, (_, i) => `${name}${i}`);
    const people = (name: string, count: number) =>
      values(name, count).map((value) => `${value}@example.org`);
    const merged = mergeIntoAccountDraft(
      {
        selectedCoreValueIds: values("a", MAX_SELECTED_CORE_VALUES),
        stakeholderEmails: people("a", MAX_STAKEHOLDER_EMAILS),
        coreValuesChipsSnapshot: [
          row("a0", "selected"),
          row(`a${MAX_SELECTED_CORE_VALUES - 1}`, "selected"),
        ],
      },
      {
        selectedCoreValueIds: ["new"],
        stakeholderEmails: ["new@example.org"],
        coreValuesChipsSnapshot: [row("new", "selected")],
      },
    );
    expect(merged.selectedCoreValueIds).toHaveLength(MAX_SELECTED_CORE_VALUES);
    expect(merged.selectedCoreValueIds?.[0]).toBe("new");
    expect(merged.stakeholderEmails).toEqual([
      "new@example.org",
      ...people("a", MAX_STAKEHOLDER_EMAILS - 1),
    ]);
    expect(merged.coreValuesChipsSnapshot).toEqual([
      row("a0", "selected"),
      row(`a${MAX_SELECTED_CORE_VALUES - 1}`),
      row("new", "selected"),
    ]);
  });

  it("keeps every value of a list that is over the limit already", () => {
    const seven = Array.from(
      { length: MAX_SELECTED_CORE_VALUES + 1 },
      (_, i) => `v${i}`,
    );
    const copied: CreateFlowState = {
      selectedCoreValueIds: seven,
      coreValuesChipsSnapshot: seven.map((id) => row(id, "selected")),
      coreValueDetailsByChipId: Object.fromEntries(
        seven.map((id) => [id, { meaning: `About ${id}`, signals: "" }]),
      ),
    };
    for (const saved of [{}, account, copied]) {
      expect(mergeIntoAccountDraft(saved, copied)).toMatchObject({
        selectedCoreValueIds: seven,
        coreValuesChipsSnapshot: copied.coreValuesChipsSnapshot,
        coreValueDetailsByChipId: copied.coreValueDetailsByChipId,
      });
    }
    expect(
      mergeIntoAccountDraft(copied, { selectedCoreValueIds: ["v6"] })
        .selectedCoreValueIds,
    ).toEqual(["v6", ...seven.slice(0, 6)]);
  });

  it("drops nobody to invite for a refused address or the owner's own", () => {
    const people = Array.from({ length: 299 }, (_, i) => `p${i}@example.org`);
    const refused = Array.from({ length: 300 }, (_, i) => `<bad${i}>`);
    const merged = mergeIntoAccountDraft(
      { stakeholderEmails: [...people, "Last@example.org", "one@example.org"] },
      { stakeholderEmails: ["maya@example.org", ...refused] },
      "maya@example.org",
    );
    expect(merged.stakeholderEmails).toEqual([
      "maya@example.org",
      ...refused.slice(0, 299),
      ...people,
      "last@example.org",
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
