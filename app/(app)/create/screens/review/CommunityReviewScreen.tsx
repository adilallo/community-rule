"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "../../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useFitsCreateFlowMain } from "../../hooks/useFitsCreateFlowMain";
import {
  communityCardStepFor,
  startCommunityCardVisit,
  takeReturnedCommunityCardPart,
} from "../../utils/communityCardVisit";
import { CREATE_ROUTES, createFlowStepPath } from "../../utils/createFlowPaths";
import { CREATE_FLOW_REVIEW_RETURN_QUERY_KEY } from "../../utils/flowSteps";
import { communityCardAnswers } from "../../../../../lib/create/communityCardAnswers";
import { communityInitialsFromTitle } from "../../../../../lib/create/communityInitials";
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
  opener?.focus();
}

/** Create Community review. Figma: "Review" (19706:12135, card 26763:422224) */
export function CommunityReviewScreen() {
  const router = useRouter();
  const copy = useMessages().create.community;
  const { state, draftRead } = useCreateFlow();
  const mdUp = useCreateFlowMdUp();
  const [rowRef, fits] = useFitsCreateFlowMain();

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
    <CreateFlowStepShell className="pb-[var(--space-800)] pt-3 md:pb-[var(--space-800)] md:pt-11 lg:py-0 tall:lg:my-auto">
      <div
        ref={rowRef}
        className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-1000)] lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-[var(--space-600)] lg:py-[18px] ${
          fits ? "tall:lg:items-center" : ""
        }`}
      >
        <div
          className={`title-column lg:col-span-4 lg:pt-5 ${fits ? "tall:lg:pt-0" : ""}`}
        >
          <CreateFlowHeaderLockup
            title={copy.review.header.title}
            description={copy.review.header.description}
          />
        </div>
        <div className="min-w-0 lg:col-span-8">
          <CommunityCard
            copy={copy.review.card}
            answers={answers}
            logoUrl={logoUrl}
            initials={communityInitialsFromTitle(name)}
            mdUp={mdUp}
            onOpen={onOpen}
          />
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
