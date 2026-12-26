import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { TemplateCustomizeDialog } from "../../app/(app)/create/components/TemplateCustomizeDialog";
import {
  BOULDER_COLORADO,
  LEEDS,
  searchMadeUpPlaces,
} from "../fixtures/places";

const NO_PLACE = {};

afterEach(() => vi.unstubAllGlobals());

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
        initialPlace={NO_PLACE}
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
        initialPlace={{ communityLocation: "Boulder" }}
        hideName
        hideLogo
        hideDescription
        hidePlace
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
        initialPlace={NO_PLACE}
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
      initialPlace: NO_PLACE,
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
        initialPlace={NO_PLACE}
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
      "Optional. It does not appear on your Rule.",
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
        initialPlace={NO_PLACE}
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

  describe("the place", () => {
    function openWithName(initialPlace: object = NO_PLACE) {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (_url: string, init: { body: string }) =>
          Response.json({
            places: await searchMadeUpPlaces(JSON.parse(init.body).text),
          }),
        ),
      );
      const onContinue = vi.fn();
      render(
        <TemplateCustomizeDialog
          isOpen
          templateTitle="Consensus"
          valuesCount={3}
          cardsCount={10}
          initialTitle="Juniper Street"
          initialDescription=""
          initialPlace={initialPlace}
          onClose={() => undefined}
          onContinue={onContinue}
        />,
      );
      const place = screen.getByRole("textbox", {
        name: /where is your community based/i,
      });
      const goOn = async () => {
        await userEvent.click(screen.getByRole("button", { name: "Continue" }));
        const { communityLocation, communityPlace } =
          onContinue.mock.lastCall![0];
        return { words: communityLocation, id: communityPlace?.id };
      };
      return { place, goOn, onContinue };
    }

    it("offers the same matches and passes on the one picked", async () => {
      const { place, goOn } = openWithName();
      await userEvent.type(place, "Lee");
      await userEvent.click(
        await screen.findByRole("button", { name: LEEDS.label }),
      );
      expect(await goOn()).toEqual({ words: LEEDS.label, id: LEEDS.id });
    });

    it("passes on words that were not picked as they were written", async () => {
      const { place, goOn } = openWithName();
      await userEvent.type(place, "Front Range");
      expect(await goOn()).toEqual({ words: "Front Range", id: undefined });
    });

    it("passes on a place from before untouched, and nothing once cleared", async () => {
      const { place, goOn } = openWithName({
        communityLocation: BOULDER_COLORADO.label,
        communityPlace: BOULDER_COLORADO,
      });
      expect(await goOn()).toEqual({
        words: BOULDER_COLORADO.label,
        id: BOULDER_COLORADO.id,
      });
      await userEvent.clear(place);
      expect(await goOn()).toEqual({ words: undefined, id: undefined });
    });

    it("asks for a pick on Enter instead of closing the dialog", async () => {
      const { place, onContinue } = openWithName();
      await userEvent.type(place, "Lee{Enter}");
      expect(onContinue).not.toHaveBeenCalled();
      expect(
        screen.getAllByText(/^No place is picked yet\. /),
      ).not.toHaveLength(0);
    });
  });
});
