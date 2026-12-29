"use client";

/**
 * `membership-methods` step — Figma compact card stack (node `20858-13947`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["membership-methods"]`.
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

export function MembershipMethodsScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const mem = m.create.customRule.membership;
  const rec = m.create.customRule.recommendations;
  const { markCreateFlowInteraction } = useCreateFlow();
  const { state } = useDeckDraft();
  const [expanded, setExpanded] = useKeptSeeAll("membership-methods");

  const selectedIds = state.selectedMembershipMethodIds ?? [];
  const mergedMethods = useMemo(
    () =>
      mergePresetMethodsWithCustom(
        mem.methods,
        selectedIds,
        state.customMethodCardMetaById,
      ),
    [mem.methods, selectedIds, state.customMethodCardMetaById],
  );
  const {
    sampleCards,
    compactCardIds,
    recommendationsReady,
    compactLimit,
    adviceFor,
  } = useMethodCardDeckOrdering("membership", mergedMethods, selectedIds);
  const { isOpen, openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "membership",
    adviceFor,
  );
  const shownIds = useShownAfterDialog(selectedIds, isOpen);
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("membership", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        startsAtTop={expanded}
        header={
          <CreateFlowHeaderLockup
            title={mem.page.compactTitle}
            justification={mdUp ? "centered" : "left"}
            className="pt-0 pb-0 [&_h1]:text-balance"
          />
        }
      >
        <CardStack
          cards={sampleCards}
          selectedIds={shownIds}
          onCardSelect={(id) => openCard("membership", id)}
          expanded={expanded}
          onToggleExpand={() => {
            markCreateFlowInteraction();
            setExpanded((prev) => !prev);
          }}
          hasMore={sampleCards.length > compactLimit}
          toggleLabel={mem.page.seeAllLink}
          compactRecommendedLimit={compactLimit}
          compactCardIds={compactCardIds}
          loadingLabel={recommendationsReady ? undefined : rec.loading}
          ownCard={rec.ownCard}
          onWriteOwnCard={writeOwnCard}
          deckName={mem.page.deckName}
          searchCopy={rec.search}
        />
      </CreateFlowDeckShell>
      {dialogs}
    </>
  );
}
