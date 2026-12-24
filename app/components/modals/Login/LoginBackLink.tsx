"use client";

import { createContext, useContext, type ReactNode } from "react";

export const LoginBackLinkContext = createContext<ReactNode>(null);

/** Phones only: the link Login shows below its card on wider screens. */
export function LoginBackLink() {
  const link = useContext(LoginBackLinkContext);
  if (!link) return null;
  return (
    <div className="text-small-label text-[var(--color-content-default-primary)] md:hidden">
      {link}
    </div>
  );
}
