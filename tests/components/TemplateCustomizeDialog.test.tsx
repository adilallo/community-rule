import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { TemplateCustomizeDialog } from "../../app/(app)/create/components/TemplateCustomizeDialog";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import messages from "../../messages/en/index";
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

  it("asks for a deleted logo again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) =>
        path.startsWith("/api/uploads/")
          ? new Response(null, { status: 404 })
          : Response.json({ user: null }),
      ),
    );
    function WithLogo() {
      const { updateState } = useCreateFlow();
      useEffect(() => {
        updateState({ communityAvatarUrl: "/api/uploads/old" });
      }, [updateState]);
      return (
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
        />
      );
    }
    render(<WithLogo />);
    expect(
      await screen.findByText(messages.logoUpload.gone, {
        selector: "[role=status]",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.logoUpload.upload }),
    ).toBeInTheDocument();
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
          initialPlace={NO_PLACE}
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
