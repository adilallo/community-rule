import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { installVisualViewport } from "../utils/visualViewport";
import Login from "../../app/components/modals/Login";

describe("Login", () => {
  const originalViewport = window.visualViewport;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: originalViewport,
    });
  });

  it("centers the dialog card horizontally on md+", async () => {
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Login content</p>
      </Login>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).toMatch(/\bmx-auto\b/);
    expect(dialog.parentElement).toHaveClass("items-center");
  });

  it("dims the page behind it by default (header overlay)", async () => {
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Login content</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const backdrop = screen.getByRole("dialog").parentElement;
    expect(backdrop).toHaveClass("bg-black/60");
  });

  it("uses solid backdrop when backdropVariant is solid (/login page)", async () => {
    renderWithProviders(
      <Login
        isOpen
        onClose={vi.fn()}
        ariaLabelledBy="login-modal-heading"
        backdropVariant="solid"
      >
        <p id="login-modal-heading">Login content</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const backdrop = screen.getByRole("dialog").parentElement;
    expect(backdrop).not.toHaveClass("bg-black/60");
  });

  it("renders dialog when open and portal is ready", async () => {
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Login content</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByText("Login content")).toBeInTheDocument();
  });

  it("does not render dialog when closed", () => {
    renderWithProviders(
      <Login
        isOpen={false}
        onClose={vi.fn()}
        ariaLabelledBy="login-modal-heading"
      >
        <p>Hidden</p>
      </Login>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("portals overlay outside the rendered subtree by default", async () => {
    const { container } = renderWithProviders(
      <div data-testid="inline-root">
        <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
          <p id="login-modal-heading">Portaled</p>
        </Login>
      </div>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const dialog = screen.getByRole("dialog");
    expect(
      container.querySelector('[data-testid="inline-root"]')?.contains(dialog),
    ).toBe(false);
  });

  it("calls onClose when close button is clicked", async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <Login isOpen onClose={onClose} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByLabelText("Close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <Login isOpen onClose={onClose} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on backdrop pointerup only when the press started on the scrim", async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <Login isOpen onClose={onClose} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const backdrop = screen.getByRole("dialog").parentElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole("dialog"));
    fireEvent.pointerUp(backdrop!);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(backdrop!);
    fireEvent.pointerUp(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(backdrop!);
    fireEvent.pointerUp(backdrop!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("locks body scroll while open", async () => {
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(document.body.style.overflow).toBe("hidden");
    });
  });

  it("renders belowCard outside the dialog card", async () => {
    renderWithProviders(
      <Login
        isOpen
        onClose={vi.fn()}
        ariaLabelledBy="login-modal-heading"
        belowCard={<a href="/">Back to home</a>}
      >
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(
      screen.getAllByRole("link", { name: /back to home/i }).length,
    ).toBeGreaterThan(0);
  });

  it("hides the header close control when showCloseButton is false", async () => {
    renderWithProviders(
      <Login
        isOpen
        onClose={vi.fn()}
        ariaLabelledBy="login-modal-heading"
        showCloseButton={false}
      >
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.queryByLabelText("Close")).not.toBeInTheDocument();
  });

  it("does not render a more-options kebab", async () => {
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Body</p>
      </Login>,
    );
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Close")).toBeInTheDocument();
    expect(screen.queryByLabelText("More options")).not.toBeInTheDocument();
  });

  it("pins the overlay to the visual viewport offset", async () => {
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: {
        height: 500,
        offsetTop: 80,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Login content</p>
      </Login>,
    );
    const backdrop = await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(dialog.parentElement).toHaveStyle({
        top: "80px",
        height: "500px",
      });
      return dialog.parentElement;
    });
    expect(backdrop).toHaveStyle({ bottom: "auto" });
  });

  it("follows the visible area while a phone keyboard opens, scrolls and closes", async () => {
    const viewport = installVisualViewport(844);
    renderWithProviders(
      <Login isOpen onClose={vi.fn()} ariaLabelledBy="login-modal-heading">
        <p id="login-modal-heading">Login content</p>
        <input aria-label="Email address" />
      </Login>,
    );
    const backdrop = (await screen.findByRole("dialog")).parentElement;
    expect(backdrop).toHaveStyle({ top: "0px", height: "844px" });

    viewport.change("resize", { height: 508 });
    expect(backdrop).toHaveStyle({ top: "0px", height: "508px" });

    viewport.change("scroll", { offsetTop: 120 });
    expect(backdrop).toHaveStyle({ top: "120px", height: "508px" });

    viewport.change("resize", { height: 422, offsetTop: 200, scale: 2 });
    expect(backdrop).toHaveStyle({ top: "0px", height: "844px" });

    viewport.change("resize", { height: 844, offsetTop: 0, scale: 1 });
    expect(backdrop).toHaveStyle({ top: "0px", height: "844px" });
  });
});
