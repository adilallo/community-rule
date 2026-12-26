"use client";

import { useCallback, useRef, useState } from "react";
import Button from "../components/buttons/Button";
import Create from "../components/modals/Create";

export type AsyncConfirmOptions = {
  title: string;
  description: string;
  proceedText: string;
  cancelText: string;
  ariaLabel?: string;
  /**
   * For a question that deletes something: the button that keeps things as
   * they are is filled and comes first, and the other one is outlined.
   */
  keepFirst?: boolean;
  /** The same two buttons, with the filled one last. */
  keepLast?: boolean;
};

/**
 * Promise-based confirm dialog backed by the Create modal shell.
 *
 * @returns `requestConfirm` resolves true when the user proceeds, false on cancel.
 * A second call while a dialog is already open resolves `false` immediately
 * and leaves that dialog in place. Render `confirmDialog` once near the root
 * of the consuming component tree.
 *
 * @example
 * const { requestConfirm, confirmDialog } = useAsyncConfirm();
 * if (!(await requestConfirm({ title: "Leave?", description: "...", proceedText: "Leave", cancelText: "Stay" }))) return;
 * return <>{confirmDialog}</>;
 */
export function useAsyncConfirm() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<AsyncConfirmOptions | null>(null);
  const resolverRef = useRef<((proceed: boolean) => void) | null>(null);

  const requestConfirm = useCallback((opts: AsyncConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      if (resolverRef.current) {
        resolve(false);
        return;
      }
      resolverRef.current = resolve;
      setOptions(opts);
      setOpen(true);
    });
  }, []);

  const close = useCallback((proceed: boolean) => {
    setOpen(false);
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setOptions(null);
    resolve?.(proceed);
  }, []);

  const keepButton = (
    <Button size="medium" onClick={() => close(false)}>
      {options?.cancelText}
    </Button>
  );
  const proceedButton = (
    <Button buttonType="outline" size="medium" onClick={() => close(true)}>
      {options?.proceedText}
    </Button>
  );
  const keepFilled = Boolean(options?.keepFirst || options?.keepLast);

  const confirmDialog =
    open && options ? (
      <Create
        isOpen={open}
        onClose={() => close(false)}
        title={options.title}
        description={options.description}
        presentation="bottomSheet"
        showBackButton={false}
        showNextButton={!keepFilled}
        showCancelButton={!keepFilled}
        footerContent={
          keepFilled ? (
            <>
              {options.keepLast ? proceedButton : keepButton}
              {options.keepLast ? keepButton : proceedButton}
            </>
          ) : undefined
        }
        cancelButtonText={options.cancelText}
        onCancel={() => close(false)}
        nextButtonText={options.proceedText}
        onNext={() => close(true)}
        ariaLabel={options.ariaLabel ?? options.title}
      />
    ) : null;

  return { requestConfirm, confirmDialog };
}
