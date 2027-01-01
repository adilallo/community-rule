import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";
import ModalFooter from "../../app/components/modals/ModalFooter";

type Props = React.ComponentProps<typeof ModalFooter>;

const config: ComponentTestSuiteConfig<Props> = {
  component: ModalFooter,
  name: "ModalFooter",
  props: {
    showBackButton: true,
    showNextButton: true,
    onBack: vi.fn(),
    onNext: vi.fn(),
    currentStep: 2,
    totalSteps: 4,
  } as Props,
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
  },
};

describe("ModalFooter", () => {
  componentTestSuite<Props>(config);

  it("renders Cancel left of Next in the trailing group", () => {
    const onCancel = vi.fn();
    const onNext = vi.fn();
    renderWithProviders(
      <ModalFooter
        showBackButton={false}
        showCancelButton
        showNextButton
        onCancel={onCancel}
        onNext={onNext}
        cancelButtonText="Cancel"
        nextButtonText="Add to Rule"
        stepper={false}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onNext).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Add to Rule" }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("draws every button at the medium size", () => {
    renderWithProviders(
      <ModalFooter
        showRemoveButton
        showCancelButton
        showNextButton
        nextButtonText="Done"
      />,
    );
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass("button-m");
    }
  });

  it("submits the named form from outside it", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    renderWithProviders(
      <>
        <form id="send-form" onSubmit={onSubmit} />
        <ModalFooter
          showNextButton
          nextButtonText="Send"
          nextButtonForm="send-form"
        />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("turns one button from Cancel into the main one and keeps it in place", () => {
    const onCancel = vi.fn();
    const onNext = vi.fn();
    const footer = (changed: boolean) => (
      <ModalFooter
        changed={changed}
        nextButtonText="Save"
        onCancel={onCancel}
        onNext={onNext}
      />
    );
    const { rerender } = renderWithProviders(footer(false));
    const button = screen.getByRole("button", { name: "Cancel" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    button.focus();
    fireEvent.click(button);
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(footer(true));
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
    expect(button).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      "You can save your changes.",
    );
    fireEvent.click(button);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("keeps an empty place for the error, then ties the words to the main button", () => {
    const footer = (error: string | null) => (
      <ModalFooter
        showCancelButton
        showNextButton
        nextButtonText="Delete draft"
        error={error}
      />
    );
    const { rerender } = renderWithProviders(footer(null));
    const button = screen.getByRole("button", { name: "Delete draft" });
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    expect(button).not.toHaveAttribute("aria-describedby");

    rerender(footer("The draft was not deleted."));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The draft was not deleted.",
    );
    expect(button).toHaveAccessibleDescription("The draft was not deleted.");
    expect(
      screen.getByRole("button", { name: "Cancel" }),
    ).not.toHaveAccessibleDescription();
  });

  it("ties given words to the main button, after an error", () => {
    const footer = (error: string | null) => (
      <>
        <p id="why">It is for another kind of group.</p>
        <ModalFooter
          showCancelButton
          showNextButton
          nextButtonText="Add to Rule"
          nextButtonDescribedBy="why"
          error={error}
        />
      </>
    );
    const { rerender } = renderWithProviders(footer(null));
    const button = screen.getByRole("button", { name: "Add to Rule" });
    expect(button).toHaveAccessibleDescription(
      "It is for another kind of group.",
    );
    rerender(footer("It was not added."));
    expect(button).toHaveAccessibleDescription(
      "It was not added. It is for another kind of group.",
    );
    expect(
      screen.getByRole("button", { name: "Cancel" }),
    ).not.toHaveAccessibleDescription();
  });

  it("gives focus back to the main button only when it was dropped", () => {
    const footer = (error: string | null) => (
      <>
        <input aria-label="Name" />
        <ModalFooter showNextButton error={error} />
      </>
    );
    const { rerender } = renderWithProviders(footer(null));
    const field = screen.getByRole("textbox", { name: "Name" });
    field.focus();
    rerender(footer("First."));
    expect(field).toHaveFocus();
    field.blur();
    rerender(footer("Second."));
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it.each([{ changed: true }, { showNextButton: true }])(
    "keeps focus and ignores presses while the main button works (%o)",
    (form) => {
      const onNext = vi.fn();
      const footer = (working: boolean) => (
        <ModalFooter
          {...form}
          nextButtonText="Send"
          nextButtonLoadingText="Sending"
          nextButtonLoading={working}
          onNext={onNext}
        />
      );
      const { rerender } = renderWithProviders(footer(false));
      const button = screen.getByRole("button", { name: "Send" });
      button.focus();
      rerender(footer(true));
      expect(button).toHaveFocus();
      expect(button).toBeEnabled();
      expect(button).toHaveAttribute("aria-busy", "true");
      expect(button).toHaveTextContent("Sending");
      fireEvent.click(button);
      expect(onNext).not.toHaveBeenCalled();
    },
  );

  it("has no place for an error in a dialog where nothing can fail", () => {
    renderWithProviders(<ModalFooter showNextButton />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
