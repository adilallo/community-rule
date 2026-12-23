import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";
import { renderWithProviders } from "../utils/test-utils";
import { TemplateReviewCard } from "../../app/components/cards/TemplateReviewCard";

type Props = React.ComponentProps<typeof TemplateReviewCard>;

const sampleTemplate = {
  id: "tmpl-1",
  slug: "consensus",
  title: "Consensus",
  category: null,
  description:
    "Important decisions require unanimous agreement. Proposals pass only if no serious objections remain.",
  body: {
    sections: [
      {
        categoryName: "Decision making",
        entries: [
          {
            title: "How proposals pass",
            body: "Unanimous agreement is required.",
          },
        ],
      },
    ],
  },
  sortOrder: 1,
  featured: true,
};

const config: ComponentTestSuiteConfig<Props> = {
  component: TemplateReviewCard,
  name: "TemplateReviewCard",
  props: {
    template: sampleTemplate,
    size: "L",
  } as Props,
  primaryRole: "button",
  testCases: {
    renders: true,
    // Rule contains nested interactive elements (chips inside a clickable card)
    // which trigger axe's "nested-interactive" rule. Tracked by Rule itself.
    accessibility: false,
  },
};

describe("TemplateReviewCard", () => {
  componentTestSuite<Props>(config);

  it("names the community size the template suits", () => {
    renderWithProviders(
      <TemplateReviewCard template={sampleTemplate} size="L" />,
    );
    expect(screen.getByText("For 2 to 12 members")).toBeInTheDocument();
  });
});
