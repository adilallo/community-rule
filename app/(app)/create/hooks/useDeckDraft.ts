"use client";

import { useMemo, useSyncExternalStore } from "react";
import { withEarlyDraftCopy } from "../../../../lib/create/draftAccount";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowState } from "../types";
import { readAnonymousCreateFlowStateUntracked } from "../utils/anonymousDraftStorage";

const subscribeToNothing = () => () => {};

/**
 * The draft a deck is laid out from. Until `draftRead` this is what the
 * browser has stored, good only for the size of the loading cards and the words
 * on the exit button: the account may still answer with another draft.
 *
 * @returns The draft, and whether it is the one to show.
 *
 * @example
 * const { state, draftRead } = useDeckDraft();
 */
export function useDeckDraft(): { state: CreateFlowState; draftRead: boolean } {
  const { state, draftRead } = useCreateFlow();
  // The server has no stored draft, and the first render has to match it.
  const canReadStored = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  return useMemo(
    () => ({
      state:
        draftRead || !canReadStored
          ? state
          : {
              ...withEarlyDraftCopy(readAnonymousCreateFlowStateUntracked),
              ...state,
            },
      draftRead,
    }),
    [draftRead, state, canReadStored],
  );
}
