import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useCreateFlowDialogHistory } from "../../../app/(app)/create/hooks/useCreateFlowDialogHistory";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "../../utils/test-utils";

function DialogProbe() {
  const [open, setOpen] = useState(false);
  useCreateFlowDialogHistory(open, () => {
    setOpen(false);
  });
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open ? <div role="dialog">Value details</div> : null}
    </div>
  );
}

function TypingProbe() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  useCreateFlowDialogHistory(open, () => {
    setOpen(false);
  });
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open ? (
        <div role="dialog">
          <label>
            Draft
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}

/** Customize takes the place of the value, and closing it brings the value back. */
function SwapProbe() {
  const [shown, setShown] = useState<"value" | "customize" | null>(null);
  useCreateFlowDialogHistory(shown === "value", () => setShown(null));
  useCreateFlowDialogHistory(shown === "customize", () => setShown("value"));
  return (
    <div>
      <button type="button" onClick={() => setShown("value")}>
        Open
      </button>
      {shown === "value" ? (
        <div role="dialog" aria-label="Value">
          <button type="button" onClick={() => setShown("customize")}>
            Customize
          </button>
          <button type="button" onClick={() => setShown(null)}>
            Close
          </button>
        </div>
      ) : null}
      {shown === "customize" ? (
        <div role="dialog" aria-label="Customize" />
      ) : null}
    </div>
  );
}

/** Back asks first, as it does with changes that are not saved. */
function AskProbe() {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<(() => void) | null>(null);
  useCreateFlowDialogHistory(
    open,
    () =>
      new Promise<void>((resolve) => {
        setAnswer(() => resolve);
      }),
  );
  const finish = (close: boolean) => {
    if (close) setOpen(false);
    answer?.();
    setAnswer(null);
  };
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open ? <div role="dialog" aria-label="Words" /> : null}
      {answer ? (
        <div role="dialog" aria-label="Question">
          <button type="button" onClick={() => finish(false)}>
            Keep editing
          </button>
          <button type="button" onClick={() => finish(true)}>
            Discard
          </button>
        </div>
      ) : null}
    </div>
  );
}

function NestedProbe() {
  const [open, setOpen] = useState(false);
  useCreateFlowDialogHistory(open, () => setOpen(false));
  useCreateFlowDialogHistory(open, () => setOpen(false));
  return (
    <button type="button" onClick={() => setOpen(!open)}>
      Toggle
    </button>
  );
}

async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

async function pop() {
  await act(async () => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
}

async function wait(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("useCreateFlowDialogHistory", () => {
  afterEach(async () => {
    // An open dialog steps back in history as it unmounts. Let that wait run
    // out here, or the next test starts with a step still unanswered.
    cleanup();
    await Promise.resolve();
    if (vi.isFakeTimers()) vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("closes the dialog on browser Back and stays on the page", async () => {
    const user = userEvent.setup();
    const startLength = window.history.length;
    render(<DialogProbe />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(window.history.length).toBeGreaterThan(startLength);

    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("does not step back in history when onClose identity changes while the dialog is open", async () => {
    const user = userEvent.setup();
    const go = vi.spyOn(window.history, "go");
    render(<TypingProbe />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    go.mockClear();

    await user.type(screen.getByLabelText("Draft"), "hello");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(go).not.toHaveBeenCalled();

    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("when the browser goes back at a time of its own", () => {
    function mockHistory() {
      vi.useFakeTimers();
      return {
        go: vi.spyOn(window.history, "go").mockImplementation(() => {}),
        push: vi.spyOn(window.history, "pushState"),
      };
    }

    it("hands the entry to a dialog that takes another one's place", async () => {
      const { go, push } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Customize");
      expect(push).toHaveBeenCalledTimes(1);
      expect(go).not.toHaveBeenCalled();

      await pop();
      expect(screen.getByRole("dialog", { name: "Value" })).toBeInTheDocument();
      await pop();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("keeps a dialog open that opens before the answer, and the next Back closes it", async () => {
      const { go, push } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      expect(go).toHaveBeenCalledTimes(1);
      await press("Open");
      expect(push).toHaveBeenCalledTimes(1);

      await wait(300);
      await pop();
      expect(screen.getByRole("dialog", { name: "Value" })).toBeInTheDocument();
      expect(push).toHaveBeenCalledTimes(2);

      await pop();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("asks again on the next Back after Keep editing", async () => {
      const { go, push } = mockHistory();
      render(<AskProbe />);
      await press("Open");
      await pop();
      await press("Keep editing");
      expect(screen.getByRole("dialog", { name: "Words" })).toBeInTheDocument();
      expect(push).toHaveBeenCalledTimes(1);
      await wait(20);
      expect(push).toHaveBeenCalledTimes(2);

      await pop();
      await press("Discard");
      await wait(20);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      // Both Backs used up their entry, so there is none left to drop.
      expect(push).toHaveBeenCalledTimes(2);
      expect(go).not.toHaveBeenCalled();
    });

    it("goes back once when two dialogs close together", async () => {
      const { go } = mockHistory();
      render(<NestedProbe />);
      await press("Toggle");
      await press("Toggle");
      expect(go.mock.calls).toEqual([[-2]]);
    });

    it("does not swallow a Back when the answer never comes", async () => {
      mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await press("Open");
      await wait(1000);
      await pop();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
