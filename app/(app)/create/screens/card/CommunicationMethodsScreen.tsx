"use client";

/**
 * `communication-methods` step — Figma “Flow — Compact Card Stack” (node `20246-15828`).
 * Registry: `layoutKind: "card"` (`CREATE_FLOW_SCREEN_REGISTRY["communication-methods"]`).
 *
 * Page chrome is {@link CreateFlowDeckShell}: the heading above a full-width
 * {@link CardStack}. A card opens in the shared editor
 * ({@link useMethodCardEditor}).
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
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowDeckShell } from "../../components/CreateFlowDeckShell";
import CardStack from "../../../../components/cards/CardStack";
import { mergePresetMethodsWithCustom } from "../../../../../lib/create/mergePresetMethodsWithCustom";

export function CommunicationMethodsScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const comm = m.create.customRule.communication;
  const rec = m.create.customRule.recommendations;
  const { markCreateFlowInteraction } = useCreateFlow();
  const { state } = useDeckDraft();
  const [expanded, setExpanded] = useKeptSeeAll("communication-methods");

  const selectedIds = state.selectedCommunicationMethodIds ?? [];
  const mergedMethods = useMemo(
    () =>
      mergePresetMethodsWithCustom(
        comm.methods,
        selectedIds,
        state.customMethodCardMetaById,
      ),
    [comm.methods, selectedIds, state.customMethodCardMetaById],
  );
  const {
    sampleCards,
    compactCardIds,
    recommendationsReady,
    compactLimit,
    adviceFor,
  } = useMethodCardDeckOrdering("communication", mergedMethods, selectedIds);
  const { isOpen, openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "communication",
    adviceFor,
  );
  const shownIds = useShownAfterDialog(selectedIds, isOpen);
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("communication", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        startsAtTop={expanded}
        header={
          <CreateFlowHeaderLockup
            title={comm.page.compactTitle}
            justification={mdUp ? "centered" : "left"}
            className="pt-0 pb-0 [&_h1]:text-balance"
          />
        }
      >
        <CardStack
          cards={sampleCards}
          selectedIds={shownIds}
          onCardSelect={(id) => openCard("communication", id)}
          expanded={expanded}
          onToggleExpand={() => {
            markCreateFlowInteraction();
            setExpanded((prev) => !prev);
          }}
          hasMore={sampleCards.length > compactLimit}
          toggleLabel={comm.page.seeAllLink}
          compactRecommendedLimit={compactLimit}
          compactCardIds={compactCardIds}
          loadingLabel={recommendationsReady ? undefined : rec.loading}
          ownCard={rec.ownCard}
          onWriteOwnCard={writeOwnCard}
          deckName={comm.page.deckName}
          searchCopy={rec.search}
        />
      </CreateFlowDeckShell>
      {dialogs}
    </>
  );
}
