"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "../../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import {
  communityCardStepFor,
  startCommunityCardVisit,
  takeReturnedCommunityCardPart,
} from "../../utils/communityCardVisit";
import { CREATE_ROUTES, createFlowStepPath } from "../../utils/createFlowPaths";
import { CREATE_FLOW_REVIEW_RETURN_QUERY_KEY } from "../../utils/flowSteps";
import { communityCardAnswers } from "../../../../../lib/create/communityCardAnswers";
import {
  CommunityCard,
  communityCardOpenerId,
  type CommunityCardPart,
} from "./CommunityCard";

/** A changed answer has a new chip, so its row takes the focus instead. */
function focusOpener(part: CommunityCardPart) {
  const row = part === "addKind" ? "kind" : part.split(":")[0];
  const opener =
    document.getElementById(communityCardOpenerId(part)) ??
    document.getElementById(communityCardOpenerId(row as CommunityCardPart)) ??
    document.querySelector<HTMLElement>(
      `[id^="${communityCardOpenerId(`${row}:` as CommunityCardPart)}"]`,
    );
  opener?.focus({ preventScroll: true });
}

/**
 * From `lg` the card centers on the room between the top bar, 72 tall, and the
 * footer, 70. A change to either bar's height moves the 142. The window's height
 * and not the step's, which a message above the footer makes shorter: the card
 * would jump each time one comes or goes. A card too tall starts 43 under the
 * bar and the step scrolls.
 */
const CARD_ROW_CLASS = "tall:lg:min-h-[calc(100dvh-142px)]";
const CARD_COLUMN_CLASS =
  "lg:flex lg:flex-col lg:before:min-h-[43px] lg:before:flex-[1_0_0px] lg:after:min-h-[var(--space-600)] lg:after:flex-[1_0_0px]";

/** Create Community review. Figma: "Review" (19706:12135, card 26763:422224) */
export function CommunityReviewScreen() {
  const router = useRouter();
  const copy = useMessages().create.community;
  const { state, draftRead } = useCreateFlow();
  const mdUp = useCreateFlowMdUp();

  /**
   * Leftover pin from an older draft: go on to the template path. The pin stays
   * so decks skip the engine. The ref stops StrictMode's second mount from
   * replacing the route twice.
   */
  const firedRedirectRef = useRef(false);
  /** Leave empties the draft before the next page opens. That is no empty visit. */
  const hadNameRef = useRef(false);
  const pending = state.pendingTemplateAction;
  const answers = communityCardAnswers(state, copy);
  const { name } = answers;
  useEffect(() => {
    if (name) hadNameRef.current = true;
    if (firedRedirectRef.current) return;
    if (pending) {
      firedRedirectRef.current = true;
      router.replace(
        createFlowStepPath(
          pending.mode === "customize" ? "core-values" : "community-name",
        ),
      );
    } else if (draftRead && !name && !hadNameRef.current) {
      firedRedirectRef.current = true;
      router.replace(CREATE_ROUTES.createFirstStep);
    }
  }, [router, pending, draftRead, name]);

  const hasCard = !pending && Boolean(name);
  // After the browser's Back the earlier answers, and with them the pressed
  // chip, are drawn a moment after the card.
  useEffect(() => {
    if (!hasCard) return;
    const part = takeReturnedCommunityCardPart();
    if (part) focusOpener(part);
  }, [hasCard, state]);

  const logoUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);

  if (pending || !name) return null;

  const onOpen = (part: CommunityCardPart) => {
    const step = communityCardStepFor(part);
    startCommunityCardVisit(step, state, part);
    router.push(
      createFlowStepPath(step, {
        [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "review",
      }),
    );
  };

  return (
    <CreateFlowStepShell hasOwnTopFromLg className="lg:pb-0">
      <div
        className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-1000)] lg:grid lg:grid-cols-12 lg:gap-x-[var(--space-600)] ${CARD_ROW_CLASS}`}
      >
        <div className="title-column lg:col-span-4 lg:pt-[111px]">
          <CreateFlowHeaderLockup
            title={copy.review.header.title}
            description={copy.review.header.description}
            className="pt-0"
          />
        </div>
        <div className={`min-w-0 lg:col-span-8 ${CARD_COLUMN_CLASS}`}>
          <CommunityCard
            copy={copy.review.card}
            answers={answers}
            logoUrl={logoUrl}
            mdUp={mdUp}
            onOpen={onOpen}
          />
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
