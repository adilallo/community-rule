import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useCreateFlowDialogHistory } from "../../../app/(app)/create/hooks/useCreateFlowDialogHistory";
import { render, screen, waitFor } from "../../utils/test-utils";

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

describe("useCreateFlowDialogHistory", () => {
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

  it("does not history.back when onClose identity changes while the dialog is open", async () => {
    const user = userEvent.setup();
    const back = vi.spyOn(window.history, "back");
    render(<TypingProbe />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    back.mockClear();

    await user.type(screen.getByLabelText("Draft"), "hello");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(back).not.toHaveBeenCalled();

    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

});
