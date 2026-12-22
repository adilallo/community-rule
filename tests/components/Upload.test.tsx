import React from "react";
import { describe, it, expect, vi } from "vitest";
import { createEvent, fireEvent, screen } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import Upload from "../../app/components/controls/Upload";
import { componentTestSuite } from "../utils/componentTestSuite";

type UploadProps = React.ComponentProps<typeof Upload>;

componentTestSuite<UploadProps>({
  component: Upload,
  name: "Upload",
  props: {
    label: "Upload",
    active: true,
  } as UploadProps,
  requiredProps: [],
  optionalProps: {
    label: "Upload",
    active: true,
    showHelpIcon: true,
    hintText: "Add image from your device",
  },
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: true,
  },
});

// Pure presentational; no provider context needed.
describe("Upload (behavioral tests)", () => {
  it("renders with active state by default", () => {
    render(<Upload label="Upload" />);
    const button = screen.getByRole("button", { name: /upload/i });
    expect(button).toHaveClass(
      "bg-[var(--color-surface-invert-primary)]",
    );
  });

  it("renders with inactive state when active is false", () => {
    render(<Upload label="Upload" active={false} />);
    const button = screen.getByRole("button", { name: /upload/i });
    expect(button).toHaveClass(
      "bg-[var(--color-surface-default-secondary)]",
    );
  });

  it("displays label when provided", () => {
    render(<Upload label="Upload files" />);
    expect(screen.getByText("Upload files")).toBeInTheDocument();
  });

  it("does not display label when not provided", () => {
    const { container } = render(<Upload />);
    const label = container.querySelector('[data-name="utility/Input label"]');
    expect(label).not.toBeInTheDocument();
  });

  it("shows help icon when showHelpIcon is true", () => {
    render(<Upload label="Upload" showHelpIcon={true} />);
    const helpIcon = screen.getByAltText("Help");
    expect(helpIcon).toBeInTheDocument();
  });

  it("hides help icon when showHelpIcon is false", () => {
    render(<Upload label="Upload" showHelpIcon={false} />);
    const helpIcon = screen.queryByAltText("Help");
    expect(helpIcon).not.toBeInTheDocument();
  });

  it("calls onClick when upload button is clicked", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Upload label="Upload" onClick={handleClick} />);
    const button = screen.getByRole("button", { name: /upload/i });
    await user.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("displays description text", () => {
    render(<Upload label="Upload" />);
    expect(
      screen.getByText(/Add image from your device/i),
    ).toBeInTheDocument();
  });

  it("applies active state styles correctly", () => {
    render(<Upload label="Upload" active={true} />);
    const descriptionText = screen.getByText(
      /Add image from your device/i,
    );
    const descriptionContainer = descriptionText.parentElement;
    expect(descriptionContainer).toHaveClass(
      "text-[color:var(--color-content-default-primary)]",
    );
  });

  it("applies inactive state styles correctly", () => {
    render(<Upload label="Upload" active={false} />);
    const descriptionText = screen.getByText(
      /Add image from your device/i,
    );
    const descriptionContainer = descriptionText.parentElement;
    expect(descriptionContainer).toHaveClass(
      "text-[color:var(--color-content-default-tertiary)]",
    );
  });

  it("shows a round preview, Replace, and filename when previewSrc is set", () => {
    render(
      <Upload
        previewSrc="blob:logo"
        previewAlt="Selected community logo preview"
        fileName="logo.png"
        buttonLabel="Replace"
      />,
    );
    expect(
      screen.getByRole("img", { name: "Selected community logo preview" }),
    ).toHaveAttribute("src", "blob:logo");
    expect(screen.getByRole("button", { name: "Replace" })).toBeInTheDocument();
    expect(screen.getByText("logo.png")).toBeInTheDocument();
  });

  it("prevents the browser from opening a dropped file and forwards it", () => {
    const onFiles = vi.fn();
    render(<Upload label="Upload" onFiles={onFiles} />);
    const zone = screen.getByText(/Add image from your device/i).closest("div")
      ?.parentElement;
    expect(zone).toBeTruthy();
    const file = new File(["x"], "logo.png", { type: "image/png" });
    const event = createEvent.drop(zone!);
    Object.defineProperty(event, "dataTransfer", {
      value: { files: [file] },
    });
    fireEvent(zone!, event);
    expect(event.defaultPrevented).toBe(true);
    expect(onFiles).toHaveBeenCalled();
  });

  it("uses a 140px error zone", () => {
    render(
      <Upload
        state="error"
        hintText="That file isn't a supported image. Renaming the extension isn't enough."
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("That file isn't a supported image");
    expect(alert).not.toHaveTextContent("PDF");
    expect(alert.parentElement?.className).toContain("h-[140px]");
  });

  it("does not announce the old file name on a failed replace", () => {
    render(
      <Upload
        state="error"
        hintText="That file isn't a supported image. Renaming the extension isn't enough."
        previewSrc="blob:logo"
        fileName="old-logo.png"
        statusMessage="That file isn't a supported image. Renaming the extension isn't enough."
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("That file isn't a supported image");
    expect(alert).not.toHaveTextContent("old-logo.png");
    expect(screen.getByRole("status")).toHaveTextContent(
      "That file isn't a supported image",
    );
    expect(screen.getByRole("status")).not.toHaveTextContent("old-logo.png");
  });

  it("keeps white hint text while uploading", () => {
    render(
      <Upload state="uploading" hintText="Uploading your logo" />,
    );
    const hint = screen.getByText("Uploading your logo").parentElement;
    expect(hint).toHaveClass("text-[color:var(--color-content-invert-primary)]");
  });

  it("shows the uploading hint, not the old file name, while replacing", () => {
    render(
      <Upload
        state="uploading"
        hintText="Uploading your logo"
        previewSrc="blob:logo"
        fileName="old-logo.png"
        buttonLabel="Replace"
      />,
    );
    expect(screen.getByText("Uploading your logo")).toBeInTheDocument();
    expect(screen.queryByText("old-logo.png")).not.toBeInTheDocument();
    expect(screen.getByText("Uploading your logo").parentElement).toHaveClass(
      "text-[color:var(--color-content-invert-primary)]",
    );
  });

  it("keeps drag-over while the pointer is still inside the zone", () => {
    render(<Upload label="Upload" />);
    const zone = screen.getByText(/Add image from your device/i).closest("div")
      ?.parentElement;
    expect(zone).toBeTruthy();
    const button = screen.getByRole("button", { name: /upload/i });
    fireEvent.dragOver(zone!);
    expect(zone!.className).toContain("border-[#fdfaa8]");
    const leaveInside = createEvent.dragLeave(zone!);
    Object.defineProperty(leaveInside, "relatedTarget", { value: button });
    fireEvent(zone!, leaveInside);
    expect(zone!.className).toContain("border-[#fdfaa8]");
    const leaveOutside = createEvent.dragLeave(zone!);
    Object.defineProperty(leaveOutside, "relatedTarget", {
      value: document.body,
    });
    fireEvent(zone!, leaveOutside);
    expect(zone!.className).not.toContain("border-[#fdfaa8]");
  });
});
