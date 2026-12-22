"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type CreateFlowUploadBusyContextValue = {
  busy: boolean;
  setBusy: (_busy: boolean) => void;
};

const CreateFlowUploadBusyContext =
  createContext<CreateFlowUploadBusyContextValue | null>(null);

export function CreateFlowUploadBusyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [busy, setBusyState] = useState(false);
  const setBusy = useCallback((next: boolean) => {
    setBusyState(next);
  }, []);
  const value = useMemo(() => ({ busy, setBusy }), [busy, setBusy]);
  return (
    <CreateFlowUploadBusyContext.Provider value={value}>
      {children}
    </CreateFlowUploadBusyContext.Provider>
  );
}

export function useCreateFlowUploadBusy(): CreateFlowUploadBusyContextValue {
  const value = useContext(CreateFlowUploadBusyContext);
  if (!value) {
    return { busy: false, setBusy: () => {} };
  }
  return value;
}
