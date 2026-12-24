import TripleStep from "../../app/components/type/TripleStep";
import learn from "../../messages/en/pages/learn.json";

export default {
  title: "Components/Type/TripleStep",
  component: TripleStep,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Figma **Section / Triple Step** ([22084-859405](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22084-859405&m=dev)); type baseline ([22112-871527](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22112-871527)). Headline uses **Large/Heading** from **md**; steps use **18px/22px** Bricolage medium + **Small/Paragraph** (14/20); outline CTA; **md+** right column is a 1:2 **`triple-step.svg`** frame flush to the section edge.",
      },
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: learn.tripleStep,
};
