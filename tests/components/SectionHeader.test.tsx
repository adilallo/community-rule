import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SectionHeader from "../../app/components/type/SectionHeader";
import { componentTestSuite } from "../utils/componentTestSuite";

type SectionHeaderProps = React.ComponentProps<typeof SectionHeader>;

componentTestSuite<SectionHeaderProps>({
  component: SectionHeader,
  name: "SectionHeader",
  props: {
    title: "Title",
    subtitle: "Subtitle",
  } as SectionHeaderProps,
  requiredProps: ["title", "subtitle"],
  primaryRole: "heading",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
});

describe("SectionHeader layout", () => {
  it("splits the heading and its text into halves from 1024", () => {
    const { container } = render(
      <SectionHeader title="Popular templates" subtitle="Start here." />,
    );
    expect(container.firstElementChild).toHaveClass(
      "lg:grid-cols-2",
      "lg:items-baseline",
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "lg:max-w-[571px]",
    );
  });

  it("keeps the smaller phone text up to 639 when asked", () => {
    render(
      <SectionHeader
        title="Popular templates"
        subtitle="Start here."
        hasSmallPhoneText
      />,
    );
    expect(screen.getByRole("heading")).toHaveClass("md:text-large-heading");
    expect(screen.getByText("Start here.")).toHaveClass(
      "text-small-paragraph",
      "md:text-large-paragraph",
    );
  });
});
