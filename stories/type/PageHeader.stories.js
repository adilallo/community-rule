import PageHeader from "../../app/components/type/PageHeader";
import learn from "../../messages/en/pages/learn.json";
import home from "../../messages/en/pages/home.json";

export default {
  title: "Components/Type/PageHeader",
  component: PageHeader,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Figma **Type / PageHeader** ([21004-15902](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=21004-15902)). Marketing hero: title, body, optional button.",
      },
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    title: home.featureGrid.title,
    description: home.featureGrid.subtitle,
    ctaText: learn.tripleStep.ctaText,
    ctaHref: learn.tripleStep.ctaHref,
  },
};

export const WithoutCta = {
  args: {
    title: "Headline only",
    description: "Supporting copy without a call to action.",
  },
};

/** Use cases header: free on phones, even lines to `lg`, then one line where it fits ([21004-24825](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=21004-24825&m=dev)). */
export const UseCasesMinimal = {
  args: {
    title: learn.pageHeader.title,
    headingAlign: "center",
    sectionMinimal: true,
    singleLineTitleFromLg: true,
  },
};
