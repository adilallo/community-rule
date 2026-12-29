import React from "react";
import { describe, expect, it } from "vitest";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";
import FourQuestions from "../../app/components/sections/FourQuestions";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";
import messages from "../../messages/en/index";

type Props = React.ComponentProps<typeof FourQuestions>;

const copy = messages.pages.about.fourQuestions;

const config: ComponentTestSuiteConfig<Props> = {
  component: FourQuestions,
  name: "FourQuestions",
  props: {},
  optionalProps: { hasStats: false },
  primaryRole: "region",
  testCases: { renders: true, accessibility: true },
};
componentTestSuite<Props>(config);

const headings = () =>
  screen.getAllByRole("heading").map((heading) => heading.textContent);

describe("FourQuestions", () => {
  it("lists four questions that lead nowhere", () => {
    render(<FourQuestions />);
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    for (const name of [
      "How do you talk?",
      "Who belongs?",
      "How do you decide?",
      "What happens when you disagree?",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("has the figures right after the questions and the advice last", () => {
    render(<FourQuestions />);
    expect(headings().slice(-2)).toEqual([copy.statsHeading, copy.wishHeading]);
  });

  it("leaves out the figures with their heading", () => {
    render(<FourQuestions hasStats={false} />);
    expect(headings()).not.toContain(copy.statsHeading);
    expect(headings().at(-1)).toBe(copy.wishHeading);
    expect(screen.queryByText(copy.stats[0]!.value)).not.toBeInTheDocument();
  });
});
