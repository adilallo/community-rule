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
});
