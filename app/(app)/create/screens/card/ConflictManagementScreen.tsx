"use client";

/**
 * `conflict-management` step — Figma compact card stack (node `20879-15979`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["conflict-management"]`.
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

export function ConflictManagementScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const cm = m.create.customRule.conflictManagement;
  const rec = m.create.customRule.recommendations;
  const { markCreateFlowInteraction } = useCreateFlow();
  const { state } = useDeckDraft();
  const [expanded, setExpanded] = useKeptSeeAll("conflict-management");

  const selectedIds = state.selectedConflictManagementIds ?? [];
  const mergedMethods = useMemo(
    () =>
      mergePresetMethodsWithCustom(
        cm.methods,
        selectedIds,
        state.customMethodCardMetaById,
      ),
    [cm.methods, selectedIds, state.customMethodCardMetaById],
  );
  const {
    sampleCards,
    compactCardIds,
    recommendationsReady,
    compactLimit,
    adviceFor,
  } = useMethodCardDeckOrdering("conflictManagement", mergedMethods, selectedIds);
  const { isOpen, openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "conflictManagement",
    adviceFor,
  );
  const shownIds = useShownAfterDialog(selectedIds, isOpen);
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("conflictManagement", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        startsAtTop={expanded}
        header={
          <CreateFlowHeaderLockup
            title={cm.page.compactTitle}
            justification={mdUp ? "centered" : "left"}
            className="pt-0 pb-0 [&_h1]:text-balance"
          />
        }
      >
        <CardStack
          cards={sampleCards}
          selectedIds={shownIds}
          onCardSelect={(id) => openCard("conflictManagement", id)}
          expanded={expanded}
          onToggleExpand={() => {
            markCreateFlowInteraction();
            setExpanded((prev) => !prev);
          }}
          hasMore={sampleCards.length > compactLimit}
          toggleLabel={cm.page.seeAllLink}
          compactRecommendedLimit={compactLimit}
          compactCardIds={compactCardIds}
          loadingLabel={recommendationsReady ? undefined : rec.loading}
          ownCard={rec.ownCard}
          onWriteOwnCard={writeOwnCard}
          deckName={cm.page.deckName}
          searchCopy={rec.search}
        />
      </CreateFlowDeckShell>
      {dialogs}
    </>
  );
}
