import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AlsoInAnthology from "../../app/(marketing)/blog/_components/AlsoInAnthology";
import ZineLink from "../../app/(marketing)/blog/_components/ZineLink";
import { ZINE_NUMBERS, zineHref } from "../../lib/zines";

describe("links between the zines", () => {
  it.each(ZINE_NUMBERS)("%s in a sentence opens its page", (number) => {
    render(<ZineLink number={number}>its title</ZineLink>);
    expect(screen.getByRole("link", { name: "its title" })).toHaveAttribute(
      "href",
      zineHref(number),
    );
  });

  it("lists the other nine zines, in order", () => {
    render(<AlsoInAnthology number="005" />);
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(ZINE_NUMBERS.filter((number) => number !== "005").map(zineHref));
    expect(
      screen.getByRole("link", { name: "010 Not All at Once" }),
    ).toBeVisible();
  });
});
