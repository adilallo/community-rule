import type {
  CommunityRuleEntry,
  CommunityRuleLabeledBlock,
  CommunityRuleSection,
} from "../app/components/type/CommunityRule/CommunityRule.types";

/** Order of the sections on the page. */
const KINDS = ["culture", "decision", "process", "structure"] as const;
export type ArchivedModuleKind = (typeof KINDS)[number];

/** One part of a Rule from the earlier site. Holds plain text only. */
export type ArchivedModule = {
  name: string;
  /** The oldest Rules have none. */
  kind: ArchivedModuleKind | null;
  text: string;
  settings: { name: string; value: string }[];
  modules: ArchivedModule[];
};

export type ArchivedRule = {
  id: string;
  title: string;
  summary: string;
  modules: ArchivedModule[];
};

const RULE_ID = /^[A-Za-z0-9_-]{1,255}$/;

/** True for what can be the number of a Rule in an old link. */
export function isArchivedRuleId(id: string): boolean {
  return RULE_ID.test(id);
}

export function isArchivedModuleKind(
  kind: unknown,
): kind is ArchivedModuleKind {
  return (KINDS as readonly unknown[]).includes(kind);
}

export type ArchivedRuleWords = {
  kinds: Record<ArchivedModuleKind, string>;
  /** Section for the parts without a kind. */
  otherParts: string;
  untitledPart: string;
};

/** Parts inside a part follow it in one list, each named with what it is in. */
function innerParts(
  modules: ArchivedModule[],
  untitled: string,
  parents: string[] = [],
): CommunityRuleLabeledBlock[] {
  return modules.flatMap((module) => {
    const names = [...parents, module.name || untitled];
    const settings = module.settings.map(({ name, value }) =>
      name ? `${name}: ${value}` : value,
    );
    return [
      {
        label: names.join(" / "),
        body: [module.text, settings.join("\n")].filter(Boolean).join("\n\n"),
      },
      ...innerParts(module.modules, untitled, names),
    ];
  });
}

function entry(module: ArchivedModule, untitled: string): CommunityRuleEntry {
  const blocks = [
    ...module.settings.map(({ name, value }) => ({ label: name, body: value })),
    ...innerParts(module.modules, untitled),
  ];
  return {
    title: module.name || untitled,
    body: module.text,
    ...(blocks.length > 0 ? { blocks } : {}),
  };
}

export function archivedRuleSections(
  modules: ArchivedModule[],
  words: ArchivedRuleWords,
): CommunityRuleSection[] {
  return [...KINDS, null]
    .map((kind) => ({
      categoryName: kind ? words.kinds[kind] : words.otherParts,
      entries: modules
        .filter((module) => module.kind === kind)
        .map((module) => entry(module, words.untitledPart)),
    }))
    .filter((section) => section.entries.length > 0);
}
