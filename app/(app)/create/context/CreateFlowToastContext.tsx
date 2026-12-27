"use client";

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import Alert, { type AlertProps } from "../../../components/modals/Alert";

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
  /** Shows again once the message that replaced it is gone. */
  comesBack?: boolean;
}

/**
 * Every toast in the create flow, whichever component draws it. Only the newest
 * is on screen. One that was replaced does not come back, unless it is an error
 * or `comesBack` is set.
 */
export function CreateFlowToast({
  comesBack = false,
  ...props
}: CreateFlowToastProps) {
  const id = useId();
  const slot = useContext(CreateFlowToastContext);
  const dispatch = slot?.dispatch;
  const isError = props.status === "danger";

  useLayoutEffect(() => {
    dispatch?.({ type: "arrive", toast: { id, isError, comesBack } });
    return () => dispatch?.({ type: "leave", id });
  }, [dispatch, id, isError, comesBack]);

  if (slot) {
    const front = slot.toasts.findLast((toast) => !toast.isReplaced);
    const isListed = slot.toasts.some((toast) => toast.id === id);
    // Drawn before it is in the list: a step measures the row above the footer
    // in the same render, and would move when the toast came one later.
    const isShown = isListed ? front?.id === id : isError || !front?.isError;
    if (!isShown) return null;
  }
  return <Alert type="toast" {...props} />;
}
