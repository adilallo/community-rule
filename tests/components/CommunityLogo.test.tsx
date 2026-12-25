import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CommunityLogo from "../../app/components/asset/CommunityLogo";

describe("CommunityLogo", () => {
  it("draws the community's mark without a logo", () => {
    const { container } = render(
      <CommunityLogo src={null} name="Garden Coop" />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("G")).toBeInTheDocument();
  });

  it("draws the mark when the logo cannot be read", () => {
    const { container } = render(
      <CommunityLogo src="/api/uploads/gone" name="Garden Coop" />,
    );
    expect(screen.queryByText("G")).toBeNull();
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("G")).toBeInTheDocument();
  });
});
