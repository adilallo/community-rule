"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import { announce } from "../../../../lib/announce";
import { clampCreateFlowField } from "../../../../lib/create/createFlowFieldLimits";
import {
  CUSTOM_RULE_FACET_BY_GROUP,
  isCatalogMethodCardId,
} from "../../../../lib/create/customRuleFacets";
import {
  addMethodCardPart,
  commitMethodCard,
  deselectMethodCard,
  hasMethodCardChanged,
  methodCardPartIds,
  openMethodCardWorkingCopy,
  putBackMethodCard,
  type MethodCardWorkingCopy,
} from "../../../../lib/create/methodCardWorkingCopy";
import { MAIN_CONTENT_ID } from "../../../../lib/mainContent";
import type { MethodFacetGroupKey } from "../../../../lib/create/removeMethodCardFromFacetSelection";
import { CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS } from "../../../../lib/create/customMethodCardWizardConstants";
import MethodCardEditor, {
  type MethodCardEditorProps,
} from "../components/MethodCardEditor";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowState } from "../types";
import {
  clearOpenCardOf,
  forgetKeptCopy,
  keepCopy,
  keepWaitingCardFor,
  readKeptCopies,
  readOpenCard,
  writeOpenCard,
} from "../utils/openCardStorage";
import { useAskToKeep } from "./useAskToKeep";
import { useCreateFlowDialogHistory } from "./useCreateFlowDialogHistory";
import { useRemovedNotice, type RemovedPick } from "./useRemovedNotice";

type Session = {
  opened: MethodCardWorkingCopy;
  copy: MethodCardWorkingCopy;
  draftSaved: boolean;
};

export type MethodCardAdvice = Pick<
  MethodCardEditorProps,
  "against" | "reason"
> & {
  alternative?: { cardId: string; label: string; name: string; reason: string };
};

type UseMethodCardEditorResult = {
  openCard: (_group: MethodFacetGroupKey, _cardId: string) => void;
  openOwnCard: (_group: MethodFacetGroupKey, _name?: string) => void;
  /** Offers Undo for a value, in the same place as for a card. */
  showRemoved: (_pick: RemovedPick) => void;
  isOpen: boolean;
  /** Render once, at the end of the screen. */
  dialogs: ReactNode;
};

/**
 * A card of the community's own always has a first text to write in. Its id is
 * the same each time, or a kept card would never match an empty one again.
 */
function openCopy(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardWorkingCopy {
  const copy = openMethodCardWorkingCopy(state, group, cardId);
  return isCatalogMethodCardId(cardId) || methodCardPartIds(copy).length > 0
    ? copy
    : addMethodCardPart(copy, {
        id: cardId,
        kind: "text",
        blockTitle: "",
        placeholderText: "",
      });
}

function isInRule(
  state: CreateFlowState,
  { group, cardId }: Pick<MethodCardWorkingCopy, "group" | "cardId">,
): boolean {
  return (
    CUSTOM_RULE_FACET_BY_GROUP.get(group)
      ?.selectionIds(state)
      .includes(cardId) ?? false
  );
}

/** A deck marks its cards with their id; final review shows only the name. */
export function findCard(
  cardId: string,
  name: string,
): HTMLElement | undefined {
  return (
    document.querySelector<HTMLElement>(
      `[data-card-id="${CSS.escape(cardId)}"]`,
    ) ??
    [...document.querySelectorAll("button")].find(
      (button) => name.trim() && button.textContent?.trim() === name.trim(),
    )
  );
}

/**
 * The open card of a deck or of final review: its working copy, saving it into
 * the Rule, taking it out again and asking whether to keep its words.
 *
 * @param place - Names the screen, so a reload opens the card there again.
 * @param adviceFor - Why a card is recommended or not, and what else would work.
 */
export function useMethodCardEditor(
  place: string,
  adviceFor?: (_cardId: string) => MethodCardAdvice,
): UseMethodCardEditorResult {
  const words = useMessages().create.customRule.cardDialog;
  const { state, updateState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const [session, setSession] = useState<Session | null>(null);
  const { showRemoved, notice } = useRemovedNotice();
  const sessionRef = useRef<Session | null>(null);
  const nextCardIdRef = useRef<string | null>(null);
  const backRef = useRef<(() => void) | null>(null);
  const ruleId = state.editingPublishedRuleId;

  const show = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const open = useCallback(
    (opened: MethodCardWorkingCopy, kept?: MethodCardWorkingCopy) => {
      show({
        opened,
        copy: kept ?? opened,
        draftSaved: kept
          ? writeOpenCard({ place, ruleId, opened, copy: kept })
          : false,
      });
    },
    [place, ruleId, show],
  );

  const openCard = useCallback(
    (cardGroup: MethodFacetGroupKey, id: string) => {
      const copy = { group: cardGroup, cardId: id };
      keepWaitingCardFor({ place, ruleId, copy });
      open(
        openCopy(state, cardGroup, id),
        readKeptCopies(ruleId, cardGroup).find((kept) => kept.cardId === id),
      );
    },
    [open, place, ruleId, state],
  );

  // Saved into a draft that is not read yet, the card would be lost.
  useEffect(() => {
    if (!draftRead) return;
    const stored = readOpenCard(place, ruleId);
    if (stored && !sessionRef.current) {
      show({ opened: stored.opened, copy: stored.copy, draftSaved: true });
    }
  }, [draftRead, place, ruleId, show]);

  const onChange = useCallback<MethodCardEditorProps["onChange"]>(
    (change) => {
      const current = sessionRef.current;
      if (!current) return;
      const copy = change(current.copy);
      if (copy === current.copy) return;
      markCreateFlowInteraction();
      const { opened } = current;
      let draftSaved = false;
      if (hasMethodCardChanged(opened, copy)) {
        draftSaved = writeOpenCard({ place, ruleId, opened, copy });
      } else {
        clearOpenCardOf({ place, ruleId, copy });
        forgetKeptCopy(ruleId, copy);
      }
      show({ opened, copy, draftSaved });
    },
    [markCreateFlowInteraction, place, ruleId, show],
  );

  const close = useCallback(() => {
    const copy = sessionRef.current?.copy;
    if (copy) clearOpenCardOf({ place, ruleId, copy });
    const nextId = nextCardIdRef.current;
    if (nextId && copy) openCard(copy.group, nextId);
    else show(null);
  }, [openCard, place, ruleId, show]);

  const group = session?.copy.group;
  const cardId = session?.copy.cardId ?? "";
  const inRule = session ? isInRule(state, session.copy) : false;
  const changed = session
    ? hasMethodCardChanged(session.opened, session.copy)
    : false;

  const { requestClose, keepDialog } = useAskToKeep({
    changed,
    question:
      inRule || isCatalogMethodCardId(cardId)
        ? words.leave.changed
        : words.leave.written,
    onKeep: () => {
      if (sessionRef.current) keepCopy(ruleId, sessionRef.current.copy);
      close();
    },
    onLeave: () => {
      if (sessionRef.current) forgetKeptCopy(ruleId, sessionRef.current.copy);
      close();
    },
  });

  useBeforeUnloadGuard(changed);
  useCreateFlowDialogHistory(session !== null, () =>
    backRef.current ? backRef.current() : requestClose(),
  );

  const save = () => {
    const current = sessionRef.current;
    if (!current) return;
    markCreateFlowInteraction();
    updateState(commitMethodCard(state, current.copy));
    clearOpenCardOf({ place, ruleId, copy: current.copy });
    forgetKeptCopy(ruleId, current.copy);
    show(null);
    if (!inRule) announce(words.added);
  };

  const deselect = () => {
    const current = sessionRef.current;
    if (!current || !group) return;
    markCreateFlowInteraction();
    const { patch, removed: card } = deselectMethodCard(state, group, cardId);
    updateState(patch);
    clearOpenCardOf({ place, ruleId, copy: current.copy });
    forgetKeptCopy(ruleId, current.copy);
    show(null);
    if (!card) return;
    const { name } = current.opened;
    showRemoved({
      name,
      putBack: (now) =>
        isInRule(now, card) ? null : putBackMethodCard(now, card),
      find: () => findCard(cardId, name),
      onUndo: () => {
        // Words kept on the card after Deselect are newer than these.
        const isKept = readKeptCopies(ruleId, group).some(
          (copy) => copy.cardId === cardId,
        );
        if (changed && !isKept) keepCopy(ruleId, current.copy);
      },
    });
  };

  // A card that a reload opened again has no button to give the focus back to,
  // and with the focus on nothing Safari's Tab key stays stuck.
  const closedRef = useRef<Session | null>(null);
  useEffect(() => {
    const closed = closedRef.current;
    closedRef.current = session;
    if (session || !closed) return;
    if (document.activeElement !== document.body) return;
    const { cardId: id, name } = closed.opened;
    (findCard(id, name) ?? document.getElementById(MAIN_CONTENT_ID))?.focus({
      preventScroll: true,
    });
  }, [session]);

  const openAlternative = async (alternativeId: string) => {
    nextCardIdRef.current = alternativeId;
    await requestClose();
    nextCardIdRef.current = null;
  };

  const { against, reason, alternative } =
    (cardId && adviceFor?.(cardId)) || {};

  return {
    isOpen: session !== null,
    openCard,
    showRemoved,
    openOwnCard: useCallback(
      (cardGroup, name = "") => {
        const newName = clampCreateFlowField(
          name.trim(),
          CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
        );
        const kept = readKeptCopies(ruleId, cardGroup).find(
          (copy) =>
            !isCatalogMethodCardId(copy.cardId) &&
            !isInRule(state, copy) &&
            (!newName ||
              copy.name.trim().toLowerCase() === newName.toLowerCase()),
        );
        if (kept) openCard(cardGroup, kept.cardId);
        else {
          open({
            ...openCopy(state, cardGroup, crypto.randomUUID()),
            name: newName,
          });
        }
      },
      [open, openCard, ruleId, state],
    ),
    dialogs: (
      <>
        {session ? (
          <MethodCardEditor
            key={cardId}
            opened={session.opened}
            copy={session.copy}
            inRule={inRule}
            draftSaved={session.draftSaved}
            backRef={backRef}
            onChange={onChange}
            onClose={requestClose}
            onSave={save}
            onDeselect={deselect}
            against={against}
            reason={reason}
            alternative={
              alternative && {
                ...alternative,
                onOpen: () => void openAlternative(alternative.cardId),
              }
            }
          />
        ) : null}
        {keepDialog}
        {notice}
      </>
    ),
  };
}
