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

type Toast = { id: string; isError: boolean };
type ToastAction =
  | { type: "arrive"; toast: Toast }
  | { type: "leave"; id: string };

/**
 * The last toast is the one on screen. An error stays in the list until it is
 * closed or solved, and anything newer that is not an error waits before it.
 */
function toastReducer(toasts: Toast[], action: ToastAction): Toast[] {
  if (action.type === "leave") {
    return toasts.filter((toast) => toast.id !== action.id);
  }
  const errors = toasts.filter(
    (toast) => toast.isError && toast.id !== action.toast.id,
  );
  return action.toast.isError
    ? [...errors, action.toast]
    : [action.toast, ...errors];
}

type CreateFlowToastContextValue = {
  shownId: string | undefined;
  dispatch: (_action: ToastAction) => void;
};

const CreateFlowToastContext =
  createContext<CreateFlowToastContextValue | null>(null);

export function CreateFlowToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const shownId = toasts.at(-1)?.id;
  const value = useMemo(() => ({ shownId, dispatch }), [shownId]);

  return (
    <CreateFlowToastContext.Provider value={value}>
      {children}
    </CreateFlowToastContext.Provider>
  );
}

/**
 * Every toast in the create flow, whichever component draws it. Only the newest
 * is on screen. One that was replaced does not come back, unless it is an error.
 */
export function CreateFlowToast(props: Omit<AlertProps, "type">) {
  const id = useId();
  const slot = useContext(CreateFlowToastContext);
  const dispatch = slot?.dispatch;
  const isError = props.status === "danger";

  useLayoutEffect(() => {
    dispatch?.({ type: "arrive", toast: { id, isError } });
    return () => dispatch?.({ type: "leave", id });
  }, [dispatch, id, isError]);

  if (slot && slot.shownId !== id) return null;
  return <Alert type="toast" {...props} />;
}
