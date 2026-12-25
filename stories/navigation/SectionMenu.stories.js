import SectionMenu from "../../app/components/navigation/SectionMenu";

const SECTIONS = [
  { id: "values", label: "Values" },
  { id: "communication", label: "Communication" },
  { id: "membership", label: "Membership" },
  { id: "kitchen", label: "How we share the kitchen on Juniper Street" },
];

export default {
  title: "Components/Navigation/SectionMenu",
  component: SectionMenu,
  parameters: {
    docs: {
      description: {
        component:
          "A section's name as a button that lists every section of the page. Choosing one moves to its heading.",
      },
    },
  },
  args: { sections: SECTIONS, currentId: "membership" },
  argTypes: {
    currentId: {
      control: { type: "select" },
      options: SECTIONS.map(({ id }) => id),
    },
    isHeading: { control: { type: "boolean" } },
  },
  decorators: [
    (Story) => (
      <div className="min-h-[320px] bg-[var(--color-teal-teal50,#c9fef9)] p-[var(--space-800)] text-[var(--color-content-invert-primary)]">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
};

export const Default = {};

export const AsHeading = {
  args: {
    isHeading: true,
    className: "font-bricolage-grotesque text-x-small-heading",
  },
};
