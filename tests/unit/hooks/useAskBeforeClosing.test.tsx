import { describe, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useAskBeforeClosing } from "../../../app/hooks/useAskBeforeClosing";
import { renderWithProviders as render, screen } from "../../utils/test-utils";

function Harness({
  changed,
  onClose,
  words,
}: {
  changed: boolean;
  onClose: () => void;
  words?: Parameters<typeof useAskBeforeClosing>[2];
}) {
  const { requestClose, confirmDialog } = useAskBeforeClosing(
    changed,
    onClose,
    words,
  );
  return (
    <>
      <button type="button" onClick={requestClose}>
        Close
      </button>
      {confirmDialog}
    </>
  );
}

describe("useAskBeforeClosing", () => {
  test("closes at once when nothing changed", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness changed={false} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("asks first after a change, and closes only on Discard", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness changed onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(
      screen.getByRole("dialog", { name: "Discard unsaved changes?" }),
    ).toHaveTextContent("Your changes will be lost.");
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("takes its own words and keeps the shared ones for the rest", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        changed
        onClose={() => undefined}
        words={{ title: "Drop this part?" }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(
      screen.getByRole("dialog", { name: "Drop this part?" }),
    ).toHaveTextContent("Your changes will be lost.");
    expect(
      screen.getByRole("button", { name: "Keep editing" }),
    ).toBeInTheDocument();
  });

  test("puts the button that keeps things first when asked to", async () => {
    const user = userEvent.setup();
    render(
      <Harness changed onClose={() => undefined} words={{ keepFirst: true }} />,
    );

    await user.click(screen.getByRole("button", { name: "Close" }));

    const keep = screen.getByRole("button", { name: "Keep editing" });
    const discard = screen.getByRole("button", { name: "Discard" });
    expect(
      keep.compareDocumentPosition(discard) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
