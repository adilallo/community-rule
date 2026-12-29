"use client";

import { createContext, useContext } from "react";

export type CompletedNotice = {
  key: string;
  status: "positive" | "danger" | "warning";
  title: string;
  description?: string;
};

/** A notice replaces only one about the same thing, so an error stays until that is solved. */
export type CompletedNoticeAbout = "share" | "export" | "agreement";

export type ShowCompletedNotice = (
  _about: CompletedNoticeAbout,
  _notice: CompletedNotice | null,
) => void;

type CompletedNoticeValue = {
  showNotice: ShowCompletedNotice;
  openShare: () => void;
};

/** The notices at the foot of the finished Rule and Share over it, which the layout draws. */
export const CompletedNoticeContext = createContext<CompletedNoticeValue>({
  showNotice: () => {},
  openShare: () => {},
});

export function useCompletedNotice(): CompletedNoticeValue {
  return useContext(CompletedNoticeContext);
}
