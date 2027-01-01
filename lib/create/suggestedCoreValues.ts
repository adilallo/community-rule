import suggestedFile from "../../data/create/customRule/_suggestedValues.json";
import type { GroupAnswers, Kind } from "./deckTypes";

const FIRST: Record<Kind, string[]> = suggestedFile.first;
const NEVER: Record<string, string[] | undefined> = suggestedFile.never;

/** The ids of the values suggested for a community's main kind, in no order. */
export function suggestedCoreValueIds({
  mainKind,
  size,
}: Pick<GroupAnswers, "mainKind" | "size">): string[] {
  if (!mainKind) return [];
  return FIRST[mainKind].filter((id) => !NEVER[id]?.includes(size ?? ""));
}
