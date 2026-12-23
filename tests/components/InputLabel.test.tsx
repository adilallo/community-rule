import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import InputLabel from "../../app/components/type/InputLabel";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type Props = React.ComponentProps<typeof InputLabel>;

const config: ComponentTestSuiteConfig<Props> = {
  component: InputLabel,
  name: "InputLabel",
  props: {
    label: "Test Label",
    hasHelpIcon: false,
    hasAsterisk: false,
    hasOptionalText: false,
    size: "s",
    palette: "default",
  } as Props,
  requiredProps: ["label"],
  optionalProps: {
    hasHelpIcon: true,
    hasAsterisk: true,
    hasOptionalText: true,
    size: "m",
    palette: "inverse",
  },
  primaryRole: undefined, // InputLabel is not directly interactive
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false, // Not directly interactive
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<Props>(config);

describe("InputLabel – behaviour specifics", () => {
  it("renders label text", () => {
    render(<InputLabel label="Test Label" />);
    expect(screen.getByText("Test Label")).toBeInTheDocument();
  });

  it("shows help icon when hasHelpIcon is true", () => {
    render(<InputLabel label="Test Label" hasHelpIcon />);
    expect(screen.getByRole("img", { name: "Help" })).toBeInTheDocument();
  });

  it("shows asterisk when hasAsterisk is true", () => {
    render(<InputLabel label="Test Label" hasAsterisk />);
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  it("shows the optional text when hasOptionalText is true", () => {
    render(<InputLabel label="Test Label" hasOptionalText />);
    expect(screen.getByText("Optional text")).toBeInTheDocument();
  });

  it("shows custom helper text", () => {
    render(<InputLabel label="Test Label" helperText="Custom helper" />);
    expect(screen.getByText("Custom helper")).toBeInTheDocument();
  });

  it("labels its control when htmlFor is set", () => {
    render(
      <>
        <InputLabel label="Test Label" htmlFor="field" />
        <input id="field" />
      </>,
    );
    expect(
      screen.getByRole("textbox", { name: "Test Label" }),
    ).toBeInTheDocument();
  });

  it("applies size s styling", () => {
    render(<InputLabel label="Test Label" size="s" />);
    const label = screen.getByText("Test Label");
    expect(label).toHaveClass("text-small-paragraph");
  });

  it("applies size m styling", () => {
    render(<InputLabel label="Test Label" size="m" />);
    const label = screen.getByText("Test Label");
    expect(label).toHaveClass("text-medium-paragraph");
  });

  it("applies default palette styling", () => {
    render(<InputLabel label="Test Label" palette="default" />);
    const label = screen.getByText("Test Label");
    expect(label).toHaveClass(
      "text-[color:var(--color-content-default-secondary)]",
    );
  });

  it("applies inverse palette styling", () => {
    render(<InputLabel label="Test Label" palette="inverse" />);
    const label = screen.getByText("Test Label");
    expect(label).toHaveClass(
      "text-[color:var(--color-content-invert-secondary)]",
    );
  });
});
