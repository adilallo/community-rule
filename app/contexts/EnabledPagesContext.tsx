"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { EnabledPages } from "../../lib/pageSwitches";

const ALL_OFF: EnabledPages = {
  privacy: false,
  terms: false,
  kit: false,
  press: false,
};

const EnabledPagesContext = createContext<EnabledPages>(ALL_OFF);

export function EnabledPagesProvider({
  pages,
  children,
}: {
  pages: EnabledPages;
  children: ReactNode;
}) {
  return (
    <EnabledPagesContext.Provider value={pages}>
      {children}
    </EnabledPagesContext.Provider>
  );
}

/** Which held-back pages may be linked to. All off without a provider. */
export function useEnabledPages(): EnabledPages {
  return useContext(EnabledPagesContext);
}
