import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FaqAccordion from "../../../app/components/sections/Accordion";

describe("FaqAccordion", () => {
  it("sits on the page grid with the list at the reading width", () => {
    const { container } = render(
      <FaqAccordion
        title="Get answers to your questions"
        items={[{ title: "What is CommunityRule, and who is it for?", answer: "Groups." }]}
      />,
    );

    const inner = container.querySelector("section > div");
    expect(inner).toHaveClass("page-container", "section-space", "heading-gap");
    expect(inner?.querySelector(".page-measure")).toBeInTheDocument();
  });

  it("opens the first question and leaves the rest closed", () => {
    render(
      <FaqAccordion
        title="Questions"
        items={[
          { title: "One", answer: "First answer" },
          { title: "Two", answer: "Second answer" },
        ]}
      />,
    );
    expect(screen.getByText("First answer")).toBeInTheDocument();
    expect(screen.queryByText("Second answer")).not.toBeInTheDocument();
  });

  it("can start with every row closed", () => {
    render(
      <FaqAccordion
        firstOpen={false}
        title="Questions"
        items={[{ title: "One", answer: "First answer" }]}
      />,
    );
    expect(screen.getByRole("button", { name: "One" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByText("First answer")).not.toBeInTheDocument();
  });

  it("puts the heading and its lead beside the rows when split", () => {
    render(
      <FaqAccordion
        id="questions"
        layout="split"
        title="Questions"
        lead="Any member can ask."
        items={[{ title: "One", answer: "First answer" }]}
      />,
    );
    const heading = screen.getByRole("heading", { name: "Questions" });
    expect(heading).toHaveAttribute("id", "questions");
    expect(heading.parentElement).toHaveTextContent("Any member can ask.");
    expect(heading.parentElement).toHaveClass("lg:col-span-4");
    expect(heading.parentElement?.parentElement).toHaveClass("page-cols");
  });
});
