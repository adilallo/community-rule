import { describe, expect, it, vi } from "vitest";
import { fireEvent, within } from "@testing-library/react";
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

  describe("leaving", () => {
    function open(onClose: () => void) {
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
    }
    const nameField = () =>
      screen.getByRole("textbox", { name: /what is your community called/i });
    const question = () =>
      screen.queryByRole("dialog", { name: "Leave Customize without saving?" });
    const pressOutside = () => {
      const overlay = screen.getByRole("dialog").parentElement!;
      fireEvent.pointerDown(overlay);
      fireEvent.pointerUp(overlay);
      fireEvent.click(overlay);
    };

    it.each([
      ["Escape", () => userEvent.keyboard("{Escape}")],
      [
        "Close",
        () => userEvent.click(screen.getByRole("button", { name: /close/i })),
      ],
      ["a press outside", async () => pressOutside()],
    ])("asks on %s once something is typed", async (_way, leave) => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      open(onClose);
      await user.type(nameField(), "Juniper Street");
      await leave();

      const asked = within(question()!);
      expect(
        asked.getByText("The answers you typed will be lost."),
      ).toBeInTheDocument();
      expect(
        asked
          .getAllByRole("button")
          .map((button) => button.textContent)
          .slice(-2),
      ).toEqual(["Leave", "Keep writing"]);
      expect(onClose).not.toHaveBeenCalled();

      await user.click(asked.getByRole("button", { name: "Keep writing" }));
      expect(question()).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(nameField()).toHaveValue("Juniper Street");

      await leave();
      await user.click(
        within(question()!).getByRole("button", { name: "Leave" }),
      );
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("keeps the answers on Escape in the question", async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      open(onClose);
      await user.type(nameField(), "Juniper Street");
      await user.keyboard("{Escape}");
      expect(question()).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(question()).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(nameField()).toHaveValue("Juniper Street");
      expect(nameField()).toHaveFocus();
    });

    it("does not ask when nothing changed", async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      open(onClose);
      await user.type(nameField(), "J");
      await user.clear(nameField());
      await user.keyboard("{Escape}");
      expect(question()).toBeNull();
      expect(onClose).toHaveBeenCalledOnce();
    });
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
