import { RULE_VISIBILITY, type RuleVisibility } from "../ruleVisibility";

const RULE_LINK_EVENT = "createFlow.ruleLink";

type RuleLinkNews = { ruleId: string; isLinkOn: boolean };

/** Turning the link on or off, counted, so that an older answer can be told. */
let changes = 0;

/**
 * Call before asking the server, then the result with the server's answer. A
 * load that a change overtook would bring back what was true before it.
 */
export function ruleLinkAnswer(
  ruleId: string,
  isChange: boolean,
): (_visibility: RuleVisibility) => void {
  const changesBefore = changes;
  return (visibility) => {
    if (isChange) changes += 1;
    else if (changes !== changesBefore) return;
    window.dispatchEvent(
      new CustomEvent<RuleLinkNews>(RULE_LINK_EVENT, {
        detail: {
          ruleId,
          isLinkOn: visibility !== RULE_VISIBILITY.private,
        },
      }),
    );
  };
}

/** Hears every answer about who can read the Rule, from Share or the page. */
export function onRuleLinkNews(
  ruleId: string,
  listener: (_isLinkOn: boolean) => void,
): () => void {
  const hear = (event: Event) => {
    const { detail } = event as CustomEvent<RuleLinkNews>;
    if (detail.ruleId === ruleId) listener(detail.isLinkOn);
  };
  window.addEventListener(RULE_LINK_EVENT, hear);
  return () => window.removeEventListener(RULE_LINK_EVENT, hear);
}
