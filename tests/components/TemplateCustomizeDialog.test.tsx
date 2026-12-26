import { describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { TemplateCustomizeDialog } from "../../app/(app)/create/components/TemplateCustomizeDialog";

describe("TemplateCustomizeDialog", () => {
  it("dims the page behind it like the other create-flow dialogs", () => {
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle=""
        initialDescription=""
        initialLocation=""
        onClose={() => undefined}
        onContinue={() => undefined}
      />,
    );

    expect(screen.getByRole("dialog").parentElement).toHaveClass(
      "before:bg-black/60",
    );
  });

  it("does not repeat name, logo, description, or place already answered", () => {
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle="Juniper Street"
        initialDescription="We share meals"
        initialLocation="Boulder"
        hideName
        hideLogo
        hideDescription
        hideLocation
        onClose={() => undefined}
        onContinue={() => undefined}
      />,
    );

    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Add a logo")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/what does your community do/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/where is your community based/i),
    ).not.toBeInTheDocument();
  });

  it("asks to discard unsaved words when the overlay is dismissed", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle=""
        initialDescription=""
        initialLocation=""
        onClose={onClose}
        onContinue={() => undefined}
      />,
    );

    await user.type(
      screen.getByRole("textbox", { name: /what is your community called/i }),
      "Juniper Street",
    );
    const overlay = screen.getByRole("dialog").parentElement;
    expect(overlay).not.toBeNull();
    fireEvent.pointerDown(overlay!);
    fireEvent.pointerUp(overlay!);
    fireEvent.click(overlay!);

    expect(
      await screen.findByRole("heading", {
        name: "Discard unsaved changes?",
      }),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(onClose).not.toHaveBeenCalled();
    expect(
      screen.getByRole("textbox", { name: /what is your community called/i }),
    ).toHaveValue("Juniper Street");
  });

  it("shows Cancel until there is a name, then Continue", async () => {
    const user = userEvent.setup();
    const props = {
      isOpen: true,
      templateTitle: "Consensus",
      valuesCount: 3,
      cardsCount: 10,
      initialDescription: "",
      initialLocation: "",
      onClose: vi.fn(),
      onContinue: vi.fn(),
    };
    const { unmount } = render(
      <TemplateCustomizeDialog {...props} initialTitle="" />,
    );
    const button = screen.getByRole("button", { name: "Cancel" });
    expect(button).toBeEnabled();
    await user.type(
      screen.getByRole("textbox", { name: /what is your community called/i }),
      "J",
    );
    expect(screen.getByRole("button", { name: "Continue" })).toBe(button);
    unmount();

    render(
      <TemplateCustomizeDialog {...props} initialTitle="Juniper Street" />,
    );
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("links each hint to its field and counts the characters", async () => {
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle=""
        initialDescription=""
        initialLocation=""
        onClose={() => undefined}
        onContinue={() => undefined}
      />,
    );
    const name = screen.getByRole("textbox", {
      name: /what is your community called/i,
    });
    const nameHintId = name.getAttribute("aria-describedby");
    expect(document.getElementById(nameHintId!)).toHaveTextContent(
      "You can change this later. 0/48",
    );
    const about = screen.getByRole("textbox", {
      name: /what does your community do/i,
    });
    expect(screen.queryByText("0/200")).toBeNull();
    await userEvent.type(about, "Meals");
    expect(about).toHaveAccessibleDescription("5/200");
    const location = screen.getByRole("textbox", {
      name: /where is your community based/i,
    });
    const locationHintId = location.getAttribute("aria-describedby");
    expect(document.getElementById(locationHintId!)).toHaveTextContent(
      "Optional. A city or region is enough.",
    );
  });

  it("goes back to an empty name instead of continuing", async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(
      <TemplateCustomizeDialog
        isOpen
        templateTitle="Consensus"
        valuesCount={3}
        cardsCount={10}
        initialTitle=""
        initialDescription=""
        initialLocation=""
        onClose={() => undefined}
        onContinue={onContinue}
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: /where is your community based/i }),
      "Boulder",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onContinue).not.toHaveBeenCalled();
    const name = screen.getByRole("textbox", {
      name: /what is your community called/i,
    });
    expect(name).toHaveFocus();
    expect(name).toBeInvalid();
  });
});
