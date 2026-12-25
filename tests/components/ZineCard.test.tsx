import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ZineCard from "../../app/components/content/ZineCard";
import { renderWithProviders as render } from "../utils/test-utils";

const props = {
  title: "A Zine",
  description: "What it is about.",
  date: "2027-02-18",
  href: "/blog/a-zine",
  card: {
    cover: "zines/000-card.svg",
    coverAlt: "A drawn cover",
    color: "#FFE800",
    minutes: 12,
  },
};

describe("ZineCard", () => {
  it("is one link with the title, the words and the cover", () => {
    render(<ZineCard {...props} />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/blog/a-zine");
    expect(
      within(link).getByRole("heading", { level: 3, name: "A Zine" }),
    ).toBeInTheDocument();
    expect(within(link).getByText("What it is about.")).toBeInTheDocument();
    expect(
      within(link).getByText("18 February 2027. 12 minute read"),
    ).toBeInTheDocument();
    expect(
      within(link).getByRole("img", { name: "A drawn cover" }),
    ).toHaveAttribute("src", "/content/blog/zines/000-card.svg");
  });

  it("gives the whole card the cover's color", () => {
    render(<ZineCard {...props} />);
    const link = screen.getByRole("link");
    expect(link.style.getPropertyValue("--zine-card")).toBe("#FFE800");
    expect(link).toHaveClass("bg-[var(--zine-card)]");
  });

  it("writes in white on a dark cover", () => {
    const { rerender } = render(<ZineCard {...props} />);
    expect(screen.getByRole("link")).toHaveClass(
      "text-[var(--color-content-invert-brand-navy)]",
    );
    rerender(
      <ZineCard {...props} card={{ ...props.card, lightWords: true }} />,
    );
    expect(screen.getByRole("link")).toHaveClass(
      "text-[var(--color-gray-000)]",
    );
  });

  it("leaves a cover without alt text to its title", () => {
    render(
      <ZineCard {...props} card={{ ...props.card, coverAlt: undefined }} />,
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("link").querySelector("img")).toHaveAttribute(
      "alt",
      "",
    );
  });

  it("shows the date alone without a reading time", () => {
    render(
      <ZineCard {...props} card={{ ...props.card, minutes: undefined }} />,
    );
    expect(screen.getByText("18 February 2027")).toBeInTheDocument();
  });

  it("swaps the title for a cover that says the same, at one width", () => {
    render(<ZineCard {...props} coverIsTitle />);
    const [above, beside] = screen.getAllByRole("heading", { name: "A Zine" });

    expect(above).toHaveClass("hidden", "md:block");
    expect(within(above).getByRole("img", { name: "A Zine" })).toHaveAttribute(
      "src",
      "/content/blog/zines/000-card.svg",
    );
    expect(beside).toHaveClass("md:hidden");
    expect(beside).toHaveTextContent("A Zine");
    const besideCover = screen.getByRole("link").querySelector("img[alt='']");
    expect(besideCover).toHaveClass("md:hidden");
  });
});
