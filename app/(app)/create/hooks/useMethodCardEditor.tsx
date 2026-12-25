"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";
import Alert from "../../../components/modals/Alert";
import { useMessages } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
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
  type RemovedMethodCard,
} from "../../../../lib/create/methodCardWorkingCopy";
import type { MethodFacetGroupKey } from "../../../../lib/create/removeMethodCardFromFacetSelection";
import { CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS } from "../../../../lib/create/customMethodCardWizardConstants";
import MethodCardEditor, {
  type MethodCardEditorProps,
} from "../components/MethodCardEditor";
import { CREATE_FLOW_NOTICES_ID } from "../components/createFlowLayoutTokens";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowState } from "../types";
import {
  clearOpenCard,
  readOpenCard,
  writeOpenCard,
} from "../utils/openCardStorage";
import { useCreateFlowDialogHistory } from "./useCreateFlowDialogHistory";

type Session = {
  opened: MethodCardWorkingCopy;
  copy: MethodCardWorkingCopy;
  draftSaved: boolean;
};

export type MethodCardAdvice = {
  reason?: string;
  alternative?: { cardId: string; label: string; name: string; reason: string };
};

type UseMethodCardEditorResult = {
  openCard: (_group: MethodFacetGroupKey, _cardId: string) => void;
  openOwnCard: (_group: MethodFacetGroupKey, _name?: string) => void;
  /** Render once, at the end of the screen. */
  dialogs: ReactNode;
};

/** A card of the community's own always has a first text to write in. */
function openCopy(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardWorkingCopy {
  const copy = openMethodCardWorkingCopy(state, group, cardId);
  return isCatalogMethodCardId(cardId) || methodCardPartIds(copy).length > 0
    ? copy
    : addMethodCardPart(copy, {
        id: crypto.randomUUID(),
        kind: "text",
        blockTitle: "",
        placeholderText: "",
      });
}

/**
 * The open card of a deck or of final review: its working copy, saving it into
 * the Rule, taking it out again and asking before its words are lost.
 *
 * @param place - Names the screen, so a reload opens the card there again.
 * @param adviceFor - Why a card is recommended and what else would work.
 */
export function useMethodCardEditor(
  place: string,
  adviceFor?: (_cardId: string) => MethodCardAdvice,
): UseMethodCardEditorResult {
  const words = useMessages().create.customRule.cardDialog;
  const { state, updateState, markCreateFlowInteraction, draftRead } =
    useCreateFlow();
  const [session, setSession] = useState<Session | null>(null);
  const [removed, setRemoved] = useState<{
    card: RemovedMethodCard;
    name: string;
  } | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const nextCardIdRef = useRef<string | null>(null);
  const backRef = useRef<(() => void) | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const ruleId = state.editingPublishedRuleId;

  const show = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const open = useCallback(
    (copy: MethodCardWorkingCopy) => {
      setRemoved(null);
      show({ opened: copy, copy, draftSaved: false });
    },
    [show],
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
        clearOpenCard();
      }
      show({ opened, copy, draftSaved });
    },
    [markCreateFlowInteraction, place, ruleId, show],
  );

  const close = useCallback(() => {
    clearOpenCard();
    const nextId = nextCardIdRef.current;
    const group = sessionRef.current?.copy.group;
    if (nextId && group) open(openCopy(state, group, nextId));
    else show(null);
  }, [open, show, state]);

  const group = session?.copy.group;
  const cardId = session?.copy.cardId ?? "";
  const inRule = group
    ? (CUSTOM_RULE_FACET_BY_GROUP.get(group)
        ?.selectionIds(state)
        .includes(cardId) ?? false)
    : false;
  const changed = session
    ? hasMethodCardChanged(session.opened, session.copy)
    : false;

  const { requestClose, confirmDialog } = useAskBeforeClosing(
    changed,
    close,
    inRule
      ? undefined
      : {
          title: words.leave.title,
          description: words.leave.description,
          proceedText: words.leave.proceed,
          cancelText: words.leave.cancel,
        },
  );
  useBeforeUnloadGuard(changed);
  useCreateFlowDialogHistory(session !== null, () =>
    backRef.current ? backRef.current() : requestClose(),
  );

  const save = () => {
    const current = sessionRef.current;
    if (!current) return;
    markCreateFlowInteraction();
    updateState(commitMethodCard(state, current.copy));
    clearOpenCard();
    show(null);
  };

  const deselect = () => {
    const current = sessionRef.current;
    if (!current || !group) return;
    markCreateFlowInteraction();
    const { patch, removed: card } = deselectMethodCard(state, group, cardId);
    updateState(patch);
    clearOpenCard();
    show(null);
    if (card) setRemoved({ card, name: current.opened.name });
  };

  const undoDeselect = () => {
    if (!removed) return;
    // On final review the card is only on the page again after this update.
    flushSync(() => {
      markCreateFlowInteraction();
      updateState(putBackMethodCard(state, removed.card));
      setRemoved(null);
    });
    // The notice goes away with its button, so the card takes the focus.
    const card =
      document.querySelector<HTMLElement>(
        `[data-card-id="${CSS.escape(removed.card.cardId)}"]`,
      ) ??
      [...document.querySelectorAll("button")].find(
        (button) => button.textContent?.trim() === removed.name.trim(),
      );
    card?.focus({ preventScroll: true });
  };

  // Final review no longer shows the button that opened the card, so nothing
  // would hold the focus.
  useEffect(() => {
    if (removed && document.activeElement === document.body) {
      noticeRef.current?.querySelector("button")?.focus();
    }
  }, [removed]);

  const openAlternative = async (alternativeId: string) => {
    nextCardIdRef.current = alternativeId;
    await requestClose();
    nextCardIdRef.current = null;
  };

  const notice = removed ? (
    <div ref={noticeRef} className="contents">
      <Alert
        type="toast"
        title={words.removed.title.replace("{card}", removed.name)}
        hasBodyText={false}
        actionLabel={words.removed.undo}
        onAction={undoDeselect}
        className="w-full"
      />
    </div>
  ) : null;
  const noticeRow = notice
    ? document.getElementById(CREATE_FLOW_NOTICES_ID)
    : null;

  const { reason, alternative } = (cardId && adviceFor?.(cardId)) || {};

  return {
    openCard: useCallback(
      (cardGroup, id) => open(openCopy(state, cardGroup, id)),
      [open, state],
    ),
    openOwnCard: useCallback(
      (cardGroup, name = "") =>
        open({
          ...openCopy(state, cardGroup, crypto.randomUUID()),
          name: clampCreateFlowField(
            name.trim(),
            CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
          ),
        }),
      [open, state],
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
            reason={reason}
            alternative={
              alternative && {
                ...alternative,
                onOpen: () => void openAlternative(alternative.cardId),
              }
            }
          />
        ) : null}
        {confirmDialog}
        {notice && noticeRow ? createPortal(notice, noticeRow) : notice}
      </>
    ),
  };
}
