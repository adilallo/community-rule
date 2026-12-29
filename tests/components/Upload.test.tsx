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
  } as UploadProps,
  requiredProps: [],
  optionalProps: {
    label: "Upload",
    hasHelpIcon: true,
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
  it("disables the button in the disabled and uploading states", () => {
    const { rerender } = render(<Upload label="Upload" />);
    expect(screen.getByRole("button", { name: /upload/i })).toBeEnabled();
    rerender(<Upload label="Upload" state="disabled" />);
    expect(screen.getByRole("button", { name: /upload/i })).toBeDisabled();
    rerender(<Upload label="Upload" state="uploading" />);
    expect(screen.getByRole("button", { name: /upload/i })).toBeDisabled();
  });

  it("draws the button at the size asked for", () => {
    const { rerender } = render(<Upload label="Upload" />);
    expect(screen.getByRole("button", { name: /upload/i })).toHaveClass(
      "button-l",
    );
    rerender(<Upload label="Upload" buttonSize="medium" />);
    expect(screen.getByRole("button", { name: /upload/i })).toHaveClass(
      "button-m",
    );
  });

  it("displays label when provided", () => {
    render(<Upload label="Upload files" />);
    expect(screen.getByText("Upload files")).toBeInTheDocument();
  });

  it("shows help icon when hasHelpIcon is true", () => {
    render(<Upload label="Upload" hasHelpIcon />);
    expect(screen.getByRole("img", { name: "Help" })).toBeInTheDocument();
  });

  it("hides help icon when hasHelpIcon is false", () => {
    render(<Upload label="Upload" hasHelpIcon={false} />);
    expect(screen.queryByRole("img", { name: "Help" })).not.toBeInTheDocument();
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

  it("grays the hint only when disabled", () => {
    const { rerender } = render(<Upload label="Upload" />);
    expect(screen.getByText(/Add image from your device/i)).toHaveClass(
      "text-[color:var(--color-content-default-primary)]",
    );
    rerender(<Upload label="Upload" state="disabled" />);
    expect(screen.getByText(/Add image from your device/i)).toHaveClass(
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

  it("does not offer to add a picture beside one whose name is unknown", () => {
    render(<Upload previewSrc="blob:logo" buttonLabel="Replace" />);
    expect(
      screen.queryByText("Add image from your device"),
    ).not.toBeInTheDocument();
  });

  it("offers to add a picture where one cannot load, until there is another", () => {
    const { rerender } = render(
      <Upload previewSrc="/api/uploads/closed" buttonLabel="Replace" />,
    );
    fireEvent.error(screen.getByRole("img"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Add image from your device")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();

    rerender(<Upload previewSrc="blob:next" buttonLabel="Replace" />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:next");
    expect(screen.getByRole("button", { name: "Replace" })).toBeInTheDocument();
  });

  it("prevents the browser from opening a dropped file and forwards it", () => {
    const onFiles = vi.fn();
    render(<Upload label="Upload" onFiles={onFiles} />);
    const zone = screen.getByText(/Add image from your device/i).parentElement;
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

  it("keeps the box at 128 with an error", () => {
    render(
      <Upload
        state="error"
        hintText="That file isn't a supported image. Renaming the extension isn't enough."
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("That file isn't a supported image");
    expect(alert).not.toHaveTextContent("PDF");
    expect(alert.parentElement?.className).toContain("min-h-[128px]");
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
    const hint = screen.getByText("Uploading your logo");
    expect(hint).toHaveClass("text-[color:var(--color-content-default-primary)]");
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
    expect(screen.getByText("Uploading your logo")).toHaveClass(
      "text-[color:var(--color-content-default-primary)]",
    );
  });

  it("keeps drag-over while the pointer is still inside the zone", () => {
    render(<Upload label="Upload" />);
    const zone = screen.getByText(/Add image from your device/i).parentElement;
    expect(zone).toBeTruthy();
    const button = screen.getByRole("button", { name: /upload/i });
    fireEvent.dragOver(zone!);
    expect(zone!.className).toContain("border-[var(--color-border-default-brand-primary)]");
    const leaveInside = createEvent.dragLeave(zone!);
    Object.defineProperty(leaveInside, "relatedTarget", { value: button });
    fireEvent(zone!, leaveInside);
    expect(zone!.className).toContain("border-[var(--color-border-default-brand-primary)]");
    const leaveOutside = createEvent.dragLeave(zone!);
    Object.defineProperty(leaveOutside, "relatedTarget", {
      value: document.body,
    });
    fireEvent(zone!, leaveOutside);
    expect(zone!.className).not.toContain("border-[var(--color-border-default-brand-primary)]");
  });

  it("describes the button with the hint beside it", () => {
    render(<Upload label="Logo" hintText="PNG or SVG" buttonLabel="Upload" />);
    expect(
      screen.getByRole("button", { name: /upload/i }),
    ).toHaveAccessibleDescription("PNG or SVG");
  });
});
