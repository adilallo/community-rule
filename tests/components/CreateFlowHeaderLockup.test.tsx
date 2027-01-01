import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CreateFlowHeaderLockup } from "../../app/(app)/create/components/CreateFlowHeaderLockup";

describe("CreateFlowHeaderLockup", () => {
  it("leaves the large title to the stylesheet, so a phone never paints it", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(
      <CreateFlowHeaderLockup title="Name" description="A line." />,
    );
    expect(box.querySelector("h1")).toHaveClass("text-medium-heading");
    expect(box.firstElementChild).toHaveClass("md:lockup-l");
  });

  it("keeps a size it is given at every width", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(
      <CreateFlowHeaderLockup title="Name" size="L" />,
    );
    expect(box.querySelector("h1")).toHaveClass("text-x-large-heading");
    expect(box.firstElementChild).not.toHaveClass("md:lockup-l");
  });
});
