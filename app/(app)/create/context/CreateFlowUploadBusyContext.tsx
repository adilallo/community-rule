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
  /** The last upload ended without a picture, and its screen says why. */
  failed: boolean;
  setBusy: (_busy: boolean, _failed?: boolean) => void;
};

const CreateFlowUploadBusyContext =
  createContext<CreateFlowUploadBusyContextValue | null>(null);

export function CreateFlowUploadBusyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [{ busy, failed }, setUpload] = useState({
    busy: false,
    failed: false,
  });
  const setBusy = useCallback((next: boolean, hasFailed = false) => {
    setUpload({ busy: next, failed: hasFailed });
  }, []);
  const value = useMemo(
    () => ({ busy, failed, setBusy }),
    [busy, failed, setBusy],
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
    return { busy: false, failed: false, setBusy: () => {} };
  }
  return value;
}
