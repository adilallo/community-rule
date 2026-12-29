import { canonicalJson } from "./canonicalJson";
import { withoutHowToSuggestChanges } from "./howToSuggestChanges";
import { shortHash } from "./shortHash";
import { withoutExtraSections } from "./withoutExtraSections";

type RuleContent = {
  title: string;
  summary?: string | null;
  document: Record<string, unknown>;
};

/**
 * Names one version of what a finished Rule says, so an edit can tell that
 * somebody saved the Rule after it was started. The Rule's own date will not
 * do: recording an agreement or changing who can read it moves that too.
 *
 * Has to come out the same for what a save sends and for what the server gives
 * back. The server adds the kind of community and the place to a document
 * without them. It leaves out sections of what is not in the Rule and the old
 * words on how to suggest changes, which a copy kept in a tab can still have. A
 * photo gives a slightly different color in each browser.
 */
export function publishedRuleVersion({
  title,
  summary,
  document,
}: RuleContent): string {
  const {
    orgType: _kind,
    communityLocation: _place,
    surfaceColor: _color,
    ...content
  } = withoutHowToSuggestChanges(withoutExtraSections(document));
  return shortHash(
    canonicalJson([title.trim(), summary?.trim() || null, content]),
  );
}
