import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowTopNav from "../../app/components/navigation/CreateFlowTopNav";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

type CreateFlowTopNavProps = React.ComponentProps<typeof CreateFlowTopNav>;

const baseProps: CreateFlowTopNavProps = {};

const config: ComponentTestSuiteConfig<CreateFlowTopNavProps> = {
  component: CreateFlowTopNav,
  name: "CreateFlowTopNav",
  props: baseProps,
  requiredProps: [],
  optionalProps: {
    hasShare: true,
    hasExport: true,
    hasEdit: true,
    saveDraftOnExit: true,
    onShare: vi.fn(),
    onSelectExportFormat: vi.fn(),
    onEdit: vi.fn(),
    hasManageStakeholders: true,
    onManageStakeholders: vi.fn(),
    onExit: vi.fn(),
    className: "test-class",
  },
  primaryRole: "banner",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<CreateFlowTopNavProps>(config);

describe("CreateFlowTopNav (behavioral tests)", () => {
  it("renders Exit button by default", () => {
    render(<CreateFlowTopNav />);
    const exitButton = screen.getByRole("button", { name: "Exit" });
    expect(exitButton).toBeInTheDocument();
  });

  it("shows Save and exit when saveDraftOnExit is true", () => {
    render(<CreateFlowTopNav saveDraftOnExit={true} />);
    const exitButton = screen.getByRole("button", { name: "Save and exit" });
    expect(exitButton).toBeInTheDocument();
  });

  it.each([
    ["Download Markdown", "markdown"],
    ["Download PDF", "pdf"],
    ["Print", "print"],
  ] as const)(
    "opens export menu and calls onSelectExportFormat for %s",
    async (menuLabel, expectedFormat) => {
      const user = userEvent.setup();
      const handleExport = vi.fn();
      render(
        <CreateFlowTopNav
          hasExport={true}
          onSelectExportFormat={handleExport}
        />,
      );

      const exportButton = screen.getByRole("button", { name: "Export" });
      await user.click(exportButton);
      const item = screen.getByRole("menuitem", { name: menuLabel });
      await user.click(item);

      expect(handleExport).toHaveBeenCalledWith(expectedFormat);
    },
  );

  it("renders Share button when hasShare is true", () => {
    render(<CreateFlowTopNav hasShare={true} />);
    const shareButton = screen.getByRole("button", { name: "Share" });
    expect(shareButton).toBeInTheDocument();
  });

  it("does not render Share button when hasShare is false", () => {
    render(<CreateFlowTopNav hasShare={false} />);
    expect(
      screen.queryByRole("button", { name: "Share" }),
    ).not.toBeInTheDocument();
  });

  it("renders Export button when hasExport is true", () => {
    render(
      <CreateFlowTopNav
        hasExport={true}
        onSelectExportFormat={vi.fn()}
      />,
    );
    const exportButton = screen.getByRole("button", { name: "Export" });
    expect(exportButton).toBeInTheDocument();
  });

  it("renders Edit button when hasEdit is true", () => {
    render(<CreateFlowTopNav hasEdit={true} />);
    const editButton = screen.getByRole("button", { name: "Edit" });
    expect(editButton).toBeInTheDocument();
  });

  it("renders Manage Stakeholders when hasManageStakeholders is true", () => {
    render(
      <CreateFlowTopNav
        hasManageStakeholders={true}
        onManageStakeholders={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Invite your members" }),
    ).toBeInTheDocument();
  });

  it("calls onManageStakeholders when Manage Stakeholders is clicked", async () => {
    const user = userEvent.setup();
    const handler = vi.fn();
    render(
      <CreateFlowTopNav
        hasManageStakeholders={true}
        onManageStakeholders={handler}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: "Invite your members" }),
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("renders Duplicate button when hasDuplicate is true", () => {
    render(
      <CreateFlowTopNav
        hasDuplicate={true}
        duplicateLabel="Duplicate"
        duplicateAriaLabel="Duplicate"
        onDuplicate={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Duplicate" }),
    ).toBeInTheDocument();
  });

  it("uses exitLabel override when provided", () => {
    render(<CreateFlowTopNav exitLabel="Return" />);
    expect(screen.getByRole("button", { name: "Return" })).toBeInTheDocument();
  });

  it("calls onExit when Exit button is clicked", async () => {
    const user = userEvent.setup();
    const handleExit = vi.fn();
    render(<CreateFlowTopNav onExit={handleExit} />);

    const exitButton = screen.getByRole("button", { name: "Exit" });
    await user.click(exitButton);

    expect(handleExit).toHaveBeenCalledTimes(1);
  });
});

describe("CreateFlowTopNav header", () => {
  it("shows every action as a button on a phone", () => {
    const width = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 320,
    });
    render(
      <CreateFlowTopNav
        hasShare
        hasExport
        hasEdit
        exitLabel="Done"
        onSelectExportFormat={vi.fn()}
      />,
    );
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Share", "Export", "Edit", "Done"]);
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: width,
    });
  });

  it("takes names for pages outside the create flow", () => {
    render(
      <CreateFlowTopNav bannerAriaLabel="Rule" navAriaLabel="Rule actions" />,
    );
    expect(screen.getByRole("banner", { name: "Rule" })).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Rule actions" }),
    ).toBeInTheDocument();
  });
});

describe("CreateFlowTopNav Export menu keys", () => {
  const openMenu = async () => {
    const user = userEvent.setup();
    const onSelectExportFormat = vi.fn();
    render(
      <CreateFlowTopNav
        hasExport
        onSelectExportFormat={onSelectExportFormat}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Export" });
    trigger.focus();
    await user.keyboard("{Enter}");
    return { user, trigger, onSelectExportFormat };
  };
  const item = (name: string) => screen.getByRole("menuitem", { name });

  it("moves through the items with the arrow keys, Home and End", async () => {
    const { user } = await openMenu();
    expect(item("Download PDF")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("Download Markdown")).toHaveFocus();
    await user.keyboard("{End}");
    expect(item("Print")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("Download PDF")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(item("Print")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(item("Download PDF")).toHaveFocus();
  });

  it("closes on Escape with focus back on Export", async () => {
    const { user, trigger } = await openMenu();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes when Tab leaves it", async () => {
    const { user } = await openMenu();
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("is back on Export before the export starts", async () => {
    const { user, trigger, onSelectExportFormat } = await openMenu();
    onSelectExportFormat.mockImplementation(() =>
      expect(trigger).toHaveFocus(),
    );
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelectExportFormat).toHaveBeenCalledWith("markdown");
    expect(onSelectExportFormat).toHaveBeenCalledTimes(1);
  });
});
