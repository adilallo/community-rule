import { describe, expect, it } from "vitest";
import {
  buildAppliedTemplateCreateFlowState,
  buildCoreValuesPrefillFromTemplateBody,
  buildTemplateCustomizePrefill,
  templatePresetDetailsFromPrefill,
} from "../../lib/create/applyTemplatePrefill";
import { methodSectionsPinsForHydratedSelections } from "../../lib/create/publishedDocumentToCreateFlowState";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";

function coreValuePresetId(label: string): string {
  const values = coreValuesMessages.values as Array<{ id: string; label: string }>;
  const row = values.find(
    (value) => value.label.toLowerCase() === label.toLowerCase(),
  );
  if (!row) throw new Error(`No core value named ${label}`);
  return row.id;
}

describe("buildTemplateCustomizePrefill", () => {
  it("returns an empty object for malformed bodies", () => {
    expect(buildTemplateCustomizePrefill(null)).toEqual({});
    expect(buildTemplateCustomizePrefill({})).toEqual({});
    expect(buildTemplateCustomizePrefill({ sections: "nope" })).toEqual({});
  });

  it("maps communication / membership / decisions / conflict titles to method-id slugs", () => {
    const body = {
      sections: [
        {
          categoryName: "Communication",
          entries: [
            { title: "In-Person Meetings", body: "x" },
            { title: "Loomio", body: "y" },
          ],
        },
        {
          categoryName: "Membership",
          entries: [{ title: "Peer Sponsorship", body: "m" }],
        },
        {
          categoryName: "Decision-making",
          entries: [{ title: "Consensus Decision-Making", body: "d" }],
        },
        {
          categoryName: "Conflict management",
          entries: [{ title: "Restorative Justice", body: "c" }],
        },
      ],
    };
    expect(buildTemplateCustomizePrefill(body)).toEqual({
      selectedCommunicationMethodIds: ["in-person-meetings", "loomio"],
      selectedMembershipMethodIds: ["peer-sponsorship"],
      selectedDecisionApproachIds: ["consensus-decision-making"],
      selectedConflictManagementIds: ["restorative-justice"],
    });
  });

  it("matches template Values against the preset list and marks them selected", () => {
    const body = {
      sections: [
        {
          categoryName: "Values",
          entries: [
            { title: "Consensus", body: "" },
            { title: "Community Care", body: "" },
          ],
        },
      ],
    };
    const prefill = buildTemplateCustomizePrefill(body);
    const selected = prefill.selectedCoreValueIds ?? [];
    expect(selected).toContain(coreValuePresetId("Consensus"));
    expect(selected).toContain(coreValuePresetId("Community Care"));

    const snapshot = prefill.coreValuesChipsSnapshot ?? [];
    const selectedRows = snapshot.filter((r) => r.state === "selected");
    expect(selectedRows.map((r) => r.label).sort()).toEqual([
      "Community care",
      "Consensus",
    ]);
    // Unmatched presets should still appear, as unselected, so the screen
    // renders the full chip list (the select screen reads the snapshot as-is).
    expect(snapshot.length).toBeGreaterThan(selectedRows.length);
  });

  it("preserves bespoke template values as custom chip rows", () => {
    const body = {
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Very Bespoke Thing", body: "" }],
        },
      ],
    };
    const prefill = buildTemplateCustomizePrefill(body);
    const custom = (prefill.coreValuesChipsSnapshot ?? []).find(
      (r) => r.label === "Very Bespoke Thing",
    );
    expect(custom).toBeDefined();
    expect(custom?.state).toBe("selected");
    expect(prefill.selectedCoreValueIds).toContain(custom?.id);
  });

  it("ignores unknown category names", () => {
    const prefill = buildTemplateCustomizePrefill({
      sections: [
        { categoryName: "Mystery", entries: [{ title: "What", body: "" }] },
      ],
    });
    expect(prefill).toEqual({});
  });
});

describe("buildCoreValuesPrefillFromTemplateBody", () => {
  it("returns {} for malformed bodies", () => {
    expect(buildCoreValuesPrefillFromTemplateBody(null)).toEqual({});
    expect(buildCoreValuesPrefillFromTemplateBody({})).toEqual({});
    expect(
      buildCoreValuesPrefillFromTemplateBody({ sections: "nope" }),
    ).toEqual({});
  });

  it("returns {} when the body has no Values section", () => {
    expect(
      buildCoreValuesPrefillFromTemplateBody({
        sections: [
          { categoryName: "Communication", entries: [{ title: "Signal" }] },
        ],
      }),
    ).toEqual({});
  });

  it("seeds the snapshot + selected ids from the Values section only", () => {
    const prefill = buildCoreValuesPrefillFromTemplateBody({
      sections: [
        {
          categoryName: "Values",
          entries: [
            { title: "Consensus", body: "" },
            { title: "Community Care", body: "" },
          ],
        },
        {
          categoryName: "Communication",
          entries: [{ title: "Signal", body: "" }],
        },
      ],
    });
    const selected = prefill.selectedCoreValueIds ?? [];
    expect(selected).toContain(coreValuePresetId("Consensus"));
    expect(selected).toContain(coreValuePresetId("Community Care"));
    // Methods should not be touched by the values-only helper.
    expect(prefill.selectedCommunicationMethodIds).toBeUndefined();
  });
});

describe("buildTemplateCustomizePrefill + method card pins", () => {
  it("derives compact-deck pins for each non-empty method facet prefill", () => {
    const body = {
      sections: [
        {
          categoryName: "Communication",
          entries: [{ title: "In-Person Meetings", body: "x" }],
        },
        {
          categoryName: "Membership",
          entries: [{ title: "Peer Sponsorship", body: "m" }],
        },
        {
          categoryName: "Decision-making",
          entries: [{ title: "Consensus Decision-Making", body: "d" }],
        },
        {
          categoryName: "Conflict management",
          entries: [{ title: "Restorative Justice", body: "c" }],
        },
      ],
    };
    const prefill = buildTemplateCustomizePrefill(body);
    expect(methodSectionsPinsForHydratedSelections(prefill)).toEqual({
      communication: true,
      membership: true,
      decisionApproaches: true,
      conflictManagement: true,
    });
  });

  it("does not set pins when template supplies values only", () => {
    const prefill = buildTemplateCustomizePrefill({
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Consensus", body: "" }],
        },
      ],
    });
    expect(methodSectionsPinsForHydratedSelections(prefill)).toEqual({});
  });
});

describe("buildTemplateCustomizePrefill from templateChips.json", () => {
  it("prefers chip ids for a known slug over body titles", () => {
    const prefill = buildTemplateCustomizePrefill(
      {
        sections: [
          {
            categoryName: "Communication",
            entries: [{ title: "Signal" }],
          },
        ],
      },
      "consensus",
    );
    expect(prefill.selectedCommunicationMethodIds).toEqual([
      "how-we-run-meetings",
      "in-person-meetings",
      "loomio",
    ]);
    expect(prefill.selectedCoreValueIds).toEqual([
      "consensus",
      "community-care",
      "horizontalism",
    ]);
  });
});

describe("buildAppliedTemplateCreateFlowState", () => {
  it("starts from the template and drops leftover draft identity", () => {
    const seeded = buildAppliedTemplateCreateFlowState({
      slug: "mutual-aid-mondays",
      body: {
        sections: [
          {
            categoryName: "Communication",
            entries: [{ title: "Signal" }],
          },
        ],
      },
      mode: "useWithoutChanges",
    });
    expect(seeded.title).toBeUndefined();
    expect(seeded.communityAvatarUrl).toBeUndefined();
    expect(seeded.communityContext).toBeUndefined();
    expect(seeded.setupTraits).toBeUndefined();
    expect(seeded.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(seeded.pendingTemplateAction).toEqual({
      slug: "mutual-aid-mondays",
      mode: "useWithoutChanges",
    });
  });

  it("keeps an in-flow photo when identity includes it", () => {
    const seeded = buildAppliedTemplateCreateFlowState({
      slug: "mutual-aid-mondays",
      body: {
        sections: [
          {
            categoryName: "Communication",
            entries: [{ title: "Signal" }],
          },
        ],
      },
      mode: "useWithoutChanges",
      identity: {
        title: "Neighborhood",
        communityAvatarUrl: "  /api/uploads/logo  ",
      },
      fromCreateFlow: true,
    });
    expect(seeded.title).toBe("Neighborhood");
    expect(seeded.communityAvatarUrl).toBe("/api/uploads/logo");
    expect(seeded.templateReviewEntryFromCreateFlow).toBe(true);
  });

  it("keeps in-flow setup answers when identity includes them", () => {
    const seeded = buildAppliedTemplateCreateFlowState({
      slug: "mutual-aid-mondays",
      body: {
        sections: [
          {
            categoryName: "Communication",
            entries: [{ title: "Signal" }],
          },
        ],
      },
      mode: "useWithoutChanges",
      identity: {
        title: "Neighborhood",
        selectedOrganizationTypeIds: ["housing"],
        selectedMaturityIds: ["forming"],
        selectedCommunitySizeIds: ["thirteenToOneHundred"],
        setupTraits: { employer: true },
      },
    });
    expect(seeded.selectedOrganizationTypeIds).toEqual(["housing"]);
    expect(seeded.selectedMaturityIds).toEqual(["forming"]);
    expect(seeded.selectedCommunitySizeIds).toEqual(["thirteenToOneHundred"]);
    expect(seeded.setupTraits).toEqual({ employer: true });
  });
});

describe("templatePresetDetailsFromPrefill", () => {
  it("fills catalog copy for each prefilled chip", () => {
    const details = templatePresetDetailsFromPrefill({
      selectedCommunicationMethodIds: ["in-person-meetings"],
      selectedCoreValueIds: ["consensus"],
    });
    expect(
      details.communicationMethodDetailsById?.["in-person-meetings"]
        ?.corePrinciple,
    ).not.toBe("");
    expect(
      details.coreValueDetailsByChipId?.consensus?.meaning,
    ).not.toBe("");
  });
});
