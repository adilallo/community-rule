"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * Adds what is in the invite box and gives everyone who is then on the list.
 * Null when something in the box cannot be sent to.
 */
type TakeTypedAddress = () => string[] | null;

/** The last send in which every invitation went out. */
export type SentInvites = { ruleId: string; emails: string[] };

type CreateFlowInviteBox = {
  setTakeTypedAddress: (_take: TakeTypedAddress | null) => void;
  takeTypedAddress: TakeTypedAddress;
  /** Whether the invite box holds anything, so Done cannot drop it unseen. */
  hasTypedAddress: boolean;
  setHasTypedAddress: (_hasTyped: boolean) => void;
  /**
   * People on the Rule whose mail never went. The Rule keeps them for the next
   * visit, unlike anyone else this page says did not get their link.
   */
  unsentOnRule: string[];
  setUnsentOnRule: (_emails: string[]) => void;
  /** Not in the draft: the step shows it until the person leaves. */
  sentInvites: SentInvites | null;
  setSentInvites: (_sent: SentInvites | null) => void;
};

const CreateFlowInviteBoxContext = createContext<CreateFlowInviteBox>({
  setTakeTypedAddress: () => {},
  takeTypedAddress: () => [],
  hasTypedAddress: false,
  setHasTypedAddress: () => {},
  unsentOnRule: [],
  setUnsentOnRule: () => {},
  sentInvites: null,
  setSentInvites: () => {},
});

/**
 * Between the invite step and the footer's buttons: an address nobody pressed
 * Add for is not left out, and a finished send shows on the step.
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
  const [hasTypedAddress, setHasTypedAddress] = useState(false);
  const [unsentOnRule, setUnsentOnRule] = useState<string[]>([]);
  const [sentInvites, setSentInvites] = useState<SentInvites | null>(null);
  const value = useMemo(
    () => ({
      setTakeTypedAddress,
      takeTypedAddress,
      hasTypedAddress,
      setHasTypedAddress,
      unsentOnRule,
      setUnsentOnRule,
      sentInvites,
      setSentInvites,
    }),
    [
      setTakeTypedAddress,
      takeTypedAddress,
      hasTypedAddress,
      unsentOnRule,
      sentInvites,
    ],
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
