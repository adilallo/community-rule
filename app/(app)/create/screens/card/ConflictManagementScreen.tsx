"use client";

/**
 * `conflict-management` step — Figma compact card stack (node `20879-15979`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["conflict-management"]`.
 *
 * Page chrome is {@link CreateFlowDeckShell}: the heading above a full-width
 * {@link CardStack}. A card opens in the shared editor
 * ({@link useMethodCardEditor}).
 */

import { useCallback, useMemo, useState } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { useMethodCardDeckOrdering } from "../../hooks/useMethodCardDeckOrdering";
import { useMethodCardEditor } from "../../hooks/useMethodCardEditor";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowDeckShell } from "../../components/CreateFlowDeckShell";
import CardStack from "../../../../components/cards/CardStack";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import { mergePresetMethodsWithCustom } from "../../../../../lib/create/mergePresetMethodsWithCustom";

export function ConflictManagementScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const cm = m.create.customRule.conflictManagement;
  const rec = m.create.customRule.recommendations;
  const { state, markCreateFlowInteraction } = useCreateFlow();
  const [expanded, setExpanded] = useState(false);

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
  const { openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "conflictManagement",
    adviceFor,
  );
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("conflictManagement", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        busy={!recommendationsReady}
        header={
          <CreateFlowHeaderLockup
            title={cm.page.compactTitle}
            description={
              <>
                {cm.page.compactDescriptionBefore}
                <InlineTextButton
                  className="text-[color:var(--color-content-default-primary)]!"
                  onClick={() => writeOwnCard()}
                >
                  {cm.page.compactDescriptionLinkLabel}
                </InlineTextButton>
                {cm.page.compactDescriptionAfter}
              </>
            }
            justification={mdUp ? "centered" : "left"}
            className="[&_h1]:text-balance"
          />
        }
      >
        <CardStack
          cards={sampleCards}
          selectedIds={selectedIds}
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
