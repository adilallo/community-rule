"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

/**
 * Adds what is in the invite box and gives everyone who is then on the list.
 * Null when something in the box cannot be sent to.
 */
type TakeTypedAddress = () => string[] | null;

type CreateFlowInviteBox = {
  setTakeTypedAddress: (_take: TakeTypedAddress | null) => void;
  takeTypedAddress: TakeTypedAddress;
};

const CreateFlowInviteBoxContext = createContext<CreateFlowInviteBox>({
  setTakeTypedAddress: () => {},
  takeTypedAddress: () => [],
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
  const takeTypedAddress = useCallback(
    () => (takeRef.current ? takeRef.current() : []),
    [],
  );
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
