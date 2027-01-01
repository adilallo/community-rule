"use client";

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CreateFlowState } from "../(app)/create/types";
import { useTranslation } from "./MessagesContext";
import Login from "../components/modals/Login";
import LoginForm from "../components/modals/Login/LoginForm";

export type AuthModalLoginVariant =
  | "default"
  | "saveProgress"
  | "keepRule"
  | "invite"
  | "share";

export type OpenLoginOptions = {
  variant?: AuthModalLoginVariant;
  /** Passed to `requestMagicLink` as `next` (internal path). */
  nextPath?: string;
  /** Fills in the address field, and can be changed there. */
  email?: string;
  /**
   * The answers on the page, for when the browser could not store them. The
   * link carries these instead of the stored draft.
   */
  unstoredDraft?: () => CreateFlowState;
  /**
   * The way on without an email. `keepRule` always offers it, and without this
   * it only closes. `saveProgress` offers it only when this is given, and then
   * closing the dialog after a link was sent goes there too.
   */
  onDismiss?: () => void;
  /** A link went to this address, and carried this draft if there was one. */
  onSent?: (_email: string, _draft?: CreateFlowState) => void;
};

type AuthModalContextValue = {
  openLogin: (_opts?: OpenLoginOptions) => void;
  closeLogin: () => void;
};

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const tLogin = useTranslation("pages.login");
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<OpenLoginOptions>({});
  const [linkSent, setLinkSent] = useState(false);

  const openLogin = useCallback((o?: OpenLoginOptions) => {
    setOpts(o ?? {});
    setLinkSent(false);
    setOpen(true);
  }, []);

  const closeLogin = useCallback(() => {
    setOpen(false);
    setOpts({});
  }, []);

  const value = useMemo(
    () => ({ openLogin, closeLogin }),
    [openLogin, closeLogin],
  );

  const isLeavingFlow =
    opts.variant === "saveProgress" && opts.onDismiss !== undefined;
  const dismiss =
    opts.variant === "keepRule" || isLeavingFlow
      ? () => {
          const extra = opts.onDismiss;
          closeLogin();
          extra?.();
        }
      : undefined;
  const handleClose =
    isLeavingFlow && linkSent && dismiss ? dismiss : closeLogin;

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <Login
        isOpen={open}
        onClose={handleClose}
        usePortal
        ariaLabelledBy={headingId}
        belowCard={
          opts.variant === "invite" || opts.variant === "share" ? (
            <button
              type="button"
              onClick={closeLogin}
              className="cursor-pointer rounded-[var(--radius-100)] outline-none hover:opacity-90 focus-visible:shadow-[var(--shadow-focus-default)]"
            >
              {tLogin("backToYourRule")}
            </button>
          ) : undefined
        }
      >
        <LoginForm
          variant={opts.variant ?? "default"}
          magicLinkNextPath={opts.nextPath}
          initialEmail={opts.email}
          unstoredDraft={opts.unstoredDraft}
          onDismiss={dismiss}
          onSent={(email, draft) => {
            setLinkSent(true);
            opts.onSent?.(email, draft);
          }}
          onClose={handleClose}
          headingId={headingId}
        />
      </Login>
    </AuthModalContext.Provider>
  );
}

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error("useAuthModal must be used within AuthModalProvider");
  }
  return ctx;
}
