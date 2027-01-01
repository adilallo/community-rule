"use client";

/**
 * Figma: "Read the whole Rule" from Review (30385:540505, 1024 30385:540875,
 * 768 30385:541241, phone 30385:541608), without a description 30409:778525.
 */

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import CommunityLogo from "../../../../components/asset/CommunityLogo";
import CommunityRule from "../../../../components/type/CommunityRule";
import { RuleTitleColumn } from "../../../../components/type/CommunityRule/RuleColumns";
import { RuleDocumentScrollRegion } from "../../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { buildPublishPayload } from "../../../../../lib/create/buildPublishPayload";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../../lib/create/publishedDocumentToDisplaySections";
import { communityPossessive } from "../../../../../lib/create/ruleInviteCardMeta";
import { CREATE_FLOW_SCROLL_REGION_CLASS } from "../../components/createFlowLayoutTokens";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { useLastPublishedRule } from "../../hooks/useLastPublishedRule";
import { useLeaveWithoutDraft } from "../../hooks/useLeaveWithoutDraft";
import { parseReviewReturnSearchParam } from "../../utils/flowSteps";

/**
 * The draft as it would be finished now. It only reads: nothing here may write
 * to the draft, or opening the page would count as a change and be saved.
 */
export function ReadRuleScreen() {
  const { state, draftRead } = useCreateFlow();
  const t = useTranslation("create.reviewAndComplete.finalReview");
  const logoUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);
  const isEdit =
    parseReviewReturnSearchParam(useSearchParams()) === "edit-rule";
  const finishedRule = useLastPublishedRule();
  // With a finished Rule in this browser the layout opens it for the edit.
  useLeaveWithoutDraft(!isEdit || finishedRule === null);

  const title = state.title?.trim() || t("ruleCardTitleFallback");
  const { description, sections } = useMemo(() => {
    const payload = buildPublishPayload({ ...state, title });
    return payload.ok
      ? {
          description: payload.summary,
          sections: parsePublishedDocumentForCommunityRuleDisplay(
            payload.document,
          ),
        }
      : { description: undefined, sections: [] };
  }, [state, title]);

  return (
    <div className="section-tint flex w-full flex-1 flex-col tall:lg:h-full tall:lg:min-h-0 tall:lg:overflow-hidden">
      {draftRead ? (
        <div className="page-container flex flex-1 flex-col gap-[var(--space-600)] py-[var(--space-800)] lg:grid lg:grid-cols-2 lg:py-0 tall:lg:min-h-0 tall:lg:overflow-hidden">
          <RuleTitleColumn
            title={title}
            description={description}
            logo={<CommunityLogo name={title} src={logoUrl} />}
            className="lg:pt-[var(--space-800)]"
          />
          <div className="min-w-0 tall:lg:min-h-0">
            <RuleDocumentScrollRegion
              label={`${communityPossessive(title)} Rule`}
              data-create-flow-rule-column
              className={`relative flex min-w-0 flex-col lg:-mx-[var(--space-400)] lg:px-[var(--space-400)] tall:lg:h-full tall:lg:overflow-y-auto tall:lg:overflow-x-hidden ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
            >
              <div
                className="pointer-events-none sticky top-0 z-10 hidden h-5 shrink-0 bg-[var(--section-surface)] [mask-image:linear-gradient(rgb(0_0_0/55%),rgb(0_0_0/20%)_50%,transparent)] tall:lg:block"
                aria-hidden
              />
              <div className="w-full min-w-0 lg:pt-[var(--space-800)] lg:pb-[var(--space-2400)] tall:lg:pt-[var(--space-300)]">
                <CommunityRule sections={sections} hasSectionMenu />
              </div>
            </RuleDocumentScrollRegion>
          </div>
        </div>
      ) : null}
    </div>
  );
}
