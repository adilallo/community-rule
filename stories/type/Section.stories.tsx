import Section from "../../app/components/type/Section";
import TextBlock from "../../app/components/type/TextBlock";

export default {
  title: "Components/Type/Section",
  component: Section,
  parameters: { layout: "padded" },
  argTypes: {
    categoryName: { control: "text" },
    children: { control: false },
  },
};

export const Default = {
  args: {
    categoryName: "Values",
    children: (
      <>
        <TextBlock
          title="Solidarity Forever"
          body={`“Change needs all of us.”

Food Not Bombs is not a charity. It is a project of solidarity.`}
        />
        <TextBlock
          title="Shared Leadership"
          body="Everyone coordinates, no one controls."
        />
      </>
    ),
  },
};
