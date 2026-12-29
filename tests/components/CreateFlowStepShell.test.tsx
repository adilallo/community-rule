import { describe, expect, it } from "vitest";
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
