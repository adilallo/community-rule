"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type TemplateShownContextValue = {
  shown: boolean;
  setShown: (_shown: boolean) => void;
};

const TemplateShownContext = createContext<TemplateShownContextValue>({
  shown: false,
  setShown: () => {},
});

/** Tells the footer that a template is on the page, not loading or missing. */
export function TemplateShownProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const value = useMemo(() => ({ shown, setShown }), [shown]);
  return (
    <TemplateShownContext.Provider value={value}>
      {children}
    </TemplateShownContext.Provider>
  );
}

export function useTemplateShown(): TemplateShownContextValue {
  return useContext(TemplateShownContext);
}
