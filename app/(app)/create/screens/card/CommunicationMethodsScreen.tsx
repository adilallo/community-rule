"use client";

/**
 * `communication-methods` step — Figma “Flow — Compact Card Stack” (node `20246-15828`).
 * Registry: `layoutKind: "card"` (`CREATE_FLOW_SCREEN_REGISTRY["communication-methods"]`).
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

export function CommunicationMethodsScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const comm = m.create.customRule.communication;
  const rec = m.create.customRule.recommendations;
  const { state, markCreateFlowInteraction } = useCreateFlow();
  const [expanded, setExpanded] = useState(false);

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
    showsEveryCard,
    adviceFor,
  } = useMethodCardDeckOrdering("communication", mergedMethods, selectedIds);
  const { openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "communication",
    adviceFor,
  );
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("communication", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        busy={!recommendationsReady}
        header={
          <CreateFlowHeaderLockup
            title={comm.page.compactTitle}
            description={
              <>
                {comm.page.compactDescriptionBefore}
                <InlineTextButton
                  className="text-[color:var(--color-content-default-primary)]!"
                  onClick={() => writeOwnCard()}
                >
                  {comm.page.compactDescriptionLinkLabel}
                </InlineTextButton>
                {comm.page.compactDescriptionAfter}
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
          onCardSelect={(id) => openCard("communication", id)}
          expanded={expanded || showsEveryCard}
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
