import type {
  GroupAnswers,
  ReasonAgainst,
  RecommendationReason,
  SecondPickAnswer,
  SuggestingAnswer,
} from "./deckTypes";

export type RecommendationWhyCopy = {
  why: {
    plain: string;
    fit: string;
    opened: string;
    added: string;
  };
  whyNot: {
    line: string;
    reasons: Record<string, Partial<Record<ReasonAgainst, string>>>;
  };
  group: {
    kindAndSize: string;
    kindOnly: string;
    sizeOnly: string;
    kind: Record<string, string>;
    size: Record<string, string>;
  };
  answerYouSaid: Record<string, string>;
  alternativeReason: Record<SecondPickAnswer, string>;
};

/** Names only the answers that speak for the agreement. */
function formatGroupPhrase(
  reason: Extract<RecommendationReason, { kind: "fit" }>,
  answers: GroupAnswers,
  { group }: RecommendationWhyCopy,
): string {
  const kindId = reason.matched.includes("kind")
    ? answers.mainKind
    : reason.otherKind;
  const kind = kindId ? group.kind[kindId] : "";
  const size =
    reason.matched.includes("size") && answers.size
      ? group.size[answers.size]
      : "";
  if (kind && size) {
    return group.kindAndSize.replace("{kind}", kind).replace("{size}", size);
  }
  if (kind) return group.kindOnly.replace("{kind}", kind);
  return size && group.sizeOnly.replace("{size}", size);
}

function suggestedBecause(
  answer: SecondPickAnswer | SuggestingAnswer,
  copy: RecommendationWhyCopy,
): string {
  const ownLine: Partial<Record<string, string>> = copy.alternativeReason;
  return (
    ownLine[answer] ??
    copy.why.opened.replace("{answer}", copy.answerYouSaid[answer])
  );
}

/** Why line inside an agreement with the Recommended tag. */
export function formatRecommendationWhyLine(
  reason: RecommendationReason,
  answers: GroupAnswers,
  copy: RecommendationWhyCopy,
): string {
  if (reason.kind === "added") {
    return copy.why.added.replace(
      "{answer}",
      copy.answerYouSaid[reason.answer],
    );
  }
  if (reason.kind === "opened") return suggestedBecause(reason.answer, copy);
  const group = formatGroupPhrase(reason, answers, copy);
  return group ? copy.why.fit.replace("{group}", group) : copy.why.plain;
}

/** Reason line under an alternative the community's answers chose. */
export function formatAlternativeReasonLine(
  answer: SecondPickAnswer | SuggestingAnswer | undefined,
  copy: RecommendationWhyCopy,
): string {
  return answer ? suggestedBecause(answer, copy) : "";
}

/** Why an agreement does not suit the group. */
export function formatReasonAgainstLine(
  cardId: string,
  side: ReasonAgainst,
  copy: RecommendationWhyCopy,
): string {
  const reason = copy.whyNot.reasons[cardId]?.[side];
  return reason ? copy.whyNot.line.replace("{reason}", reason) : "";
}
