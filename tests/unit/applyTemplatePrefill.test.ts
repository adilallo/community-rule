import { describe, expect, it } from "vitest";
import {
  buildAppliedTemplateCreateFlowState,
  buildCoreValuesPrefillFromTemplateBody,
  buildTemplateCustomizePrefill,
  communityAnswersFromState,
  templatePresetDetailsFromPrefill,
} from "../../lib/create/applyTemplatePrefill";
import { methodSectionsPinsForHydratedSelections } from "../../lib/create/publishedDocumentToCreateFlowState";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import templateChipsFile from "../../data/templates/templateChips.json";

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
      selectedMembershipMethodIds: ["vouching"],
      selectedDecisionApproachIds: ["consensus-decision-making"],
      selectedConflictManagementIds: ["restorative-justice"],
    });
  });

  it("selects today's card for a title from before it was renamed or moved", () => {
    expect(
      buildTemplateCustomizePrefill({
        sections: [
          {
            categoryName: "Communication",
            entries: [{ title: "Slack" }],
          },
          {
            categoryName: "Decision-making",
            entries: [
              { title: "Sociocracy" },
              { title: "Collaborative Platforms" },
            ],
          },
        ],
      }),
    ).toEqual({
      selectedCommunicationMethodIds: ["slack", "loomio"],
      selectedDecisionApproachIds: ["consent-sociocracy"],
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

  it("keeps Leadership's place and words when a template body names it", () => {
    const [retired] = coreValuesMessages.retiredValues;
    const state = buildAppliedTemplateCreateFlowState({
      slug: "not-a-known-template",
      body: {
        sections: [
          {
            categoryName: "Values",
            entries: ["Localism", "Leadership", "Labor rights"].map(
              (title) => ({ title, body: "" }),
            ),
          },
        ],
      },
      mode: "customize",
      identity: { title: "Garden coop" },
    });
    expect(state.selectedCoreValueIds).toEqual([
      coreValuePresetId("Labor rights"),
      retired.id,
      coreValuePresetId("Localism"),
    ]);

    const finished = buildPublishPayload(state);
    if (!finished.ok) throw new Error("This Rule must finish");
    const values = finished.document.coreValues as Array<{
      label: string;
      meaning: string;
      signals: string;
    }>;
    expect(values.map(({ label }) => label)).toEqual([
      "Labor rights",
      "Leadership",
      "Localism",
    ]);
    expect(values[1]).toMatchObject({
      meaning: retired.meaning,
      signals: retired.signals,
    });
  });

  it("does not offer Leadership when a template body leaves it out", () => {
    const { coreValuesChipsSnapshot } = buildTemplateCustomizePrefill({
      sections: [
        { categoryName: "Values", entries: [{ title: "Localism", body: "" }] },
      ],
    });
    expect(coreValuesChipsSnapshot).toHaveLength(
      coreValuesMessages.values.length,
    );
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
        selectedCommunitySizeIds: ["sixteenToFifty"],
        setupTraits: { employer: true },
      },
    });
    expect(seeded.selectedOrganizationTypeIds).toEqual(["housing"]);
    expect(seeded.selectedMaturityIds).toEqual(["forming"]);
    expect(seeded.selectedCommunitySizeIds).toEqual(["sixteenToFifty"]);
    expect(seeded.setupTraits).toEqual({ employer: true });
  });

  it("keeps the people to invite and the message to them", () => {
    const answers = {
      stakeholderEmails: ["rosa@example.org"],
      inviteMessage: "We meet Sunday.",
    };
    expect(
      buildAppliedTemplateCreateFlowState({
        slug: "mutual-aid-mondays",
        body: { sections: [] },
        mode: "customize",
        identity: communityAnswersFromState(answers),
      }),
    ).toMatchObject(answers);
  });

  it("starts as a business or a nonprofit when an edited Rule held both", () => {
    expect(
      communityAnswersFromState({
        editingPublishedRuleId: "rule-1",
        selectedOrganizationTypeIds: ["nonprofit", "forProfit"],
      }).selectedOrganizationTypeIds,
    ).toEqual(["nonprofit"]);
  });
});

describe("decision scopes of a template draft", () => {
  const slugs = Object.keys(templateChipsFile.templates);

  function templateDraft(slug: string) {
    return buildAppliedTemplateCreateFlowState({
      slug,
      body: { sections: [] },
      mode: "useWithoutChanges",
      identity: { title: "Oak Park Commons" },
    });
  }

  function publishedScopes(state: ReturnType<typeof templateDraft>) {
    const published = buildPublishPayload(state);
    if (published.ok === false) throw new Error(published.error);
    const section = parsePublishedDocumentForCommunityRuleDisplay(
      published.document,
    ).find((s) => s.categoryName === "Decision-making");
    return Object.fromEntries(
      (section?.entries ?? []).map((entry) => [
        entry.title,
        entry.blocks?.find((block) => block.label === "Applicable scope")
          ?.body ?? "",
      ]),
    );
  }

  it.each(slugs)("%s shows the scopes its finished Rule prints", (slug) => {
    const state = templateDraft(slug);
    const printed = publishedScopes(state);
    for (const id of state.selectedDecisionApproachIds ?? []) {
      const label = decisionApproachesMessages.methods.find(
        (method) => method.id === id,
      )?.label;
      expect(
        state.decisionApproachDetailsById?.[id]?.selectedApplicableScope.join(
          "\n",
        ),
        `${slug} / ${label}`,
      ).toBe(printed[label ?? ""]);
    }
  });

  it("names the Consensus template's decisions", () => {
    const details =
      templateDraft("consensus").decisionApproachDetailsById ?? {};
    const scopes = Object.fromEntries(
      Object.entries(details).map(([id, entry]) => [
        id,
        entry.selectedApplicableScope,
      ]),
    );
    expect(scopes).toMatchObject({
      "when-to-ask-the-group": ["When to ask first", "Small spending"],
      "consensus-decision-making": [
        "Our purpose and values",
        "Who can be a member",
        "Changing this Rule",
      ],
      "modified-consensus": ["Big decisions", "Policies"],
    });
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
