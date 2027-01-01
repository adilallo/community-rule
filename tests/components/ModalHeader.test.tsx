import { describe, expect, it, vi } from "vitest";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";
import { renderWithProviders, screen } from "../utils/test-utils";
import ModalHeader from "../../app/components/modals/ModalHeader";

type Props = React.ComponentProps<typeof ModalHeader>;

const config: ComponentTestSuiteConfig<Props> = {
  component: ModalHeader,
  name: "ModalHeader",
  props: {
    showCloseButton: true,
    showMoreOptionsButton: true,
    onClose: vi.fn(),
    onMoreOptions: vi.fn(),
  } as Props,
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
  },
};

describe("ModalHeader", () => {
  componentTestSuite<Props>(config);

  it("puts a given button after Close", () => {
    renderWithProviders(
      <ModalHeader
        showMoreOptionsButton={false}
        closeButtonAriaLabel="Close"
        action={<button type="button">Edit name and summary</button>}
      />,
    );
    const [close, action] = screen.getAllByRole("button");
    expect(close).toHaveAccessibleName("Close");
    expect(action).toHaveAccessibleName("Edit name and summary");
  });

  it("grows with a given button that wraps, 48 at the least", () => {
    renderWithProviders(
      <ModalHeader action={<button type="button">Edit</button>} />,
    );
    const action = screen.getByText("Edit").parentElement!;
    expect(action).toHaveClass("min-w-0");
    expect(action.parentElement).toHaveClass("min-h-12");
    expect(action.parentElement).not.toHaveClass("h-12");
  });
});
