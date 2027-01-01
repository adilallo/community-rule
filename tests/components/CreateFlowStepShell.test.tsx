import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowStepShell,
  type CreateFlowTitleStart,
} from "../../app/(app)/create/components/CreateFlowStepShell";
import { renderWithProviders as render } from "../utils/test-utils";

/** The space above the step under 640, from 640 and from 1024. */
function topOf(titleStart?: CreateFlowTitleStart, hasOwnTopFromLg?: boolean) {
  const { container } = render(
    <CreateFlowStepShell
      titleStart={titleStart}
      hasOwnTopFromLg={hasOwnTopFromLg}
    >
      <h1>Heading</h1>
    </CreateFlowStepShell>,
  );
  return [...container.firstElementChild!.classList].filter((name) =>
    /(^|:)pt-/.test(name),
  );
}

describe("CreateFlowStepShell", () => {
  it.each([
    [undefined, ["pt-[39px]", "md:pt-[136px]", "lg:pt-[111px]"]],
    ["high", ["pt-[39px]", "md:pt-[43px]", "lg:pt-[43px]"]],
    ["highFromLg", ["pt-[39px]", "md:pt-[136px]", "lg:pt-[43px]"]],
  ] as const)("starts a title at one height per width: %s", (start, top) => {
    expect(topOf(start)).toEqual(top);
  });

  it("leaves the space from lg to halves that stand side by side", () => {
    expect(topOf("standard", true)).toEqual([
      "pt-[39px]",
      "md:pt-[136px]",
      "lg:pt-0",
    ]);
  });
});

/** Stands in for the browser: the space the stylesheet leaves above the content. */
function spaceFrom(spaces: { free: number; withNotices?: number }) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    // eslint-disable-next-line no-unused-vars -- `this` is the element measured
    function (this: HTMLElement) {
      const step = this.parentElement?.parentElement;
      if (this.tagName !== "SECTION" || !step) return { top: 50 } as DOMRect;
      const held = step.style.getPropertyValue("--create-flow-title-space");
      const notices = step.style.getPropertyValue(
        "--create-flow-notices-height",
      );
      const space =
        held && step.hasAttribute("data-held")
          ? parseFloat(held)
          : notices === "60px"
            ? spaces.withNotices!
            : spaces.free;
      return { top: 50 + space } as DOMRect;
    },
  );
}

const spaceAbove = (container: HTMLElement) =>
  (container.firstElementChild as HTMLElement).style;

describe("a centered step", () => {
  afterEach(() => vi.restoreAllMocks());

  const step = (more?: string) => (
    <CreateFlowStepShell titleStart="centered">
      <section>
        <h1>Heading</h1>
        {more ? <p>{more}</p> : null}
      </section>
    </CreateFlowStepShell>
  );

  it("holds the fixed height ready for a step too long for the middle", () => {
    const { container } = render(step());
    const shell = container.firstElementChild!;
    expect([...shell.classList]).toEqual(
      expect.arrayContaining([
        "[--standard-start:39px]",
        "md:[--standard-start:136px]",
        "lg:[--standard-start:111px]",
        "flex-wrap",
      ]),
    );
    expect(shell.firstElementChild).toHaveClass(
      "pt-[var(--create-flow-title-space,var(--standard-start))]",
      "pb-[var(--least-space)]",
    );
  });

  it("no longer wraps once its place is set, or a longer step would jump", () => {
    const { container } = render(step());
    expect(container.firstElementChild).toHaveAttribute("data-held");
    expect(container.firstElementChild).toHaveClass("data-held:flex-nowrap");
  });

  it("keeps its place when the step gets longer", () => {
    const spaces = { free: 238.5 };
    spaceFrom(spaces);
    const { container, rerender } = render(step());
    const style = spaceAbove(container);
    expect(style.getPropertyValue("--create-flow-title-space")).toBe("238.5px");

    spaces.free = 220;
    rerender(step("Enter a name."));
    expect(style.getPropertyValue("--create-flow-title-space")).toBe("238.5px");
  });

  it("finds the middle again when the window changes size", () => {
    const spaces = { free: 238.5 };
    spaceFrom(spaces);
    const { container } = render(step());

    spaces.free = 180;
    window.dispatchEvent(new Event("resize"));
    expect(
      spaceAbove(container).getPropertyValue("--create-flow-title-space"),
    ).toBe("180px");
  });

  it("does not count a message above the footer", () => {
    const notices = document.createElement("div");
    notices.id = "create-flow-notices";
    Object.defineProperty(notices, "offsetHeight", { value: 60 });
    document.body.append(notices);
    spaceFrom({ free: 208.5, withNotices: 238.5 });
    const { container } = render(step());
    const style = spaceAbove(container);
    expect(style.getPropertyValue("--create-flow-title-space")).toBe("238.5px");
    expect(style.getPropertyValue("--create-flow-notices-height")).toBe("");
    notices.remove();
  });

  it("stops listening when the step closes", () => {
    const removed = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(step());
    unmount();
    expect(removed).toHaveBeenCalledWith("resize", expect.any(Function));
  });
});
