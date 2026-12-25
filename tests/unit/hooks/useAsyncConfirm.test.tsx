import { describe, expect, test } from "vitest";
import userEvent from "@testing-library/user-event";
import { useAsyncConfirm } from "../../../app/hooks/useAsyncConfirm";
import {
  renderWithProviders as render,
  screen,
} from "../../utils/test-utils";

const confirmCopy = {
  title: "Replace the draft in progress?",
  description: "Continue opens the saved draft.",
  proceedText: "Continue saved draft",
  cancelText: "Keep my draft",
};

function ConfirmHarness({
  apiRef,
}: {
  apiRef: { current: ReturnType<typeof useAsyncConfirm> | null };
}) {
  const api = useAsyncConfirm();
  apiRef.current = api;
  return api.confirmDialog;
}

describe("useAsyncConfirm", () => {
  test("a second request resolves false and leaves the first dialog", async () => {
    const user = userEvent.setup();
    const apiRef: { current: ReturnType<typeof useAsyncConfirm> | null } = {
      current: null,
    };
    render(<ConfirmHarness apiRef={apiRef} />);

    const first = apiRef.current!.requestConfirm(confirmCopy);
    const second = apiRef.current!.requestConfirm({
      ...confirmCopy,
      title: "Second",
    });

    await expect(second).resolves.toBe(false);
    expect(
      await screen.findByRole("dialog", { name: confirmCopy.title }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Second" })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: confirmCopy.proceedText }),
    );
    await expect(first).resolves.toBe(true);
  });

  test("keepFirst puts the button that keeps things first, on screen and in Tab order", async () => {
    const user = userEvent.setup();
    const apiRef: { current: ReturnType<typeof useAsyncConfirm> | null } = {
      current: null,
    };
    render(<ConfirmHarness apiRef={apiRef} />);

    const answer = apiRef.current!.requestConfirm({
      ...confirmCopy,
      keepFirst: true,
    });
    const keep = await screen.findByRole("button", {
      name: confirmCopy.cancelText,
    });
    const proceed = screen.getByRole("button", {
      name: confirmCopy.proceedText,
    });
    expect(
      keep.compareDocumentPosition(proceed) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    keep.focus();
    await user.tab();
    expect(proceed).toHaveFocus();

    await user.click(keep);
    await expect(answer).resolves.toBe(false);
  });
});
