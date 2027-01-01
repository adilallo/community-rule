import { afterEach, describe, expect, it, vi } from "vitest";
import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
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

/** A dialog on top of another, each with a state of its own. */
function TwoProbe() {
  const [lower, setLower] = useState(false);
  const [upper, setUpper] = useState(false);
  useCreateFlowDialogHistory(lower, () => setLower(false));
  useCreateFlowDialogHistory(upper, () => setUpper(false));
  return (
    <div>
      <button type="button" onClick={() => setLower(true)}>
        Open lower
      </button>
      <button type="button" onClick={() => setUpper(true)}>
        Open upper
      </button>
      {lower ? <div role="dialog" aria-label="Lower" /> : null}
      {upper ? (
        <div role="dialog" aria-label="Upper">
          <button type="button" onClick={() => setUpper(false)}>
            Close upper
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** The router: it shows the page gone back to before the hook hears of the Back. */
function ComeBackProbe() {
  const [onPage, setOnPage] = useState(true);
  const [asked, setAsked] = useState(0);
  useCreateFlowDialogHistory(onPage, () => setAsked((times) => times + 1));
  useLayoutEffect(() => {
    const show = () => flushSync(() => setOnPage(true));
    window.addEventListener("popstate", show, { capture: true });
    return () =>
      window.removeEventListener("popstate", show, { capture: true });
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        window.history.pushState({ nameOfPage: "next page" }, "");
        setOnPage(false);
      }}
    >
      Next page {asked}
    </button>
  );
}

async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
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

    window.history.back();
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

    window.history.back();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("when the browser goes back at a time of its own", () => {
    /** The browser's side: it moves only when a test says so. */
    function mockHistory() {
      vi.useFakeTimers();
      const page = { nameOfPage: "step" };
      const entries: unknown[] = [page];
      let at = 0;
      let asked = 0;
      const move = (delta: number) =>
        act(async () => {
          at += delta;
          window.dispatchEvent(new PopStateEvent("popstate"));
        });
      vi.spyOn(window.history, "state", "get").mockImplementation(
        () => entries[at],
      );
      return {
        go: vi.spyOn(window.history, "go").mockImplementation((delta) => {
          asked = delta ?? 0;
        }),
        push: vi
          .spyOn(window.history, "pushState")
          .mockImplementation((state) => {
            at += 1;
            entries.splice(at, entries.length, state);
          }),
        /** The person presses Back. */
        back: () => move(-1),
        /** The browser does what `go()` asked, and says so. */
        answer: () => move(asked),
        /** The browser does what `go()` asked without a `popstate`. */
        moveSilently: () => {
          at += asked;
        },
        isOnPage: () => entries[at] === page,
      };
    }

    it("hands the entry to a dialog that takes another one's place", async () => {
      const { go, push, back } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Customize");
      expect(push).toHaveBeenCalledTimes(1);
      expect(go).not.toHaveBeenCalled();

      await back();
      expect(screen.getByRole("dialog", { name: "Value" })).toBeInTheDocument();
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("keeps a dialog open that opens before the answer, and the next Back closes it", async () => {
      const { go, push, back, answer, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      expect(go).toHaveBeenCalledTimes(1);
      await press("Open");
      expect(push).toHaveBeenCalledTimes(1);

      await wait(300);
      await answer();
      expect(screen.getByRole("dialog", { name: "Value" })).toBeInTheDocument();
      expect(push).toHaveBeenCalledTimes(2);

      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);
    });

    it("asks again on the next Back after Keep editing", async () => {
      const { go, push, back } = mockHistory();
      render(<AskProbe />);
      await press("Open");
      await back();
      await press("Keep editing");
      expect(screen.getByRole("dialog", { name: "Words" })).toBeInTheDocument();
      expect(push).toHaveBeenCalledTimes(1);
      await wait(20);
      expect(push).toHaveBeenCalledTimes(2);

      await back();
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

    it("keeps using the same entry while the answer never comes", async () => {
      const { go, push, back, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      for (let i = 0; i < 3; i += 1) {
        await press("Close");
        await press("Open");
        await wait(1000);
      }
      expect(push).toHaveBeenCalledTimes(1);
      expect(go).toHaveBeenCalledTimes(1);

      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);
    });

    it("asks once when the answer never comes with nothing open, and the next dialog uses the entry", async () => {
      const { go, push, back, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await wait(5000);
      expect(go).toHaveBeenCalledTimes(1);
      expect(push).toHaveBeenCalledTimes(1);

      await press("Open");
      expect(push).toHaveBeenCalledTimes(1);
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);

      // The browser moved, so asking is safe again.
      await press("Open");
      await press("Close");
      expect(go).toHaveBeenCalledTimes(2);
    });

    it("keeps both entries when the answer never comes for the upper of two dialogs", async () => {
      const { go, push, back, answer, isOnPage } = mockHistory();
      render(<TwoProbe />);
      await press("Open lower");
      await press("Open upper");
      await press("Close upper");
      await wait(5000);
      expect(go.mock.calls).toEqual([[-1]]);

      await press("Open upper");
      expect(push).toHaveBeenCalledTimes(2);
      await back();
      expect(screen.queryByRole("dialog", { name: "Upper" })).toBeNull();
      expect(screen.getByRole("dialog", { name: "Lower" })).toBeInTheDocument();

      await press("Open upper");
      await press("Close upper");
      await wait(1000);
      // Back now leaves the upper entry, and closes the dialog that is open.
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await answer();
      expect(isOnPage()).toBe(true);
      expect(go.mock.calls).toEqual([[-1], [-1], [-1]]);
    });

    it("gives a dialog a new entry when the browser moved without saying so", async () => {
      const { go, push, back, moveSilently, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await press("Open");
      moveSilently();
      await wait(1000);
      expect(push).toHaveBeenCalledTimes(2);
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);

      await press("Open");
      await press("Close");
      expect(go).toHaveBeenCalledTimes(2);
    });

    it("takes an answer after the limit for a press on Back", async () => {
      const { push, back, answer, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await press("Open");
      await wait(1000);
      await answer();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);

      await press("Open");
      expect(push).toHaveBeenCalledTimes(2);
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);
    });

    it("forgets the entry when the answer comes late with nothing open", async () => {
      const { push, back, answer, isOnPage } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await wait(1000);
      await answer();
      expect(isOnPage()).toBe(true);

      await press("Open");
      expect(push).toHaveBeenCalledTimes(2);
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(isOnPage()).toBe(true);
    });

    it("does not ask on the Back that opens the page again, only on the next one", async () => {
      const { back } = mockHistory();
      render(<ComeBackProbe />);
      await press("Next page 0");
      await back();
      expect(screen.getByRole("button")).toHaveTextContent("Next page 0");

      await back();
      expect(screen.getByRole("button")).toHaveTextContent("Next page 1");
    });

    it("does not count an entry it left on another step", async () => {
      const { push, back } = mockHistory();
      render(<SwapProbe />);
      await press("Open");
      await press("Close");
      await wait(1000);
      window.history.pushState({ nameOfPage: "next step" }, "");
      push.mockClear();

      await press("Open");
      expect(push).toHaveBeenCalledTimes(1);
      await back();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(window.history.state).toEqual({ nameOfPage: "next step" });
    });
  });
});
