"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Alert, { type AlertProps } from "../../../components/modals/Alert";
import { useAfterMotion } from "../../../hooks";
import { TOAST_MS } from "../../../../lib/motion";

type Toast = {
  id: string;
  isError: boolean;
  comesBack: boolean;
  isReplaced?: boolean;
};
type ToastAction =
  | { type: "arrive"; toast: Toast }
  | { type: "leave"; id: string };

/**
 * The last toast that was not replaced is the one on screen. An error is never
 * replaced, and anything newer that is not an error waits before it.
 */
function toastReducer(toasts: Toast[], action: ToastAction): Toast[] {
  if (action.type === "leave") {
    return toasts.filter((toast) => toast.id !== action.id);
  }
  const others = toasts.filter((toast) => toast.id !== action.toast.id);
  const errors = others.filter((toast) => toast.isError);
  const replaced = others
    .filter((toast) => !toast.isError)
    .map((toast) => ({ ...toast, isReplaced: !toast.comesBack }));
  return action.toast.isError
    ? [...replaced, ...errors, action.toast]
    : [...replaced, action.toast, ...errors];
}

type CreateFlowToastContextValue = {
  toasts: Toast[];
  dispatch: (_action: ToastAction) => void;
};

const CreateFlowToastContext =
  createContext<CreateFlowToastContextValue | null>(null);

export function CreateFlowToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const value = useMemo(() => ({ toasts, dispatch }), [toasts]);

  return (
    <CreateFlowToastContext.Provider value={value}>
      {children}
    </CreateFlowToastContext.Provider>
  );
}

interface CreateFlowToastProps extends Omit<AlertProps, "type"> {
  /** For a plain message that waits for an answer, such as a link in its words. */
  staysUntilClosed?: boolean;
  /** Shows again once the message that replaced it is gone. */
  comesBack?: boolean;
}

/**
 * Every toast in the create flow, whichever component draws it. Only the newest
 * is on screen. One that was replaced does not come back, unless it is an error
 * or `comesBack` is set. A plain one closes by itself, but never under the
 * pointer or the focus.
 */
export function CreateFlowToast({
  staysUntilClosed = false,
  comesBack = false,
  className = "",
  onClose,
  ...props
}: CreateFlowToastProps) {
  const id = useId();
  const slot = useContext(CreateFlowToastContext);
  const dispatch = slot?.dispatch;
  const isError = props.status === "danger";
  const rowRef = useRef<HTMLDivElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const afterMotion = useAfterMotion();

  useLayoutEffect(() => {
    dispatch?.({ type: "arrive", toast: { id, isError, comesBack } });
    return () => dispatch?.({ type: "leave", id });
  }, [dispatch, id, isError, comesBack]);

  const front = slot?.toasts.findLast((toast) => !toast.isReplaced);
  const isListed = slot?.toasts.some((toast) => toast.id === id);
  // Drawn before it is in the list: a step measures the row above the footer
  // in the same render, and would move when the toast came one later.
  const isShown =
    !slot || (isListed ? front?.id === id : isError || !front?.isError);

  const close = onClose
    ? () => {
        if (isLeaving) return;
        setIsLeaving(true);
        afterMotion("change", () => {
          setIsLeaving(false);
          onClose();
        });
      }
    : undefined;

  const closesItself =
    isShown &&
    onClose !== undefined &&
    !props.onAction &&
    !staysUntilClosed &&
    props.status !== "danger" &&
    props.status !== "warning";
  const closeRef = useRef(close);
  useLayoutEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!closesItself) return undefined;
    const timer = window.setInterval(() => {
      const row = rowRef.current;
      if (row?.matches(":hover") || row?.contains(document.activeElement))
        return;
      closeRef.current?.();
    }, TOAST_MS);
    return () => window.clearInterval(timer);
  }, [closesItself, props.title]);

  if (!isShown) return null;
  return (
    <div ref={rowRef} className="contents">
      <Alert
        type="toast"
        {...props}
        onClose={close}
        className={`${
          isLeaving ? "motion-change pointer-events-none opacity-0" : "motion-rise"
        } ${className}`.trim()}
      />
    </div>
  );
}
