"use client";

import { createContext, useContext, type ReactNode } from "react";

const ShownAccountContext = createContext<string | undefined>(undefined);

export function ShownAccountProvider({
  userId,
  children,
}: {
  userId: string | undefined;
  children: ReactNode;
}) {
  return (
    <ShownAccountContext.Provider value={userId}>
      {children}
    </ShownAccountContext.Provider>
  );
}

/** The account this page was opened for. Undefined for a guest, and until the login is known. */
export function useShownAccountId(): string | undefined {
  return useContext(ShownAccountContext);
}
