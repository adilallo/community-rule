import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useKeepPlaceOnLayoutSwitch } from "../../../app/(app)/create/hooks/useKeepPlaceOnLayoutSwitch";
import { render } from "../../utils/test-utils";

type RectPatch = Partial<DOMRect>;

function mockRect(el: Element, rect: RectPatch) {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: rect.top ?? 0,
    width: 100,
    height: (rect.bottom ?? 40) - (rect.top ?? 0),
    top: rect.top ?? 0,
    left: 0,
    right: 100,
    bottom: rect.bottom ?? 40,
    toJSON() {
      return {};
    },
  } as DOMRect);
}

function ChipProbe() {
  useKeepPlaceOnLayoutSwitch({
    enabled: true,
    scrollSelector: "[data-create-flow-keep-place-scroll]",
    itemSelector: "button[data-card-id]",
  });
  return (
    <div data-create-flow-keep-place-scroll>
      <button type="button" data-card-id="chip-a">
        Alpha
      </button>
      <button type="button" data-card-id="chip-b">
        Beta
      </button>
    </div>
  );
}

function HeadingProbe() {
  useKeepPlaceOnLayoutSwitch({
    enabled: true,
    scrollSelector: "[data-create-flow-rule-column]",
    itemSelector: "h1, [data-keep-place-id]",
  });
  return (
    <div data-create-flow-rule-column>
      <h1>Finished Rule</h1>
      <p data-keep-place-id="later">Later section</p>
    </div>
  );
}

describe("useKeepPlaceOnLayoutSwitch", () => {
  const changeListeners: Array<() => void> = [];
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    changeListeners.length = 0;
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener(_type: string, listener: EventListener) {
        changeListeners.push(listener as () => void);
      },
      removeEventListener(_type: string, listener: EventListener) {
        const index = changeListeners.indexOf(listener as () => void);
        if (index >= 0) changeListeners.splice(index, 1);
      },
      dispatchEvent() {
        return true;
      },
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.matchMedia = originalMatchMedia;
  });

  it("keeps the 1023 chip in view after the 1024 layout flip, not the new first item", () => {
    const { container } = render(<ChipProbe />);
    const root = container.querySelector(
      "[data-create-flow-keep-place-scroll]",
    ) as HTMLElement;
    const chipA = container.querySelector(
      "[data-card-id='chip-a']",
    ) as HTMLElement;
    const chipB = container.querySelector(
      "[data-card-id='chip-b']",
    ) as HTMLElement;
    const scrollA = vi.fn();
    const scrollB = vi.fn();
    chipA.scrollIntoView = scrollA;
    chipB.scrollIntoView = scrollB;

    mockRect(root, { top: 0, bottom: 400 });
    mockRect(chipA, { top: 20, bottom: 60 });
    mockRect(chipB, { top: 80, bottom: 120 });
    root.dispatchEvent(new Event("scroll"));

    mockRect(chipA, { top: -40, bottom: 0 });
    mockRect(chipB, { top: 10, bottom: 50 });
    window.dispatchEvent(new Event("resize"));
    for (const onChange of changeListeners) onChange();

    expect(scrollA).toHaveBeenCalled();
    expect(scrollB).not.toHaveBeenCalled();
  });

  it("keeps the 1024 chip in view after shrinking back across 1023", () => {
    const { container } = render(<ChipProbe />);
    const root = container.querySelector(
      "[data-create-flow-keep-place-scroll]",
    ) as HTMLElement;
    const chipA = container.querySelector(
      "[data-card-id='chip-a']",
    ) as HTMLElement;
    const chipB = container.querySelector(
      "[data-card-id='chip-b']",
    ) as HTMLElement;
    const scrollA = vi.fn();
    const scrollB = vi.fn();
    chipA.scrollIntoView = scrollA;
    chipB.scrollIntoView = scrollB;

    mockRect(root, { top: 0, bottom: 400 });
    mockRect(chipA, { top: -40, bottom: 0 });
    mockRect(chipB, { top: 10, bottom: 50 });
    root.dispatchEvent(new Event("scroll"));

    mockRect(chipA, { top: 20, bottom: 60 });
    mockRect(chipB, { top: 80, bottom: 120 });
    window.dispatchEvent(new Event("resize"));
    for (const onChange of changeListeners) onChange();

    expect(scrollB).toHaveBeenCalled();
    expect(scrollA).not.toHaveBeenCalled();
  });

  it("keeps the Finished Rule heading in view across the 639 / 640 flip", () => {
    const { container } = render(<HeadingProbe />);
    const root = container.querySelector(
      "[data-create-flow-rule-column]",
    ) as HTMLElement;
    const heading = container.querySelector("h1") as HTMLElement;
    const later = container.querySelector(
      "[data-keep-place-id='later']",
    ) as HTMLElement;
    const scrollHeading = vi.fn();
    const scrollLater = vi.fn();
    heading.scrollIntoView = scrollHeading;
    later.scrollIntoView = scrollLater;

    mockRect(root, { top: 0, bottom: 400 });
    mockRect(heading, { top: 16, bottom: 64 });
    mockRect(later, { top: 80, bottom: 120 });
    root.dispatchEvent(new Event("scroll"));

    mockRect(heading, { top: -48, bottom: 0 });
    mockRect(later, { top: 12, bottom: 52 });
    window.dispatchEvent(new Event("resize"));
    for (const onChange of changeListeners) onChange();

    expect(scrollHeading).toHaveBeenCalled();
    expect(scrollLater).not.toHaveBeenCalled();
  });
});
