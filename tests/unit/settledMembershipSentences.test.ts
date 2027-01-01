import { describe, expect, it } from "vitest";
import type {
  CreateFlowState,
  MembershipMethodDetailEntry,
} from "../../app/(app)/create/types";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { membershipPresetFor } from "../../lib/create/finalReviewChipPresets";
import { withoutLibraryWordingRecord } from "../../lib/create/finishedCardWording";
import { publishedRuleSaveIsEdit } from "../../lib/create/beginEditingPublishedRule";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  buildPrintableRuleHtmlDocument,
  exportStoredRuleAsMarkdown,
} from "../../lib/create/ruleExport";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import membership from "../../messages/en/create/customRule/membership.json";
import earlier from "../fixtures/earlierLibraryWords.json";

type Part = keyof MembershipMethodDetailEntry;
type Rule = {
  id: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
};

const RECORD = "membershipCardsWithLibrarySentences";
const origin = "https://communityrule.info";
const allIds = membership.methods.map(({ id }) => id);

/** Every open sentence in the library, with the agreement and part it stands in. */
const openSentences = membership.methods.flatMap((method) =>
  Object.entries(
    "finishedSentences" in method ? (method.finishedSentences ?? {}) : {},
  ).flatMap(([part, sentences]) =>
    sentences!.map((open) => ({ id: method.id, part: part as Part, ...open })),
  ),
);

/** A draft with these membership agreements, each with the library's own text. */
function draft(
  ids: string[],
  own: Record<string, Partial<MembershipMethodDetailEntry>> = {},
): CreateFlowState {
  return {
    title: "Fern Street Pantry",
    selectedMembershipMethodIds: ids,
    membershipMethodDetailsById: Object.fromEntries(
      ids.map((id) => [id, { ...membershipPresetFor(id), ...own[id] }]),
    ),
  } as CreateFlowState;
}

function published(state: CreateFlowState): Rule {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return JSON.parse(
    JSON.stringify({
      id: "rule-1",
      title: result.title,
      summary: result.summary ?? null,
      document: result.document,
    }),
  ) as Rule;
}

function printed(rule: Rule, id: string, part: Part): string {
  const { membership: rows } = rule.document.methodSelections as {
    membership: { id: string; sections: MembershipMethodDetailEntry }[];
  };
  return rows.find((row) => row.id === id)!.sections[part];
}

function openForEditing(rule: Rule): CreateFlowState {
  return createFlowStateFromPublishedRule(rule) as CreateFlowState;
}

function withMembership(state: CreateFlowState, ids: string[]) {
  const details = draft(ids).membershipMethodDetailsById;
  return {
    ...state,
    selectedMembershipMethodIds: ids,
    membershipMethodDetailsById: {
      ...details,
      ...state.membershipMethodDetailsById,
    },
  } as CreateFlowState;
}

const OPEN = "open-admission";
const LEVELS = "volunteers-and-core-members";
const VOTE = "members-approve-new-members";
const library = membershipPresetFor(OPEN).eligibility;
const [levelsSentence, votersSentence] = openSentences.filter(
  ({ id }) => id === OPEN,
);

describe("sentences that ask what else the Rule holds", () => {
  it("each stand once in its part after other text", () => {
    for (const { id, part, sentence, ruleHas } of openSentences) {
      const text = membershipPresetFor(id)[part];
      expect(text.split(` ${sentence}`), id).toHaveLength(2);
      expect(allIds, id).toEqual(expect.arrayContaining(ruleHas));
      expect(ruleHas, id).not.toContain(id);
    }
  });

  it("are all the sentences in the membership library that open that way", () => {
    const written = membership.methods.flatMap((method) =>
      Object.values(method.sections).flatMap(
        (text) => text.match(/If our Rule /g) ?? [],
      ),
    );
    expect(written).toHaveLength(openSentences.length);
  });

  it.each(
    openSentences.flatMap((open) =>
      open.ruleHas.map((other) => [open.id, other, open] as const),
    ),
  )("in %s say what is so when the Rule has %s", (id, other, open) => {
    const text = printed(published(draft([id, other])), id, open.part);
    if (open.finished) expect(text).toContain(` ${open.finished}`);
    if (open.otherwise) expect(text).not.toContain(open.otherwise);
    expect(text).not.toContain(open.sentence);
    expect(text).not.toMatch(/ {2}| $/);
  });

  it.each(openSentences.map((open) => [open.id, open] as const))(
    "in %s are left out, or say the other thing, without it",
    (id, open) => {
      const text = printed(published(draft([id])), id, open.part);
      expect(text).not.toContain("If our Rule");
      if (open.finished) expect(text).not.toContain(open.finished);
      if (open.otherwise) expect(text).toContain(` ${open.otherwise}`);
      expect(text).not.toMatch(/ {2}| $/);
    },
  );

  it("take an agreement the group wrote itself as not having it", () => {
    const state = {
      ...draft([OPEN]),
      selectedMembershipMethodIds: [OPEN, "our-own-levels"],
      customMethodCardMetaById: {
        "our-own-levels": { label: "Levels of membership", supportText: "" },
      },
    } as CreateFlowState;
    expect(printed(published(state), OPEN, "eligibility")).not.toContain(
      levelsSentence.finished,
    );
  });

  it("read the same on the page, in print, in the PDF and in Markdown", () => {
    const rule = published(draft([OPEN, LEVELS]));
    const outputs = {
      page: JSON.stringify(
        parsePublishedDocumentForCommunityRuleDisplay(rule.document),
      ),
      markdown: exportStoredRuleAsMarkdown(rule, origin),
      print: buildPrintableRuleHtmlDocument(rule, origin),
      pdf: JSON.stringify(buildRuleExportDocument(rule, origin)),
    };
    for (const [name, text] of Object.entries(outputs)) {
      expect(text, name).toContain(levelsSentence.finished);
      expect(text, name).not.toContain("If our Rule");
      expect(text, name).not.toContain(RECORD);
    }
  });
});

describe("a part the group changed", () => {
  it.each([
    ["one character", `${library.slice(0, -1)}!`],
    ["a space at the end", `${library} `],
    ["only the open sentence", levelsSentence.sentence],
  ])("prints as written with %s", (_name, eligibility) => {
    const rule = published(draft([OPEN, LEVELS], { [OPEN]: { eligibility } }));
    expect(printed(rule, OPEN, "eligibility")).toBe(eligibility);
    expect(rule.document[RECORD]).toEqual([LEVELS]);
    expect(
      openForEditing(rule).membershipMethodDetailsById![OPEN].eligibility,
    ).toBe(eligibility);
  });

  it("still settles when only another part was changed", () => {
    const rule = published(
      draft([OPEN, LEVELS], { [OPEN]: { expectations: "We come on time." } }),
    );
    expect(printed(rule, OPEN, "eligibility")).toContain(
      levelsSentence.finished,
    );
    expect(printed(rule, OPEN, "expectations")).toBe("We come on time.");
  });
});

describe("opening a finished Rule on Edit", () => {
  it("gives every library text back whole, whatever else the Rule has", () => {
    for (const { id, part, ruleHas } of openSentences) {
      const others = [[], ruleHas, ...ruleHas.map((other) => [other])];
      for (const other of others) {
        const rule = published(draft([id, ...other]));
        expect(
          openForEditing(rule).membershipMethodDetailsById![id][part],
          id,
        ).toBe(membershipPresetFor(id)[part]);
      }
    }
  });

  it("settles again when the matching agreement is added or removed", () => {
    const first = published(draft([OPEN]));
    const added = published(
      withMembership(openForEditing(first), [OPEN, LEVELS]),
    );
    expect(printed(added, OPEN, "eligibility")).toContain(
      levelsSentence.finished,
    );
    const swapped = published(
      withMembership(openForEditing(added), [OPEN, VOTE]),
    );
    expect(printed(swapped, OPEN, "eligibility")).not.toContain(
      levelsSentence.finished,
    );
    expect(printed(swapped, OPEN, "eligibility")).toContain(
      votersSentence.finished,
    );
  });

  it("is no edit when nothing changed, for the Rule or a copy of it", () => {
    const rule = published(draft(allIds));
    const copy = {
      ...rule,
      document: stripCopiedRuleDocument(rule.document) as Rule["document"],
    };
    const readersCopy = {
      ...rule,
      document: withoutLibraryWordingRecord(copy.document) as Rule["document"],
    };
    for (const stored of [rule, copy, readersCopy]) {
      const saved = published(openForEditing(stored));
      expect(publishedRuleSaveIsEdit(stored, saved)).toBe(false);
      expect(saved.document.methodSelections).toEqual(
        stored.document.methodSelections,
      );
    }
  });
});

describe("a Rule finished before sentences were settled", () => {
  const older = published(draft([OPEN, LEVELS]));
  delete older.document[RECORD];
  const { membership: rows } = older.document.methodSelections as {
    membership: { id: string; sections: MembershipMethodDetailEntry }[];
  };
  for (const row of rows) row.sections = membershipPresetFor(row.id);

  it("keeps its printed words when it is read", () => {
    expect(exportStoredRuleAsMarkdown(older, origin)).toContain(
      levelsSentence.sentence,
    );
    expect(
      JSON.stringify(
        parsePublishedDocumentForCommunityRuleDisplay(older.document),
      ),
    ).toContain(levelsSentence.sentence);
  });

  it("keeps them when its owner saves it untouched", () => {
    const saved = published(openForEditing(older));
    expect(saved.document.methodSelections).toEqual(
      older.document.methodSelections,
    );
    expect(saved.document[RECORD]).toBeUndefined();
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
  });
});

describe("a Rule finished before the library asked how people join a common bond", () => {
  const BOND = "common-bond";
  const before = earlier.beforeEightAgreements.membership[BOND].joiningProcess;
  const joining = openSentences.find(
    ({ id, part }) => id === BOND && part === "joiningProcess",
  )!;
  const finishedBefore = (others: string[]) =>
    published(draft([BOND, ...others], { [BOND]: { joiningProcess: before } }));

  it("has the words a Rule prints today when another agreement says how", () => {
    const today = published(draft([BOND, joining.ruleHas[0]]));
    expect(printed(today, BOND, "joiningProcess")).toBe(before);
  });

  it("keeps them open for editing and saved, with no agreement on joining", () => {
    const rule = finishedBefore([]);
    expect(rule.document[RECORD]).toEqual([BOND]);
    const opened = openForEditing(rule);
    expect(opened.membershipMethodDetailsById![BOND].joiningProcess).toBe(
      before,
    );
    const saved = published(opened);
    expect(printed(saved, BOND, "joiningProcess")).toBe(before);
    expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
  });

  it.each(joining.ruleHas)("keeps them saved with %s", (other) => {
    const rule = finishedBefore([other]);
    const saved = published(openForEditing(rule));
    expect(printed(saved, BOND, "joiningProcess")).toBe(before);
    expect(publishedRuleSaveIsEdit(rule, saved)).toBe(false);
  });
});
