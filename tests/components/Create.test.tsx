import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { installVisualViewport } from "../utils/visualViewport";
import Create from "../../app/components/modals/Create";
import TextInput from "../../app/components/controls/TextInput";

type CreateProps = React.ComponentProps<typeof Create>;

function CreateOpenHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open create dialog
      </button>
      <Create
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Test Create Dialog"
        description="Test description"
      />
    </>
  );
}

describe("Create", () => {
  const defaultProps: CreateProps = {
    isOpen: true,
    onClose: vi.fn(),
    title: "Test Create Dialog",
    description: "Test description",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders when isOpen is true", () => {
    renderWithProviders(
      <Create {...defaultProps}>Create dialog content</Create>,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Test Create Dialog")).toBeInTheDocument();
    expect(screen.getByText("Create dialog content")).toBeInTheDocument();
  });

  it("does not render when isOpen is false", () => {
    renderWithProviders(<Create {...defaultProps} isOpen={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls onClose when close button is clicked", () => {
    const onClose = vi.fn();
    renderWithProviders(<Create {...defaultProps} onClose={onClose} />);
    const closeButton = screen.getByLabelText("Close");
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when ESC key is pressed", () => {
    const onClose = vi.fn();
    renderWithProviders(<Create {...defaultProps} onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when overlay press starts and ends on the scrim", () => {
    const onClose = vi.fn();
    renderWithProviders(<Create {...defaultProps} onClose={onClose} />);
    const overlay = screen.getByRole("dialog").parentElement!;
    fireEvent.pointerDown(overlay);
    fireEvent.pointerUp(overlay);
    fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dims the page with one 60% black scrim", () => {
    renderWithProviders(<Create {...defaultProps} />);
    expect(screen.getByRole("dialog").parentElement).toHaveClass(
      "before:bg-black/60",
    );
  });

  it("fills the screen on phones and is a centered card from md", () => {
    renderWithProviders(<Create {...defaultProps} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("h-full", "md:h-auto", "md:my-auto");
    expect(dialog.parentElement).toHaveClass("md:items-center");
  });

  it("stays at the bottom on phones as a bottom sheet", () => {
    renderWithProviders(
      <Create {...defaultProps} presentation="bottomSheet" />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).not.toHaveClass("h-full");
    expect(dialog.parentElement).toHaveClass("justify-end");
  });

  it("marks a window too short for a fixed title", () => {
    const original = window.visualViewport;
    const viewport = {
      height: 300,
      offsetTop: 0,
      scale: 1,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: viewport,
    });
    renderWithProviders(<Create {...defaultProps} />);
    const overlay = screen.getByRole("dialog").parentElement;
    expect(overlay).toHaveAttribute("data-short");
    expect(overlay).toHaveStyle({ height: "300px" });
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: original,
    });
  });

  it("follows the visible area while a phone keyboard opens, scrolls and closes", () => {
    const viewport = installVisualViewport(844);
    try {
      renderWithProviders(
        <Create {...defaultProps} showNextButton nextButtonText="Save">
          <TextInput label="Community name" />
        </Create>,
      );
      const overlay = screen.getByRole("dialog").parentElement;
      expect(overlay).toHaveStyle({ top: "0px", height: "844px" });

      viewport.change("resize", { height: 508 });
      expect(overlay).toHaveStyle({ top: "0px", height: "508px" });

      viewport.change("scroll", { offsetTop: 120 });
      expect(overlay).toHaveStyle({ top: "120px", height: "508px" });

      viewport.change("resize", { height: 844, offsetTop: 0 });
      expect(overlay).toHaveStyle({ top: "0px", height: "844px" });
      expect(overlay).not.toHaveAttribute("data-short");
    } finally {
      viewport.restore();
    }
  });

  it("scrolls the focused field back into view only when the keyboard opens", async () => {
    const viewport = installVisualViewport(844);
    const original = Element.prototype.scrollIntoView;
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderWithProviders(
        <Create {...defaultProps}>
          <TextInput label="Community name" />
        </Create>,
      );
      const field = screen.getByLabelText("Community name");
      act(() => field.focus());
      scrollIntoView.mockClear();

      viewport.change("resize", { height: 508 });
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
      expect(scrollIntoView.mock.instances[0]).toBe(field);

      viewport.change("scroll", { offsetTop: 120 });
      viewport.change("resize", { height: 844, offsetTop: 0 });
      viewport.change("resize", { height: 422, scale: 2 });
      await new Promise((resolve) => setTimeout(resolve, 60));
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    } finally {
      Element.prototype.scrollIntoView = original;
      viewport.restore();
    }
  });

  it("keeps its size while the reader pinch zooms", () => {
    const viewport = installVisualViewport(844);
    try {
      renderWithProviders(<Create {...defaultProps} />);
      const overlay = screen.getByRole("dialog").parentElement;
      viewport.change("resize", { height: 422, offsetTop: 200, scale: 2 });
      expect(overlay).toHaveStyle({ top: "0px", height: "844px" });
      expect(overlay).not.toHaveAttribute("data-short");
    } finally {
      viewport.restore();
    }
  });

  it("renders footer buttons when provided", () => {
    const onBack = vi.fn();
    const onNext = vi.fn();
    renderWithProviders(
      <Create
        {...defaultProps}
        showBackButton={true}
        showNextButton={true}
        onBack={onBack}
        onNext={onNext}
        backButtonText="Go Back"
        nextButtonText="Continue"
      />,
    );
    expect(screen.getByText("Go Back")).toBeInTheDocument();
    expect(screen.getByText("Continue")).toBeInTheDocument();
  });

  it("calls onBack when back button is clicked", () => {
    const onBack = vi.fn();
    renderWithProviders(
      <Create
        {...defaultProps}
        showBackButton={true}
        onBack={onBack}
        backButtonText="Back"
      />,
    );
    const backButton = screen.getByText("Back");
    fireEvent.click(backButton);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel when the trailing Cancel button is clicked", () => {
    const onCancel = vi.fn();
    renderWithProviders(
      <Create
        {...defaultProps}
        showBackButton={false}
        showCancelButton
        showNextButton
        onCancel={onCancel}
        cancelButtonText="Cancel"
        nextButtonText="Add to Rule"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "Add to Rule" }),
    ).toBeInTheDocument();
  });

  it("calls onNext when next button is clicked", () => {
    const onNext = vi.fn();
    renderWithProviders(
      <Create
        {...defaultProps}
        showNextButton={true}
        onNext={onNext}
        nextButtonText="Next"
      />,
    );
    const nextButton = screen.getByText("Next");
    fireEvent.click(nextButton);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("disables next button when nextButtonDisabled is true", () => {
    renderWithProviders(
      <Create
        {...defaultProps}
        showNextButton={true}
        nextButtonText="Next"
        nextButtonDisabled={true}
      />,
    );
    const nextButton = screen.getByText("Next");
    expect(nextButton).toBeDisabled();
  });

  it("renders stepper when currentStep and totalSteps are provided", () => {
    renderWithProviders(
      <Create {...defaultProps} currentStep={2} totalSteps={5} />,
    );
    // Find the stepper by its aria-label
    const stepper = screen.getByRole("progressbar", {
      name: "Step 2 of 5",
    });
    expect(stepper).toBeInTheDocument();
    expect(stepper).toHaveAttribute("aria-valuenow", "2");
    expect(stepper).toHaveAttribute("aria-valuemax", "5");
  });

  it("renders custom header when headerContent is provided", () => {
    renderWithProviders(
      <Create
        {...defaultProps}
        title="Default Title"
        description="Default description"
        headerContent={<span>Custom header</span>}
      />,
    );
    expect(screen.getByText("Custom header")).toBeInTheDocument();
    expect(screen.queryByText("Default Title")).not.toBeInTheDocument();
    expect(screen.queryByText("Default description")).not.toBeInTheDocument();
  });

  it("renders custom footer content", () => {
    renderWithProviders(
      <Create
        {...defaultProps}
        footerContent={<button>Custom Footer</button>}
      />,
    );
    expect(screen.getByText("Custom Footer")).toBeInTheDocument();
  });

  it("renders a danger Remove in the left footer when showRemoveButton is true", () => {
    const onRemove = vi.fn();
    renderWithProviders(
      <Create
        {...defaultProps}
        showBackButton={false}
        showRemoveButton
        onRemove={onRemove}
        showNextButton
        nextButtonText="Save"
      />,
    );
    const removeButton = screen.getByRole("button", { name: "Remove" });
    expect(removeButton).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Back" }),
    ).not.toBeInTheDocument();
    fireEvent.click(removeButton);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("prefers Remove over Back when both would occupy the left slot", () => {
    renderWithProviders(
      <Create
        {...defaultProps}
        showBackButton
        showRemoveButton
        onBack={vi.fn()}
        onRemove={vi.fn()}
        showNextButton
        nextButtonText="Save"
      />,
    );
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Back" }),
    ).not.toBeInTheDocument();
  });

  it("is 560 wide from md", () => {
    renderWithProviders(<Create {...defaultProps} />);
    expect(screen.getByRole("dialog")).toHaveClass("w-full", "md:w-[560px]");
  });

  it("has proper ARIA attributes", () => {
    renderWithProviders(
      <Create {...defaultProps} ariaLabel="Test create dialog" />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-label", "Test create dialog");
  });

  it("locks body scroll when open", () => {
    renderWithProviders(<Create {...defaultProps} />);
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("restores body scroll when closed", () => {
    const { rerender } = renderWithProviders(<Create {...defaultProps} />);
    expect(document.body.style.overflow).toBe("hidden");
    rerender(<Create {...defaultProps} isOpen={false} />);
    expect(document.body.style.overflow).toBe("");
  });

  it("restores focus to the control that opened it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CreateOpenHarness />);
    const trigger = screen.getByRole("button", { name: "Open create dialog" });
    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("restores focus to the clicked button when the click focused the box around it", () => {
    renderWithProviders(
      <main tabIndex={-1}>
        <CreateOpenHarness />
      </main>,
    );
    const opener = screen.getByRole("button", { name: "Open create dialog" });
    // What Safari does on a click.
    fireEvent.pointerDown(opener);
    act(() => screen.getByRole("main").focus());
    fireEvent.click(opener);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("keeps Tab in the dialog and skips buttons that are off", () => {
    renderWithProviders(
      <>
        <a href="#behind">Behind</a>
        <Create {...defaultProps} showBackButton nextButtonDisabled>
          <TextInput label="Test Input" />
        </Create>
      </>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    const back = screen.getByRole("button", { name: "Back" });
    expect(screen.getByLabelText("Test Input")).toHaveFocus();

    back.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(back).toHaveFocus();

    screen.getByRole("link", { name: "Behind" }).focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();
  });

  it("gives Escape to the top dialog alone and focus back to the one under it", async () => {
    const user = userEvent.setup();
    const onCloseLower = vi.fn();
    function TwoDialogs() {
      const [asking, setAsking] = useState(false);
      return (
        <>
          <Create {...defaultProps} title="Lower" onClose={onCloseLower}>
            <button type="button" onClick={() => setAsking(true)}>
              Ask
            </button>
          </Create>
          <Create
            {...defaultProps}
            title="Upper"
            isOpen={asking}
            onClose={() => setAsking(false)}
          />
        </>
      );
    }
    renderWithProviders(<TwoDialogs />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(screen.getByRole("dialog", { name: "Upper" })).toContainElement(
      document.activeElement as HTMLElement,
    );

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog", { name: "Upper" })).toBeNull();
    expect(onCloseLower).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Ask" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(onCloseLower).toHaveBeenCalledTimes(1);
  });

  it("scrolls the title with the content once the title leaves no room for it", () => {
    let measure = () => {};
    const heights = { body: 400, title: 360, content: 500 };
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          measure = () => act(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    renderWithProviders(
      <Create {...defaultProps}>
        <button type="button">A section</button>
      </Create>,
    );
    const section = screen.getByRole("button", { name: "A section" });
    const content = section.parentElement!;
    const body = section.closest("[data-dialog-body]")!;
    const title = content.parentElement!.previousElementSibling!;
    Object.defineProperties(body, {
      clientHeight: { get: () => heights.body },
    });
    Object.defineProperties(content, {
      offsetHeight: { get: () => heights.content },
    });
    title.getBoundingClientRect = () => new DOMRect(0, 0, 320, heights.title);
    section.scrollIntoView = vi.fn();
    section.focus();

    measure();
    expect(body).toHaveClass("overflow-y-auto");
    expect(content.parentElement).not.toHaveClass("overflow-y-auto");
    expect(content.parentElement).toHaveAttribute("tabindex", "0");
    expect(section.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });

    heights.title = 100;
    measure();
    expect(body).not.toHaveClass("overflow-y-auto");
    expect(content.parentElement).toHaveClass("overflow-y-auto");

    Object.assign(heights, { title: 360, content: 30 });
    measure();
    expect(body).not.toHaveClass("overflow-y-auto");
    vi.unstubAllGlobals();
  });
});
