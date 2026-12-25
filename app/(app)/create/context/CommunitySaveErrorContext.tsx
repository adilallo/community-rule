"use client";

import { createContext, useContext } from "react";

type CommunitySaveErrorContextValue = {
  /** Why the last link was not sent, or null. */
  error: string | null;
  sending: boolean;
};

/** Save your progress: the layout sends the link, the step shows a failure under its field. */
const CommunitySaveErrorContext = createContext<CommunitySaveErrorContextValue>(
  { error: null, sending: false },
);

export const CommunitySaveErrorProvider = CommunitySaveErrorContext.Provider;

export function useCommunitySaveError(): CommunitySaveErrorContextValue {
  return useContext(CommunitySaveErrorContext);
}
