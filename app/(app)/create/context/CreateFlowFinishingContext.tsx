"use client";

import { createContext, useContext, type ReactNode } from "react";

const CreateFlowFinishingContext = createContext(false);

export function CreateFlowFinishingProvider({
  finishing,
  children,
}: {
  finishing: boolean;
  children: ReactNode;
}) {
  return (
    <CreateFlowFinishingContext.Provider value={finishing}>
      {children}
    </CreateFlowFinishingContext.Provider>
  );
}

/** True while the footer saves the Rule, so a step can hold its fields still. */
export function useCreateFlowFinishing(): boolean {
  return useContext(CreateFlowFinishingContext);
}
