"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

/** Adds what is in the invite box. False when something in it cannot be sent to. */
type TakeTypedAddress = () => boolean;

type CreateFlowInviteBox = {
  setTakeTypedAddress: (_take: TakeTypedAddress | null) => void;
  takeTypedAddress: TakeTypedAddress;
};

const CreateFlowInviteBoxContext = createContext<CreateFlowInviteBox>({
  setTakeTypedAddress: () => {},
  takeTypedAddress: () => true,
});

/**
 * Filled by the invite step and used by Send invitations in the footer, so an
 * address nobody pressed Add for is not left out.
 */
export function CreateFlowInviteBoxProvider({
  children,
}: {
  children: ReactNode;
}) {
  const takeRef = useRef<TakeTypedAddress | null>(null);
  const setTakeTypedAddress = useCallback((take: TakeTypedAddress | null) => {
    takeRef.current = take;
  }, []);
  const takeTypedAddress = useCallback(() => takeRef.current?.() ?? true, []);
  const value = useMemo(
    () => ({ setTakeTypedAddress, takeTypedAddress }),
    [setTakeTypedAddress, takeTypedAddress],
  );
  return (
    <CreateFlowInviteBoxContext.Provider value={value}>
      {children}
    </CreateFlowInviteBoxContext.Provider>
  );
}

export function useCreateFlowInviteBox(): CreateFlowInviteBox {
  return useContext(CreateFlowInviteBoxContext);
}
