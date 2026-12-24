"use client";

/**
 * `membership-methods` step — Figma compact card stack (node `20858-13947`).
 * Registry: `CREATE_FLOW_SCREEN_REGISTRY["membership-methods"]`.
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

export function MembershipMethodsScreen() {
  const m = useMessages();
  const mdUp = useCreateFlowMdUp();
  const mem = m.create.customRule.membership;
  const rec = m.create.customRule.recommendations;
  const { state, markCreateFlowInteraction } = useCreateFlow();
  const [expanded, setExpanded] = useState(false);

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
    showsEveryCard,
    adviceFor,
  } = useMethodCardDeckOrdering("membership", mergedMethods, selectedIds);
  const { openCard, openOwnCard, dialogs } = useMethodCardEditor(
    "membership",
    adviceFor,
  );
  const writeOwnCard = useCallback(
    (name?: string) => openOwnCard("membership", name),
    [openOwnCard],
  );

  return (
    <>
      <CreateFlowDeckShell
        busy={!recommendationsReady}
        header={
          <CreateFlowHeaderLockup
            title={mem.page.compactTitle}
            description={
              <>
                {mem.page.compactDescriptionBefore}
                <InlineTextButton
                  className="text-[color:var(--color-content-default-primary)]!"
                  onClick={() => writeOwnCard()}
                >
                  {mem.page.compactDescriptionLinkLabel}
                </InlineTextButton>
                {mem.page.compactDescriptionAfter}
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
          onCardSelect={(id) => openCard("membership", id)}
          expanded={expanded || showsEveryCard}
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
