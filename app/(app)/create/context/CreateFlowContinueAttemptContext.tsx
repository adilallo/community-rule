"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type CreateFlowContinueAttemptContextValue = {
  attempted: boolean;
  /** Presses of the main button on this step. */
  attempts: number;
  markAttempted: () => void;
  clearAttempted: () => void;
};

const CreateFlowContinueAttemptContext =
  createContext<CreateFlowContinueAttemptContextValue | null>(null);

export function CreateFlowContinueAttemptProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [attempts, setAttempts] = useState(0);
  const markAttempted = useCallback(() => setAttempts((n) => n + 1), []);
  const clearAttempted = useCallback(() => setAttempts(0), []);
  const value = useMemo(
    () => ({
      attempted: attempts > 0,
      attempts,
      markAttempted,
      clearAttempted,
    }),
    [attempts, markAttempted, clearAttempted],
  );
  return (
    <CreateFlowContinueAttemptContext.Provider value={value}>
      {children}
    </CreateFlowContinueAttemptContext.Provider>
  );
}

export function useCreateFlowContinueAttempt(): CreateFlowContinueAttemptContextValue {
  const value = useContext(CreateFlowContinueAttemptContext);
  if (!value) {
    return {
      attempted: false,
      attempts: 0,
      markAttempted: () => {},
      clearAttempted: () => {},
    };
  }
  return value;
}
