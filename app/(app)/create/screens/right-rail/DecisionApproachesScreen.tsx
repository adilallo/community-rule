"use client";

/**
 * `decision-approaches` step — Figma “Flow — Right Rail” (node `20523-23509`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["decision-approaches"]` (`layoutKind: "right-rail"`).
 *
 * Layout matches {@link CreateFlowTwoColumnSelectShell}: one column below `lg` (1024px), two columns
 * at `lg+` with a scrollable rail — same breakpoint and height chain as select steps, distinct content.
 * After See all it is {@link CreateFlowDeckShell}, like the other decks (26331:256047).
 * A card opens in the shared editor ({@link useMethodCardEditor}).
 */

import { useCallback, useMemo } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useDeckDraft } from "../../hooks/useDeckDraft";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useKeptSeeAll } from "../../hooks/useKeptSeeAll";
import { useMethodCardDeckOrdering } from "../../hooks/useMethodCardDeckOrdering";
import { useMethodCardEditor } from "../../hooks/useMethodCardEditor";
import { useShownAfterDialog } from "../../hooks/useShownAfterDialog";
import { CreateFlowDeckShell } from "../../components/CreateFlowDeckShell";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import CardStack from "../../../../components/cards/CardStack";
import { mergePresetMethodsWithCustom } from "../../../../../lib/create/mergePresetMethodsWithCustom";

export function DecisionApproachesScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const da = m.create.customRule.decisionApproaches;
  const rec = m.create.customRule.recommendations;
  const { markCreateFlowInteraction } = useCreateFlow();
  const { state } = useDeckDraft();
  const [expanded, setExpanded] = useKeptSeeAll("decision-approaches");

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
  const { isOpen, openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "decisionApproaches",
    adviceFor,
  );
  const shownIds = useShownAfterDialog(selectedIds, isOpen);
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("decisionApproaches", name),
    [openOwnCard],
  );

  const header = (
    <CreateFlowHeaderLockup
      title={da.sidebar.title}
      justification={expanded && mdUp ? "centered" : "left"}
      className="pt-0 pb-0 [&_h1]:text-balance"
    />
  );
  const deck = (
    <CardStack
      cards={sampleCards}
      selectedIds={shownIds}
      onCardSelect={(id) => openCard("decisionApproaches", id)}
      expanded={expanded}
      focusSearchOnMount={expanded}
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
  );

  return (
    <>
      {expanded ? (
        <CreateFlowDeckShell startsAtTop header={header}>
          {deck}
        </CreateFlowDeckShell>
      ) : (
        <CreateFlowTwoColumnSelectShell
          lgVerticalAlign="start"
          hasWideGap
          header={header}
        >
          {deck}
        </CreateFlowTwoColumnSelectShell>
      )}
      {dialogs}
    </>
  );
}
