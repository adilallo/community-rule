import { describe, expect, it } from "vitest";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useCreateFlowDialogHistory } from "../../app/(app)/create/hooks/useCreateFlowDialogHistory";
import { render, screen } from "../utils/test-utils";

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

describe("useCreateFlowDialogHistory", () => {
  it("closes the dialog on browser Back and stays on the page", async () => {
    const user = userEvent.setup();
    const startLength = window.history.length;
    render(<DialogProbe />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(window.history.length).toBeGreaterThan(startLength);

    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
