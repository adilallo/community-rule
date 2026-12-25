import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AlsoInAnthology from "../../app/(marketing)/blog/_components/AlsoInAnthology";
import ZineLink from "../../app/(marketing)/blog/_components/ZineLink";
import {
  ZINE_NUMBERS,
  zineHref,
  zinePdfHref,
  type ZineNumber,
} from "../../lib/zines";

const on = ZINE_NUMBERS.filter((number) => zinePdfHref(number));
const held = ZINE_NUMBERS.filter((number) => !zinePdfHref(number));

describe("links between the zines", () => {
  it.each(on)("%s in a sentence opens its page", (number) => {
    render(<ZineLink number={number}>its title</ZineLink>);
    expect(screen.getByRole("link", { name: "its title" })).toHaveAttribute(
      "href",
      zineHref(number),
    );
  });

  // Its address opens an older article on another subject.
  it.each(held)("%s, held back, is plain words", (number) => {
    const { container } = render(
      <ZineLink number={number as ZineNumber}>its title</ZineLink>,
    );
    expect(container).toHaveTextContent("its title");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("lists the other zines that are on, in order", () => {
    render(<AlsoInAnthology number="005" />);
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(on.filter((number) => number !== "005").map(zineHref));
    expect(
      screen.getByRole("link", { name: "010 Not All at Once" }),
    ).toBeVisible();
  });
});
