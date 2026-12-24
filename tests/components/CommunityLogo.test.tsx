import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CommunityLogo from "../../app/components/asset/CommunityLogo";

describe("CommunityLogo", () => {
  it("draws nothing without a logo", () => {
    const { container } = render(<CommunityLogo src={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("goes away when the logo cannot be read", () => {
    const { container } = render(<CommunityLogo src="/api/uploads/gone" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container).toBeEmptyDOMElement();
  });
});
