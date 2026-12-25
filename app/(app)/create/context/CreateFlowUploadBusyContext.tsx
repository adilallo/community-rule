"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** A new object each time, so two failures with the same words stay apart. */
export type CreateFlowUploadFailure = { message: string };

type CreateFlowUploadBusyContextValue = {
  busy: boolean;
  /** Set while the last upload is one that ended without a picture. */
  failure: CreateFlowUploadFailure | null;
  setBusy: (_busy: boolean, _failure?: CreateFlowUploadFailure | null) => void;
};

const CreateFlowUploadBusyContext =
  createContext<CreateFlowUploadBusyContextValue | null>(null);

export function CreateFlowUploadBusyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [{ busy, failure }, setUpload] = useState<{
    busy: boolean;
    failure: CreateFlowUploadFailure | null;
  }>({ busy: false, failure: null });
  const setBusy = useCallback(
    (next: boolean, nextFailure: CreateFlowUploadFailure | null = null) => {
      setUpload({ busy: next, failure: nextFailure });
    },
    [],
  );
  const value = useMemo(
    () => ({ busy, failure, setBusy }),
    [busy, failure, setBusy],
  );
  return (
    <CreateFlowUploadBusyContext.Provider value={value}>
      {children}
    </CreateFlowUploadBusyContext.Provider>
  );
}

export function useCreateFlowUploadBusy(): CreateFlowUploadBusyContextValue {
  const value = useContext(CreateFlowUploadBusyContext);
  if (!value) {
    return { busy: false, failure: null, setBusy: () => {} };
  }
  return value;
}
