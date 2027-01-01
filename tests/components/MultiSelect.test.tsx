import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render } from "../utils/test-utils";
import MultiSelect from "../../app/components/controls/MultiSelect";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type Props = React.ComponentProps<typeof MultiSelect>;

const defaultChipOptions = [
  { id: "1", label: "Option 1", state: "unselected" as const },
  { id: "2", label: "Option 2", state: "selected" as const },
];

const config: ComponentTestSuiteConfig<Props> = {
  component: MultiSelect,
  name: "MultiSelect",
  props: {
    label: "Test Label",
    hasHelpIcon: false,
    size: "s",
    palette: "default",
    options: defaultChipOptions,
    hasAddButton: true,
    addButtonText: "",
  } as Props,
  requiredProps: ["options"],
  optionalProps: {
    label: "Optional Label",
    hasHelpIcon: true,
    size: "m",
    palette: "inverse",
    onChipClick: vi.fn(),
    onAddClick: vi.fn(),
    hasAddButton: false,
    addButtonText: "Add",
  },
  primaryRole: undefined, // MultiSelect contains multiple interactive elements
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false, // Complex component with multiple interactive elements
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<Props>(config);

describe("MultiSelect – behaviour specifics", () => {
  it("renders label when provided", () => {
    render(<MultiSelect options={defaultChipOptions} label="Test Label" />);
    expect(screen.getByText("Test Label")).toBeInTheDocument();
  });

  it("draws the question in medium weight", () => {
    render(<MultiSelect options={defaultChipOptions} label="Where you work" />);
    expect(
      screen.getByText("Where you work").closest("[class*='font-medium']"),
    ).not.toBeNull();
  });

  it("gives small chips 44 to press only when there is room around them", () => {
    const { rerender } = render(
      <MultiSelect options={defaultChipOptions} size="s" />,
    );
    const chip = () => screen.getByRole("button", { name: /Option 1/ });
    expect(chip()).not.toHaveClass("after:-inset-y-[7px]");
    rerender(<MultiSelect options={defaultChipOptions} size="s" gapSize="m" />);
    expect(chip()).toHaveClass("after:-inset-y-[7px]");
  });

  it("renders all chip options", () => {
    render(<MultiSelect options={defaultChipOptions} />);
    expect(screen.getByText("Option 1")).toBeInTheDocument();
    expect(screen.getByText("Option 2")).toBeInTheDocument();
  });

  it("names toggle chips Select/Deselect so they are not unnamed buttons", () => {
    render(<MultiSelect options={defaultChipOptions} />);
    expect(
      screen.getByRole("button", { name: "Select Option 1" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "Deselect Option 2" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("calls onChipClick when a chip is clicked", async () => {
    const handleChipClick = vi.fn();
    render(
      <MultiSelect
        options={defaultChipOptions}
        onChipClick={handleChipClick}
      />,
    );

    const chip = screen.getByText("Option 1");
    await userEvent.click(chip);

    expect(handleChipClick).toHaveBeenCalledWith("1");
  });

  it("calls onAddClick when add button is clicked", async () => {
    const handleAddClick = vi.fn();
    render(
      <MultiSelect
        options={defaultChipOptions}
        onAddClick={handleAddClick}
        hasAddButton={true}
        addButtonText="Add option"
      />,
    );

    const addButton = screen.getByRole("button", { name: "Add option" });
    await userEvent.click(addButton);

    expect(handleAddClick).toHaveBeenCalled();
  });

  it("calls onAddClick when icon-only add button is clicked", async () => {
    const handleAddClick = vi.fn();
    render(
      <MultiSelect
        options={defaultChipOptions}
        onAddClick={handleAddClick}
        hasAddButton={true}
        addButtonText=""
      />,
    );

    const addButton = screen.getByRole("button", { name: "Add option" });
    await userEvent.click(addButton);

    expect(handleAddClick).toHaveBeenCalled();
  });

  it("shows help icon when hasHelpIcon is true", () => {
    render(
      <MultiSelect
        options={defaultChipOptions}
        label="Test Label"
        hasHelpIcon
      />,
    );
    expect(screen.getByRole("img", { name: "Help" })).toBeInTheDocument();
  });

  it("does not show a help icon by default", () => {
    render(<MultiSelect options={defaultChipOptions} label="Test Label" />);
    expect(screen.queryByRole("img", { name: "Help" })).not.toBeInTheDocument();
  });

  it("disables leftover chips and add when maxSelections is reached", async () => {
    const handleChipClick = vi.fn();
    const handleAddClick = vi.fn();
    const options = [
      { id: "1", label: "One", state: "selected" as const },
      { id: "2", label: "Two", state: "selected" as const },
      { id: "3", label: "Three", state: "unselected" as const },
    ];
    render(
      <MultiSelect
        options={options}
        onChipClick={handleChipClick}
        onAddClick={handleAddClick}
        hasAddButton
        addButtonText="Add option"
        maxSelections={2}
        selectionCountText="2 of 2"
        limitReachedAnnouncement="Limit reached"
      />,
    );

    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Limit reached")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deselect One" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Select Three" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add option" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Select Three" }));
    await userEvent.click(screen.getByRole("button", { name: "Add option" }));
    expect(handleChipClick).not.toHaveBeenCalled();
    expect(handleAddClick).not.toHaveBeenCalled();
  });

  it("lets Tab reach an option that is unavailable, and nothing press it", async () => {
    const handleChipClick = vi.fn();
    render(
      <MultiSelect
        options={[
          { id: "1", label: "One", state: "disabled" },
          { id: "2", label: "Two", state: "unselected" },
        ]}
        onChipClick={handleChipClick}
        hasAddButton={false}
      />,
    );
    const one = screen.getByRole("button", { name: "Select One" });
    await userEvent.tab();
    expect(one).toHaveFocus();
    expect(one).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter} ");
    await userEvent.click(one);
    expect(handleChipClick).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Select Two" }));
    expect(handleChipClick).toHaveBeenCalledExactlyOnceWith("2");
  });

  it("renders add button text when provided", () => {
    render(
      <MultiSelect
        options={defaultChipOptions}
        hasAddButton={true}
        addButtonText="Add option"
      />,
    );
    expect(screen.getByText("Add option")).toBeInTheDocument();
  });

  it("does not render add button when hasAddButton is false", () => {
    render(<MultiSelect options={defaultChipOptions} hasAddButton={false} />);
    expect(
      screen.queryByRole("button", { name: /add/i }),
    ).not.toBeInTheDocument();
  });

  it("renders a count-only caption when hasFormHeader is off", () => {
    render(
      <MultiSelect
        options={defaultChipOptions}
        hasFormHeader={false}
        hasAddButton={false}
        selectionCountText="1 of 6 picked"
      />,
    );
    expect(screen.getByText("1 of 6 picked")).toHaveClass("text-x-small-label");
  });

  it("hides the add button while its field is open", () => {
    render(
      <MultiSelect
        options={[
          ...defaultChipOptions,
          { id: "custom-1", label: "", state: "custom" as const },
        ]}
        addButtonText="Add your own"
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Add your own" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Type to add" }),
    ).toBeInTheDocument();
  });

  it("handles custom chip confirm", async () => {
    const handleConfirm = vi.fn();
    const customOptions = [
      { id: "custom-1", label: "", state: "custom" as const },
    ];
    render(
      <MultiSelect
        options={customOptions}
        onCustomChipConfirm={handleConfirm}
      />,
    );

    // Type into the input first (check button is disabled until there's text)
    const input = screen.getByPlaceholderText("Type to add");
    await userEvent.type(input, "NewOption");

    // Now the check button should be enabled
    const checkButton = screen.getByRole("button", { name: "Confirm" });
    expect(checkButton).not.toBeDisabled();

    await userEvent.click(checkButton);

    expect(handleConfirm).toHaveBeenCalledWith("custom-1", "NewOption");
  });

  it("allows spaces in custom chip labels", async () => {
    const handleConfirm = vi.fn();
    const customOptions = [
      { id: "custom-1", label: "", state: "custom" as const },
    ];
    render(
      <MultiSelect
        options={customOptions}
        onCustomChipConfirm={handleConfirm}
      />,
    );

    const input = screen.getByPlaceholderText("Type to add");
    await userEvent.type(input, "Mutual aid network");

    const checkButton = screen.getByRole("button", { name: "Confirm" });
    await userEvent.click(checkButton);

    expect(handleConfirm).toHaveBeenCalledWith(
      "custom-1",
      "Mutual aid network",
    );
  });

  it("handles custom chip close", async () => {
    const handleClose = vi.fn();
    const customOptions = [
      { id: "custom-1", label: "", state: "custom" as const },
    ];
    render(
      <MultiSelect options={customOptions} onCustomChipClose={handleClose} />,
    );

    const closeButton = screen.getByRole("button", { name: "Close" });
    await userEvent.click(closeButton);

    expect(handleClose).toHaveBeenCalled();
  });

  it("shows a danger hint under the chips when errorMessage is set", () => {
    render(
      <MultiSelect
        options={defaultChipOptions}
        errorMessage="Pick one to continue."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Pick one to continue.",
    );
  });

  it("gives the error of a question with more under it a line of its own", () => {
    const group = (errorMessage?: string) => (
      <MultiSelect
        options={defaultChipOptions}
        errorLine="row"
        errorMessage={errorMessage}
      />
    );
    const { container, rerender } = render(group());
    const parts = container.firstElementChild!.childElementCount;
    rerender(group("Pick one to continue."));
    expect(container.firstElementChild!.childElementCount).toBe(parts + 1);
    expect(container.firstElementChild!.lastElementChild).toBe(
      screen.getByRole("alert"),
    );
  });

  it("gives the error of a last question no height", () => {
    const { container, rerender } = render(
      <MultiSelect options={defaultChipOptions} />,
    );
    const parts = container.firstElementChild!.childElementCount;
    rerender(
      <MultiSelect
        options={defaultChipOptions}
        errorMessage="Pick one to continue."
      />,
    );
    const room = container.firstElementChild!.lastElementChild!;
    expect(container.firstElementChild!.childElementCount).toBe(parts + 1);
    expect(room).toHaveClass("h-0", "-mt-[var(--space-300)]");
    expect(room).toContainElement(screen.getByRole("alert"));
  });

  it.each([
    ["s", "text-x-small-label"],
    ["m", "text-medium-label"],
  ] as const)("writes the hint and the error like the %s chips", (size, look) => {
    render(
      <MultiSelect
        label="Main kind"
        helperText="Pick one"
        errorMessage="Pick one to continue."
        size={size}
        options={defaultChipOptions}
      />,
    );
    expect(screen.getByText("Option 1").closest("button")).toHaveClass(look);
    expect(screen.getByText("Pick one")).toHaveClass(look);
    expect(screen.getByRole("alert")).toHaveClass(look);
  });

  it("hides no check mark in a chip nobody picked", () => {
    render(<MultiSelect options={defaultChipOptions} hasAddButton={false} />);
    const chip = screen.getByRole("button", { name: "Select Option 1" });
    expect(chip.querySelector("svg, img, .invisible, .opacity-0")).toBeNull();
    expect(chip).toHaveTextContent(/^Option 1$/);
  });

  it("shows helper text beside the label", () => {
    render(
      <MultiSelect
        label="Main kind"
        helperText="Pick one"
        options={defaultChipOptions}
      />,
    );
    expect(screen.getByText("Pick one")).toBeInTheDocument();
  });

  it.each([
    ["flag", "No agreement yet. Add one to finish.", 1],
    ["note", "No agreement yet for meetings.", 0],
  ])(
    "shows a %s in its own row under the chips",
    (prop, sentence, warningIcons) => {
      const { container } = render(
        <MultiSelect
          options={[]}
          hasAddButton
          addButtonText="Add card"
          {...{ [prop]: sentence }}
        />,
      );
      const row = screen.getByText(sentence).closest("p");
      const button = screen.getByRole("button", { name: "Add card" });
      expect(
        button.compareDocumentPosition(row!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(button.parentElement).not.toContainElement(row);
      expect(row?.querySelectorAll("svg, img")).toHaveLength(warningIcons);
      expect(container.querySelector('[role="alert"]')).toBeNull();
    },
  );

  it("writes only a note on a colored card in lighter ink", () => {
    const row = (props: { note?: string; flag?: string }) => {
      const { unmount } = render(
        <MultiSelect
          options={defaultChipOptions}
          palette="inverse"
          {...props}
        />,
      );
      const { className } = screen.getByText("No agreement yet.").closest("p")!;
      unmount();
      return className;
    };
    expect(row({ note: "No agreement yet." })).toContain("opacity-70");
    expect(row({ flag: "No agreement yet." })).not.toContain("opacity-70");
  });

  it("names add chips with a section-specific aria label", () => {
    render(
      <MultiSelect
        options={[{ id: "1", label: "Signal", state: "selected" }]}
        hasAddButton
        addButtonText="Add card"
        addButtonAriaLabel="Add a communication card"
        chipAriaMode="label"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Add a communication card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Signal" }),
    ).not.toHaveAttribute("aria-pressed");
    expect(
      screen.queryByRole("button", { name: "Select Signal" }),
    ).not.toBeInTheDocument();
  });

  it("names a value missing signals, not missing words", () => {
    render(
      <MultiSelect
        options={[
          {
            id: "1",
            label: "Accessibility",
            state: "selected",
            hasWarning: true,
            warningKind: "signals",
          },
        ]}
        hasAddButton={false}
        chipAriaMode="label"
      />,
    );
    expect(
      screen.getByRole("button", {
        name: "Accessibility, missing signals",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Accessibility, missing words",
      }),
    ).not.toBeInTheDocument();
  });
});
