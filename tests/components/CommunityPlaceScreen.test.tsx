import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { axe } from "jest-axe";
import { CommunityPlaceScreen } from "../../app/(app)/create/screens/text/CommunityPlaceScreen";
import type { SearchPlaces } from "../../app/(app)/create/hooks/usePlaceSearch";
import { CREATE_FLOW_TEXT_STEP_FORM_ID } from "../../app/(app)/create/utils/createFlowPaths";
import {
  placeAnswerFrom,
  type PlaceAnswer,
  type SavedPlace,
} from "../../app/(app)/create/utils/placeAnswer";
import type { CommunityPlace } from "../../lib/create/communityPlace";
import copy from "../../messages/en/create/community/communityPlace.json";
import {
  BOULDER_COLORADO,
  BOULDER_MONTANA,
  LEEDS,
  searchMadeUpPlaces,
} from "../fixtures/places";
import { renderWithProviders as render } from "../utils/test-utils";

const field = () => screen.getByRole<HTMLInputElement>("textbox");
const chip = (name: string) => screen.getByRole("button", { name });
const chips = () => screen.queryAllByRole("button").map((b) => b.textContent);
const spoken = (container: HTMLElement) =>
  container.querySelector("[aria-live]")?.textContent;
const type = (value: string) =>
  fireEvent.change(field(), { target: { value } });
const wait = (ms = 200) => act(() => vi.advanceTimersByTimeAsync(ms));
const enter = () => fireEvent.keyDown(field(), { key: "Enter" });

function setup({
  saved = {},
  searchPlaces = searchMadeUpPlaces,
  fromCard = false,
}: {
  saved?: SavedPlace;
  searchPlaces?: SearchPlaces;
  fromCard?: boolean;
} = {}) {
  const answers: PlaceAnswer[] = [];
  const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
    event.preventDefault(),
  );
  function Page() {
    const [answer, setAnswer] = useState(() => placeAnswerFrom(saved));
    return (
      <>
        <form id={CREATE_FLOW_TEXT_STEP_FORM_ID} onSubmit={onSubmit} />
        <CommunityPlaceScreen
          answer={answer}
          onAnswerChange={(next) => {
            answers.push(next);
            setAnswer(next);
          }}
          searchPlaces={searchPlaces}
          fromCard={fromCard}
        />
      </>
    );
  }
  const { container } = render(<Page />);
  return { container, onSubmit, last: () => answers.at(-1) };
}

/** A search whose answers arrive when the test says so. */
function searchByHand() {
  const asked: {
    text: string;
    signal: AbortSignal;
    answer: (_places: CommunityPlace[]) => Promise<void>;
  }[] = [];
  const searchPlaces: SearchPlaces = (text, signal) =>
    new Promise((resolve) => {
      asked.push({
        text,
        signal,
        answer: (places) => act(async () => resolve(places)),
      });
    });
  return { asked, searchPlaces };
}

describe("CommunityPlaceScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks for the place under its title", () => {
    setup();
    expect(field()).toHaveAccessibleName(copy.title);
    expect(field()).toHaveAccessibleDescription(copy.description);
    expect(field()).toHaveAttribute("placeholder", copy.placeholder);
    expect(field()).toHaveAttribute("maxlength", "200");
    expect(chips()).toEqual([]);
  });

  it("offers the matches after two letters and says how many", async () => {
    const searchPlaces = vi.fn(searchMadeUpPlaces);
    const { container } = setup({ searchPlaces });
    type("B");
    await wait();
    expect(searchPlaces).not.toHaveBeenCalled();
    type("Bo");
    await wait();
    expect(chips()).toEqual([
      "Boulder, Colorado",
      "Boulder County, Colorado",
      "Boulder City, Nevada",
      "Boulder, Montana",
    ]);
    expect(spoken(container)).toBe("4 places match.");
    type("Lee");
    await wait();
    expect(chips()).toEqual(["Leeds, United Kingdom"]);
    expect(spoken(container)).toBe("1 place matches.");
  });

  it("searches once for letters typed in one go", async () => {
    const searchPlaces = vi.fn(searchMadeUpPlaces);
    setup({ searchPlaces });
    for (const words of ["Bo", "Bou", "Boul"]) {
      type(words);
      await wait(100);
    }
    await wait();
    expect(searchPlaces).toHaveBeenCalledOnce();
    expect(searchPlaces.mock.calls[0][0]).toBe("Boul");
  });

  it("picks one place, leaves the focus on it, and lets go when typing", async () => {
    const { last } = setup();
    type("Bou");
    await wait();
    const montana = chip("Boulder, Montana");
    montana.focus();
    fireEvent.click(montana);
    expect(last()).toEqual({
      words: "Boulder, Montana",
      picked: BOULDER_MONTANA,
    });
    expect(field()).toHaveValue("Boulder, Montana");
    expect(montana).toHaveFocus();
    expect(montana).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(chip("Boulder, Colorado"));
    expect(montana).toHaveAttribute("aria-pressed", "false");
    expect(last()?.picked).toBe(BOULDER_COLORADO);

    type("Boulder, Colorad");
    expect(last()?.picked).toBeNull();
    expect(screen.queryByRole("button", { pressed: true })).toBeNull();
  });

  it("offers to keep words that are not on the list", async () => {
    const { container, last } = setup();
    type("Front Range $& ");
    await wait();
    const message =
      "Front Range $& is not on our list. Try a city or state. You can also keep what you wrote.";
    expect(screen.getAllByText(message)[0]).toBeVisible();
    expect(spoken(container)).toBe(message);
    const keep = chip("Keep Front Range $&");
    fireEvent.click(keep);
    expect(last()).toEqual({ words: "Front Range $&", picked: "own" });
    expect(keep).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the words that stand there, also before the next answer", async () => {
    const { container, last } = setup();
    type("Front");
    await wait();
    type("Front Range");
    expect(spoken(container)).toBe("");
    fireEvent.click(chip("Keep Front Range"));
    expect(last()?.words).toBe("Front Range");
  });

  it("does not call a new word missing before it was looked up", async () => {
    setup();
    type("Front");
    await wait();
    type("Bo");
    expect(chips()).toEqual([]);
    expect(screen.queryByText(/is not on our list/)).toBeNull();
    await wait();
    expect(chips()).toHaveLength(4);
  });

  it.each([
    [false, copy.searchFailed],
    [true, copy.searchFailedFromCard],
  ])(
    "says when the search fails (from the card: %s)",
    async (fromCard, text) => {
      const { container, last } = setup({
        fromCard,
        searchPlaces: () => Promise.reject(new Error("offline")),
      });
      type("Boulder");
      await wait();
      expect(spoken(container)).toBe(text);
      expect(screen.queryByText(/is not on our list/)).toBeNull();
      fireEvent.click(chip("Keep Boulder"));
      expect(last()).toEqual({ words: "Boulder", picked: "own" });
    },
  );

  it("gives up on a search that never answers", async () => {
    const { asked, searchPlaces } = searchByHand();
    const { container } = setup({ searchPlaces });
    type("Boulder");
    await wait();
    await wait(5000);
    expect(spoken(container)).toBe(copy.searchFailed);
    expect(asked[0].signal.aborted).toBe(true);
    await asked[0].answer([BOULDER_COLORADO]);
    expect(chips()).toEqual(["Keep Boulder"]);
  });

  it("looks again when the browser is back online", async () => {
    let online = false;
    const searchPlaces = vi.fn(async (text: string) => {
      if (!online) throw new Error("offline");
      return searchMadeUpPlaces(text);
    });
    const { container } = setup({ searchPlaces });
    type("Bou");
    await wait();
    expect(chips()).toEqual(["Keep Bou"]);

    online = true;
    fireEvent(window, new Event("online"));
    await wait();
    expect(chips()).toHaveLength(4);
    expect(spoken(container)).toBe("4 places match.");

    fireEvent(window, new Event("online"));
    await wait(1000);
    expect(searchPlaces).toHaveBeenCalledTimes(2);
  });

  it("does not look again once the words are kept", async () => {
    const searchPlaces = vi.fn(() => Promise.reject(new Error("offline")));
    setup({ searchPlaces });
    type("Bou");
    await wait();
    fireEvent.click(chip("Keep Bou"));
    fireEvent(window, new Event("online"));
    await wait(1000);
    expect(searchPlaces).toHaveBeenCalledOnce();
    expect(chip("Keep Bou")).toHaveAttribute("aria-pressed", "true");
  });

  it("drops an answer for older letters, in either order", async () => {
    const { asked, searchPlaces } = searchByHand();
    setup({ searchPlaces });
    type("Bo");
    await wait();
    type("Le");
    await wait();
    expect(asked.map(({ text }) => text)).toEqual(["Bo", "Le"]);
    expect(asked[0].signal.aborted).toBe(true);
    await asked[1].answer([LEEDS]);
    await asked[0].answer([BOULDER_COLORADO]);
    expect(chips()).toEqual(["Leeds, United Kingdom"]);
  });

  it("does not fill the list again after a pick", async () => {
    const { asked, searchPlaces } = searchByHand();
    setup({ searchPlaces });
    type("Bo");
    await wait();
    await asked[0].answer([BOULDER_COLORADO, BOULDER_MONTANA]);
    type("Bou");
    await wait();
    fireEvent.click(chip("Boulder, Colorado"));
    expect(asked[1].signal.aborted).toBe(true);
    await asked[1].answer([LEEDS]);
    await wait(1000);
    expect(chips()).toEqual(["Boulder, Colorado", "Boulder, Montana"]);
    expect(asked).toHaveLength(2);
  });

  it("clears the places with the field", async () => {
    const { last } = setup();
    type("Bou");
    await wait();
    type("");
    expect(chips()).toEqual([]);
    expect(last()).toEqual({ words: "", picked: null });
  });

  it("shows a place from before as picked", () => {
    setup({
      saved: {
        communityLocation: BOULDER_COLORADO.label,
        communityPlace: BOULDER_COLORADO,
      },
    });
    expect(field()).toHaveValue("Boulder, Colorado");
    expect(chip("Boulder, Colorado")).toHaveAttribute("aria-pressed", "true");
  });

  // jsdom has no layout. The browser test measures what these classes do.
  it("counts no places when it looks for the middle, and makes room for them after that in a short window", () => {
    setup({ saved: { communityLocation: "Front Range" } });
    const places = screen.getByRole("group", { name: copy.matchesLabel });
    const room = places.closest(".h-0");
    expect(room).toHaveClass("not-tall:in-data-held:h-auto");
    expect(room).not.toContainElement(field());
    expect(room?.closest("[data-held]")).not.toBeNull();
  });

  it("shows words from an older draft as kept, without a search", async () => {
    const searchPlaces = vi.fn(searchMadeUpPlaces);
    setup({ saved: { communityLocation: "Front Range" }, searchPlaces });
    await wait(1000);
    expect(field()).toHaveValue("Front Range");
    expect(chip("Keep Front Range")).toHaveAttribute("aria-pressed", "true");
    expect(searchPlaces).not.toHaveBeenCalled();
  });

  it("stops at 200 characters", () => {
    const { last } = setup();
    type("a".repeat(230));
    expect(last()?.words).toHaveLength(200);
  });

  it("goes on with Enter when the field is empty or a place is picked", async () => {
    const { onSubmit } = setup();
    enter();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    type("Lee");
    await wait();
    fireEvent.click(chip("Leeds, United Kingdom"));
    enter();
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it.each([
    [false, copy.tooShort, copy.notPicked],
    [true, copy.tooShortFromCard, copy.notPickedFromCard],
  ])(
    "says what is missing when Enter comes before a pick (from the card: %s)",
    async (fromCard, tooShort, notPicked) => {
      const { container, onSubmit } = setup({ fromCard });
      type("B");
      enter();
      expect(spoken(container)).toBe(tooShort);
      type("Bou");
      expect(spoken(container)).toBe("");
      await wait();
      enter();
      expect(spoken(container)).toBe(notPicked);
      expect(screen.getAllByText(notPicked)[0]).toBeVisible();
      fireEvent.click(chip("Boulder, Colorado"));
      expect(screen.queryByText(notPicked)).toBeNull();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("reads the reminder out again on a second Enter", () => {
    const { container } = setup();
    type("B");
    enter();
    const first = container.querySelector("[aria-live] > *");
    enter();
    const second = container.querySelector("[aria-live] > *");
    expect(second).toHaveTextContent(copy.tooShort);
    expect(second).not.toBe(first);
  });

  it("leaves Enter to a keyboard that is still composing a letter", () => {
    const { container, onSubmit } = setup();
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(spoken(container)).toBe("");
  });

  it("has no accessibility faults with places to pick", async () => {
    const { container } = setup();
    type("Bou");
    await wait();
    const group = screen.getByRole("group", { name: copy.matchesLabel });
    expect(within(group).getAllByRole("button")).toHaveLength(4);
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });
});
