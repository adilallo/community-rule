import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CommunityMark from "../../app/components/asset/CommunityMark";
import { communityMark } from "../../lib/create/communityMark";

describe("CommunityMark", () => {
  it("cuts the first letter out of the community's shape", () => {
    const { container } = render(<CommunityMark name="🌱 garden coop" />);
    const mask = container.querySelector("mask");
    expect(mask?.querySelector("text")).toHaveTextContent("G");
    const path = container.querySelector("path");
    expect(path).toHaveAttribute("mask", `url(#${mask?.id})`);
    expect(path).toHaveAttribute("d", communityMark("🌱 garden coop").shape);
  });

  it("leaves the shape whole for a name with no letter", () => {
    const { container } = render(<CommunityMark name="🌱" />);
    expect(container.querySelector("mask")).toBeNull();
    expect(container.querySelector("path")).not.toHaveAttribute("mask");
  });

  it("gives two marks on a page a hole of their own, and says nothing", () => {
    const { container } = render(
      <>
        <CommunityMark name="Garden Coop" />
        <CommunityMark name="Tool Library" />
      </>,
    );
    const ids = [...container.querySelectorAll("mask")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    container
      .querySelectorAll("svg")
      .forEach((svg) => expect(svg).toHaveAttribute("aria-hidden", "true"));
  });
});
