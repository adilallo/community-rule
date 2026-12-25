"use client";

import { createContext, useContext } from "react";

export type CompletedNotice = {
  key: string;
  status: "positive" | "danger" | "warning";
  title: string;
  description?: string;
};

type CompletedNoticeValue = {
  notice: CompletedNotice | null;
  showNotice: (_notice: CompletedNotice | null) => void;
};

/** The one notice at the foot of the finished Rule, which the layout draws. */
export const CompletedNoticeContext = createContext<CompletedNoticeValue>({
  notice: null,
  showNotice: () => {},
});

export function useCompletedNotice(): CompletedNoticeValue {
  return useContext(CompletedNoticeContext);
}
