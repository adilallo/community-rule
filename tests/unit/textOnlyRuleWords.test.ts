import { describe, expect, it, vi } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import type {
  CommunityRuleLabeledBlock,
  CommunityRuleSection,
} from "../../app/components/type/CommunityRule/CommunityRule.types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { templateCategoryToGroupKey } from "../../lib/create/templateReviewMapping";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";
import { seedPilotRules } from "../../prisma/seed/pilotRules";

type StoredDocument = Record<string, unknown>;

const print = parsePublishedDocumentForCommunityRuleDisplay;

function edit(document: StoredDocument): Partial<CreateFlowState> {
  return createFlowStateFromPublishedRule({
    id: "rule-1",
    title: "Tern Street Tool Library",
    summary: "We lend tools to our neighbors.",
    document,
  });
}

function finish(state: Partial<CreateFlowState>): StoredDocument {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return JSON.parse(JSON.stringify(result.document)) as StoredDocument;
}

function copyThenFinish(document: StoredDocument): StoredDocument {
  return finish(edit(normalizePublishedDocumentForEdit(document)));
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim();

function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?:;])\s+/)
    .map(plain)
    .filter((sentence) => sentence.length > 0);
}

/** A list of scopes on one line prints one below the other. */
const scopeOnLines = ({ label, body }: CommunityRuleLabeledBlock) =>
  /^(applicable scope|applies to)$/i.test(label)
    ? body.replaceAll(", ", "\n")
    : body;

type PrintedCard = { group: string; title: string; words: string };

function cards(sections: CommunityRuleSection[]): PrintedCard[] {
  return sections.flatMap((section) => {
    const group = templateCategoryToGroupKey(section.categoryName);
    if (!group) return [];
    return section.entries.map(({ title, body, blocks }) => ({
      group,
      title,
      words: [body, ...(blocks ?? []).map(scopeOnLines)].join("\n"),
    }));
  });
}

/** Every sentence of `original` that is not on the same card of `copy`. */
function missingSentences(
  original: StoredDocument,
  copy: StoredDocument,
): string[] {
  const inCopy = cards(print(copy));
  return cards(print(original)).flatMap(({ group, title, words }) => {
    const card = inCopy.find(
      (row) =>
        row.group === group && row.title.toLowerCase() === title.toLowerCase(),
    );
    const there = plain(card?.words ?? "");
    return sentences(words)
      .filter((sentence) => !there.includes(sentence))
      .map((sentence) => `${title}: ${sentence}`);
  });
}

async function seededPilots(): Promise<Array<[string, StoredDocument]>> {
  const create = vi.fn().mockResolvedValue({ id: "pilot" });
  await seedPilotRules({
    publishedRule: { findMany: vi.fn().mockResolvedValue([]), create },
  } as never);
  return create.mock.calls.map(([{ data }]) => [data.title, data.document]);
}

const originals: Array<[string, StoredDocument]> = [
  ["Mutual Aid Colorado", useCases.mutualAidColorado.document],
  ["Food Not Bombs", useCases.foodNotBombs.document],
  ["Boulder County Street Medics", useCases.boulderCountyStreetMedics.document],
  ...(await seededPilots()).map(
    ([title, document]): [string, StoredDocument] => [
      `the seeded ${title}`,
      document,
    ],
  ),
];

it("keeps seven values through a copy, a saved draft and finishing", () => {
  const library = ["Accountability", "Honesty", "Joy"];
  const own = ["Free, always", "Sharp saws", "Quiet mornings", "Open shelves"];
  const names = [...library, ...own];
  const copy = normalizePublishedDocumentForEdit({
    sections: [
      {
        categoryName: "Values",
        entries: names.map((title) => ({
          title,
          body: `What ${title} means to us.`,
        })),
      },
    ],
  });
  const draft = createFlowStateSchema.parse(
    JSON.parse(JSON.stringify(edit(copy))),
  ) as CreateFlowState;
  expect(draft.selectedCoreValueIds).toHaveLength(names.length);
  expect(print(finish(draft))).toEqual([
    expect.objectContaining({
      entries: [...own, ...library].map((title) =>
        expect.objectContaining({
          title,
          body: `What ${title} means to us.`,
        }),
      ),
    }),
  ]);
});

describe("a Rule stored only as text, copied and finished without a change", () => {
  it("covers the three use cases and the three pilot Rules", () => {
    expect(originals).toHaveLength(6);
  });

  it.each(originals)("keeps every sentence of %s", (_name, document) => {
    const copy = normalizePublishedDocumentForEdit(document);
    expect(missingSentences(document, copy)).toEqual([]);
    expect(missingSentences(document, copyThenFinish(document))).toEqual([]);
  });

  it.each(originals)("prints each category of %s once", (_name, document) => {
    const names = print(normalizePublishedDocumentForEdit(document)).map(
      ({ categoryName }) => categoryName,
    );
    expect(names).toEqual([...new Set(names)]);
  });

  it.each(originals)(
    "gives %s a draft the server stores",
    (_name, document) => {
      const draft = JSON.parse(JSON.stringify(edit(document)));
      expect(createFlowStateSchema.parse(draft)).toEqual(draft);
    },
  );

  it.each(originals)(
    "changes nothing in %s the next time",
    (_name, document) => {
      const once = copyThenFinish(document);
      expect(finish(edit(once))).toEqual(once);
    },
  );
});

/** What a reader sees from top to bottom, wherever the words are stored. */
const printedLines = (sections: CommunityRuleSection[]) =>
  sections.flatMap(({ categoryName, entries }) => [
    categoryName,
    ...entries.flatMap(({ title, body, blocks }) =>
      [
        title,
        body,
        ...(blocks ?? []).flatMap((block) => [block.label, block.body]),
      ]
        .flatMap((text) => text.split("\n"))
        .filter((line) => line.trim()),
    ),
  ]);

describe("a copy beside the Rule it came from", () => {
  const line = (document: StoredDocument) => printedLines(print(document));

  // What the community wrote stands first, then the library's values by name.
  const MEDICS = [
    "Free, always",
    "Shared power",
    "Competence",
    "Consent",
    "Honesty",
    "Joy",
    "Solidarity",
  ];
  // "Shared Leadership" is not the library's "Shared leadership".
  const FNB = [
    "Solidarity Forever",
    "Shared Leadership",
    "Organizing Offline",
    "Circular Food Systems",
    "Powered by People",
  ];
  const MAC = [
    "What never waits",
    "Common ownership",
    "Joy",
    "Prefiguration",
    "Solidarity",
    "Trust",
  ];

  /** The original, with its values in the order a copy lists them. */
  const withValues = (document: StoredDocument, titles: string[]) =>
    print(document).map((section) => {
      if (section.categoryName !== "Values") return section;
      expect([...titles].sort()).toEqual(
        section.entries.map(({ title }) => title).sort(),
      );
      return {
        ...section,
        entries: titles.map(
          (name) => section.entries.find(({ title }) => title === name)!,
        ),
      };
    });

  it.each(originals)("leaves the values of %s as stored", (_name, document) => {
    const isValues = ({ categoryName }: { categoryName: string }) =>
      categoryName === "Values";
    const stored = (document.sections as CommunityRuleSection[]).find(isValues);
    const names = stored?.entries.map(({ title }) => title) ?? [];
    expect(names.length).toBeGreaterThan(1);
    expect(
      print(document)
        .find(isValues)
        ?.entries.map((e) => e.title),
    ).toEqual(names);
  });

  it("reads the same from the first line to the last for the medics", () => {
    const { document } = useCases.boulderCountyStreetMedics;
    const original = printedLines(withValues(document, MEDICS));
    expect(original.length).toBeGreaterThan(50);
    expect(line(normalizePublishedDocumentForEdit(document))).toEqual(original);
    expect(line(copyThenFinish(document))).toEqual(original);
  });

  it.each([
    ["Food Not Bombs", useCases.foodNotBombs.document, FNB],
    ["Mutual Aid Colorado", useCases.mutualAidColorado.document, MAC],
  ])("adds no heading to the values of %s", (_name, document, titles) => {
    const values = (sections: CommunityRuleSection[]) =>
      printedLines(
        sections.filter(({ categoryName }) => categoryName === "Values"),
      );
    const original = values(withValues(document, titles));
    expect(original).not.toContain("Signals of violation");
    expect(values(print(normalizePublishedDocumentForEdit(document)))).toEqual(
      original,
    );
    expect(values(print(copyThenFinish(document)))).toEqual(original);
  });
});

describe("Boulder Food Not Bombs’ own agreements", () => {
  const { document } = useCases.foodNotBombs;
  const ownParts: Record<string, string[]> = {
    "Hours and time away": [
      "Six hours a month",
      "Monthly check-in",
      "Being out",
      "Stepping back",
      "Coming back",
    ],
    "Equipment and kitchens": ["Care", "Access"],
    "Working groups": ["What they decide", "When the whole core decides"],
    Money: ["What it is for", "Who spends it", "Keeping it open"],
  };

  it.each([
    ["on the Rule page", document],
    ["in a copy", normalizePublishedDocumentForEdit(document)],
    ["in a finished copy", copyThenFinish(document)],
  ])("print under their own headings, with no text twice, %s", (_, stored) => {
    const [values, ...agreements] = print(stored);
    const entries = [values, ...agreements].flatMap(
      (section) => section.entries,
    );
    expect(values.categoryName).toBe("Values");
    expect(values.entries).toHaveLength(5);
    expect(agreements.map((section) => section.entries.length)).toEqual([
      2, 4, 4, 2,
    ]);
    for (const [title, labels] of Object.entries(ownParts))
      expect(
        entries
          .find((entry) => entry.title === title)
          ?.blocks?.map(({ label }) => label),
      ).toEqual(labels);
    const texts = entries
      .flatMap(({ body, blocks }) => [
        body,
        ...(blocks ?? []).map((block) => block.body),
      ])
      .filter((text) => text.length > 0);
    expect(texts).toEqual([...new Set(texts)]);
  });
});

const card = (
  title: string,
  blocks: Array<[string, string]>,
  body = "",
): CommunityRuleSection["entries"][number] => ({
  title,
  body,
  blocks: blocks.map(([label, words]) => ({ label, body: words })),
});

const inCategory = (
  categoryName: string,
  ...entries: CommunityRuleSection["entries"]
): StoredDocument => ({ sections: [{ categoryName, entries }] });

function printedEntries(document: StoredDocument, categoryName: string) {
  return (
    print(document).find((section) => section.categoryName === categoryName)
      ?.entries ?? []
  );
}

const CATEGORIES = [
  "Communication",
  "Membership",
  "Decision-making",
  "Conflict management",
];

describe("the parts of a card stored only as text", () => {
  it.each(CATEGORIES)("keeps invented part names in order in %s", (name) => {
    const entry = card("How the tool shed works", [
      ["Who holds the keys", "Two of us, for a season."],
      ["When it rains", "We meet in the porch."],
      ["Who holds the keys", "Ask at the gate."],
    ]);
    const finished = copyThenFinish(inCategory(name, entry));
    expect(printedEntries(finished, name)).toEqual([entry]);
  });

  it.each([
    [
      "Communication",
      [
        ["CORE PRINCIPLE & SCOPE", "Core principle and scope"],
        ["Logistics, Admin & Norms", "How it works"],
        ["Code of Conduct", "Norms"],
      ],
    ],
    [
      "Membership",
      [
        ["Eligibility & Philosophy", "Who it covers and why"],
        ["Joining Process", "How it works"],
        ["expectations and removal", "Expectations and limits"],
      ],
    ],
    [
      "Decision-making",
      [
        ["Core Principle", "Core principle"],
        ["Applicable Scope", "Applicable scope"],
        ["Step-by-Step Instructions", "Step-by-step instructions"],
        ["Objections & Deadlocks", "Objections and deadlocks"],
      ],
    ],
    [
      "Conflict management",
      [
        ["Core Principle", "Core principle"],
        ["Applicable Scope", "Applicable scope"],
        ["Process Protocol", "How it works"],
        ["Restoration & Fallbacks", "Protections and fallbacks"],
      ],
    ],
  ])("reads the older part names in %s as today's", (name, names) => {
    const words = (label: string) => `Our words for ${label}.`;
    const finished = copyThenFinish(
      inCategory(
        name,
        card(
          "How the tool shed works",
          names.map(([older]) => [older, words(older)]),
        ),
      ),
    );
    expect(printedEntries(finished, name)[0].blocks).toEqual(
      names.map(([older, today]) => ({ label: today, body: words(older) })),
    );
  });

  it("keeps the second of two names for one part under its own name", () => {
    const finished = copyThenFinish(
      inCategory(
        "Membership",
        card("Open admission", [
          ["Joining Process", "Come to a work day."],
          ["How it works", "We add you to the list."],
        ]),
      ),
    );
    expect(printedEntries(finished, "Membership")[0].blocks).toEqual([
      { label: "How it works", body: "Come to a work day." },
      { label: "How it works", body: "We add you to the list." },
    ]);
  });

  it.each(["Decision-making", "Conflict management"])(
    "prints a scope with commas and line breaks as it was in %s",
    (name) => {
      for (const scope of [
        "Money, tools (e.g., saws, drills), and the shed itself.",
        "Money\nTools, large and small",
        "Money\n\nTools\nTools",
      ]) {
        const finished = copyThenFinish(
          inCategory(name, card("Shed talks", [["Applicable scope", scope]])),
        );
        expect(printedEntries(finished, name)[0].blocks).toEqual([
          { label: "Applicable scope", body: scope },
        ]);
      }
    },
  );

  it.each(CATEGORIES)("keeps the text above the parts in %s", (name) => {
    const short = "We share what we have.";
    const long = `${short} `.repeat(20).trim();
    for (const title of ["How the tool shed works", "Signal", "Open admission"])
      for (const intro of [short, long]) {
        const document = inCategory(
          name,
          card(
            title,
            [
              ["Core principle", "Neighbors first."],
              ["When it rains", "We meet in the porch."],
            ],
            intro,
          ),
        );
        expect(missingSentences(document, copyThenFinish(document))).toEqual(
          [],
        );
      }
  });

  it("prints a short text above a community's own parts where it was", () => {
    const entry = card(
      "How the tool shed works",
      [["When it rains", "We meet in the porch."]],
      "We share what we have.",
    );
    expect(
      printedEntries(
        copyThenFinish(inCategory("Membership", entry)),
        "Membership",
      ),
    ).toEqual([entry]);
  });

  it("keeps a membership card that is only a text", () => {
    const document = inCategory("Membership", {
      title: "Our door is open",
      body: "Anyone on the street can join.",
    });
    expect(missingSentences(document, copyThenFinish(document))).toEqual([]);
  });

  it("keeps cards with one title apart, in one category and across them", () => {
    const entries = ["first", "second", "third"].map((nth) =>
      card("Work days", [
        ["When it rains", `The ${nth} porch.`],
        ["Who brings lunch", `The ${nth} table.`],
      ]),
    );
    const finished = copyThenFinish({
      sections: [
        { categoryName: "Communication", entries: entries.slice(0, 2) },
        { categoryName: "Membership", entries: entries.slice(2) },
      ],
    });
    expect(printedEntries(finished, "Communication")).toEqual(
      entries.slice(0, 2),
    );
    expect(printedEntries(finished, "Membership")).toEqual(entries.slice(2));
  });

  it("keeps a second card with a library card's title", () => {
    const entries = [
      card("Signal", [["Norms", "Be kind."]]),
      card("Signal", [["When it rains", "Call the shed."]]),
    ];
    const finished = copyThenFinish(inCategory("Communication", ...entries));
    expect(printedEntries(finished, "Communication")).toEqual(entries);
  });

  it("keeps both of two sections for one category", () => {
    const [first, second] = ["Work days", "Lending"].map((title) =>
      card(title, [["When it rains", `${title} stop.`]]),
    );
    const finished = copyThenFinish({
      sections: [
        { categoryName: "Decision-Making", entries: [first] },
        { categoryName: "Decision-making", entries: [second] },
      ],
    });
    expect(printedEntries(finished, "Decision-making")).toEqual([
      first,
      second,
    ]);
  });

  it.each([
    ["with an added part", [["When it rains", "We wait."]]],
    ["with nothing else", []],
  ] as Array<[string, Array<[string, string]>]>)(
    "keeps the level of a community's own card %s",
    (_name, others) => {
      const entry = card("Harvest vote", [
        [
          "Consensus level",
          "At least two thirds of the active members who vote",
        ],
        ...others,
      ]);
      expect(
        printedEntries(
          copyThenFinish(inCategory("Decision-making", entry)),
          "Decision-making",
        ),
      ).toEqual([entry]);
    },
  );

  it("keeps pictures and files, also under the name of a card's own part", () => {
    const entry = {
      title: "Shed map",
      body: "",
      blocks: [
        { label: "Norms", body: "map.pdf", fileUrl: "/api/uploads/1" },
        { label: "The gate", body: "", imageUrl: "/api/uploads/2" },
        { label: "The shed", body: "", imageUrl: "/uploads/shed.png" },
      ],
    };
    const finished = copyThenFinish(inCategory("Communication", entry));
    expect(printedEntries(finished, "Communication")).toEqual([entry]);
  });
});
