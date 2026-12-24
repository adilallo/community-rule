"use client";

/**
 * `decision-approaches` step — Figma “Flow — Right Rail” (node `20523-23509`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["decision-approaches"]` (`layoutKind: "right-rail"`).
 *
 * Layout matches {@link CreateFlowTwoColumnSelectShell}: one column below `lg` (1024px), two columns
 * at `lg+` with a scrollable rail — same breakpoint and height chain as select steps, distinct content.
 * A card opens in the shared editor ({@link useMethodCardEditor}).
 */

import { useCallback, useMemo, useState } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useMethodCardDeckOrdering } from "../../hooks/useMethodCardDeckOrdering";
import { useMethodCardEditor } from "../../hooks/useMethodCardEditor";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import CardStack from "../../../../components/cards/CardStack";
import HeaderLockup from "../../../../components/type/HeaderLockup";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import { mergePresetMethodsWithCustom } from "../../../../../lib/create/mergePresetMethodsWithCustom";

export function DecisionApproachesScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const da = m.create.customRule.decisionApproaches;
  const rec = m.create.customRule.recommendations;
  const { state, markCreateFlowInteraction } = useCreateFlow();
  const [expanded, setExpanded] = useState(false);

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
        lgVerticalAlign="start"
        header={
          <div className="w-full min-w-0 max-lg:pb-[var(--space-200)]">
            <HeaderLockup
              title={da.sidebar.title}
              description={
                <>
                  {da.sidebar.descriptionBefore}
                  <InlineTextButton
                    className="text-[color:var(--color-content-default-primary)]!"
                    onClick={() => writeOwnCard()}
                  >
                    {da.sidebar.descriptionLinkLabel}
                  </InlineTextButton>
                  {da.sidebar.descriptionAfter}
                </>
              }
              size={mdUp ? "L" : "M"}
              justification="left"
              className="lg:pt-0 [&_h1]:text-balance"
            />
          </div>
        }
      >
        <div className="w-full min-w-0" aria-busy={!recommendationsReady}>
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
            showLessLabel={da.cardStack.toggleShowLess}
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
