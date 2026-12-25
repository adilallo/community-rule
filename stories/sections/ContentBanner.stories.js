import React from "react";
import ContentBanner from "../../app/components/sections/ContentBanner";
import kit from "../../messages/en/pages/kit.json";
import useCasesDetail from "../../messages/en/pages/useCasesDetail.json";

const mockBlogPost = {
  slug: "sample-article",
  frontmatter: {
    title: "Sample Article Title",
    description:
      "This is a sample article description that explains what the article covers.",
    author: "Sample Author",
    date: "2025-01-15",
    thumbnail: {
      horizontal: "digital-mediation-and-the-death-of-nuance-horizontal.svg",
      vertical: "digital-mediation-and-the-death-of-nuance-vertical.svg",
    },
    banner: {
      horizontal: "digital-mediation-and-the-death-of-nuance-section.svg",
    },
  },
  htmlContent:
    "<p>This is the main content of the sample article.</p><p>It has multiple paragraphs.</p>",
};

const guidePost = {
  slug: "__kit__",
  frontmatter: kit.banner,
  content: "",
  htmlContent: "",
  filePath: "messages/en/pages/kit.json",
  lastModified: new Date("2027-02-18"),
};

export default {
  title: "Components/Sections/ContentBanner",
  component: ContentBanner,
  parameters: {
    docs: {
      description: {
        component:
          "Section / ContentBanner — `article` variant for blog posts (thumbnail/banner imagery, icon, author, date); `guide` variant for static content pages (left: title + description, right: logo mark — Figma 22078:791901 + 22078:806960).",
      },
    },
    layout: "fullscreen",
  },
  argTypes: {
    post: {
      control: "object",
      description: "Blog post object with frontmatter and content",
    },
    variant: {
      control: "select",
      options: ["article", "guide", "useCase"],
    },
    rulePreview: {
      control: "object",
      description: "useCase variant only",
    },
  },
};

export const Article = {
  args: {
    post: mockBlogPost,
    variant: "article",
  },
};

const useCase = useCasesDetail.mutualAidColorado;

export const UseCase = {
  args: {
    post: { ...guidePost, frontmatter: useCase.banner },
    variant: "useCase",
    rulePreview: useCase.ruleCard,
    leadingImageAlt: useCase.leadingImage.alt,
    contentTone: "onLight",
  },
  decorators: [
    (Story) => (
      <div
        className="min-h-screen"
        style={{ background: "var(--color-content-default-brand-lavender)" }}
      >
        <Story />
      </div>
    ),
  ],
};

export const Guide = {
  args: {
    post: guidePost,
    variant: "guide",
    artSrc: "/assets/marketing/page-banners/privacy.webp",
    updatedLabel: "Last updated August 15, 2026.",
  },
  decorators: [
    (Story) => (
      <div className="section-tint [--section-surface:#f4f3f1]">
        <Story />
      </div>
    ),
  ],
};

export const NoBannerFallbackToThumbnail = {
  args: {
    post: {
      ...mockBlogPost,
      frontmatter: {
        ...mockBlogPost.frontmatter,
        banner: undefined,
      },
    },
  },
};

export const NoImagesFallbackToDefault = {
  args: {
    post: {
      ...mockBlogPost,
      frontmatter: {
        ...mockBlogPost.frontmatter,
        thumbnail: undefined,
        banner: undefined,
      },
    },
  },
};

export const LongTitle = {
  args: {
    post: {
      ...mockBlogPost,
      frontmatter: {
        ...mockBlogPost.frontmatter,
        title:
          "This is a Very Long Article Title That Tests How the Component Handles Extended Text",
        description:
          "This is a longer description that tests how the component handles extended text content and ensures proper wrapping and display.",
      },
    },
  },
};

export const DifferentAuthor = {
  args: {
    post: {
      ...mockBlogPost,
      frontmatter: {
        ...mockBlogPost.frontmatter,
        title: "Article by Different Author",
        author: "Another Author",
        date: "2025-02-20",
      },
    },
  },
};
