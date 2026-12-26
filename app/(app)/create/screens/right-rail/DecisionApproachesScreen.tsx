"use client";

/**
 * `decision-approaches` step — Figma “Flow — Right Rail” (node `20523-23509`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["decision-approaches"]` (`layoutKind: "right-rail"`).
 *
 * Layout matches {@link CreateFlowTwoColumnSelectShell}: one column below `lg` (1024px), two columns
 * at `lg+` with a scrollable rail — same breakpoint and height chain as select steps, distinct content.
 * A card opens in the shared editor ({@link useMethodCardEditor}).
 */

import { useCallback, useMemo } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useDeckDraft } from "../../hooks/useDeckDraft";
import { useCenterInCreateFlowMain } from "../../hooks/useCenterInCreateFlowMain";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useKeptSeeAll } from "../../hooks/useKeptSeeAll";
import { useMethodCardDeckOrdering } from "../../hooks/useMethodCardDeckOrdering";
import { useMethodCardEditor } from "../../hooks/useMethodCardEditor";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import CardStack from "../../../../components/cards/CardStack";
import HeaderLockup from "../../../../components/type/HeaderLockup";
import { mergePresetMethodsWithCustom } from "../../../../../lib/create/mergePresetMethodsWithCustom";

export function DecisionApproachesScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const da = m.create.customRule.decisionApproaches;
  const rec = m.create.customRule.recommendations;
  const { markCreateFlowInteraction } = useCreateFlow();
  const { state } = useDeckDraft();
  const [expanded, setExpanded] = useKeptSeeAll("decision-approaches");
  const [cardsRef, centeredLower] = useCenterInCreateFlowMain<HTMLDivElement>();
  const lower = expanded ? null : (centeredLower ?? null);
  // Until it is measured, as in the server's page, the shell centers the cards
  // by its own classes, so they do not move once the scripts have run.
  const unmeasured = !expanded && centeredLower === undefined;

  const selectedIds = state.selectedDecisionApproachIds ?? [];
  const mergedMethods = useMemo(
    () =>
      mergePresetMethodsWithCustom(
        da.methods,
        selectedIds,
        state.customMethodCardMetaById,
      ),
    [da.methods, selectedIds, state.customMethodCardMetaById],
  );
  const {
    sampleCards,
    compactCardIds,
    recommendationsReady,
    compactLimit,
    adviceFor,
  } = useMethodCardDeckOrdering(
    "decisionApproaches",
    mergedMethods,
    selectedIds,
  );
  const { openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "decisionApproaches",
    adviceFor,
  );
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("decisionApproaches", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowTwoColumnSelectShell
        contentTopBelowMd="space-800"
        lgVerticalAlign="center-heading"
        centerUnderHeading={unmeasured}
        header={
          // The Undo message shortens the step. Taking its height off here
          // too keeps the centered title where it was.
          <div
            className={`w-full min-w-0 tall:lg:-mb-[var(--create-flow-notices-height,0px)] ${unmeasured ? "" : "max-lg:pb-[var(--space-200)]"}`.trimEnd()}
          >
            <HeaderLockup
              title={da.sidebar.title}
              size={mdUp ? "L" : "M"}
              justification="left"
              className={`${unmeasured ? "py-[var(--space-300)] lg:py-0" : "pb-0 pt-[7px] md:pt-[15px] lg:pt-0"} [&_h1]:text-balance`}
            />
          </div>
        }
      >
        {/* The shell keeps space at the end of its list. Cards that fit are
            centered without it, or the step would scroll. */}
        <div
          ref={cardsRef}
          style={{ marginTop: lower ?? undefined }}
          className={`w-full min-w-0 ${lower === null ? "" : "max-lg:-mb-12"}`.trimEnd()}
        >
          <CardStack
            cards={sampleCards}
            selectedIds={selectedIds}
            onCardSelect={(id) => openCard("decisionApproaches", id)}
            expanded={expanded}
            onToggleExpand={() => {
              markCreateFlowInteraction();
              setExpanded((prev) => !prev);
            }}
            hasMore={sampleCards.length > compactLimit}
            toggleLabel={da.cardStack.toggleSeeAll}
            layout="singleStack"
            compactRecommendedLimit={compactLimit}
            compactCardIds={compactCardIds}
            loadingLabel={recommendationsReady ? undefined : rec.loading}
            ownCard={rec.ownCard}
            onWriteOwnCard={writeOwnCard}
            deckName={da.cardStack.deckName}
            searchCopy={rec.search}
          />
        </div>
      </CreateFlowTwoColumnSelectShell>
      {dialogs}
    </>
  );
}
