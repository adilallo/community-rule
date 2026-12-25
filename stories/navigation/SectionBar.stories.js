import SectionBar, {
  SECTION_BAR_ALIGN_OPTIONS,
  SECTION_BAR_PALETTE_OPTIONS,
} from "../../app/components/navigation/SectionBar";

const SECTIONS = ["Who we are", "Images", "Questions from the press"].map(
  (label, index) => ({ id: `story-section-${index}`, label }),
);

export default {
  title: "Components/Navigation/SectionBar",
  component: SectionBar,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Keeps the name of the section being read at the top of a long page. Scroll past the first heading to see it.",
      },
    },
  },
  args: { sections: SECTIONS, align: "page", palette: "default" },
  argTypes: {
    align: {
      control: { type: "select" },
      options: [...SECTION_BAR_ALIGN_OPTIONS],
    },
    palette: {
      control: { type: "select" },
      options: [...SECTION_BAR_PALETTE_OPTIONS],
    },
  },
  render: (args) => (
    <div
      style={{ "--section-surface": "#c9fef9" }}
      className={`h-[480px] overflow-y-auto ${args.palette === "inverse" ? "bg-[var(--section-surface)] text-[var(--color-content-invert-primary)]" : "bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]"}`}
    >
      <p className="page-container py-[var(--space-1800)]">
        Scroll down to the first section.
      </p>
      <SectionBar {...args} />
      {args.sections.map(({ id, label }) => (
        <section key={id} className="page-container min-h-[400px]">
          <h2 id={id} className="text-x-small-heading">
            {label}
          </h2>
        </section>
      ))}
    </div>
  ),
  tags: ["autodocs"],
};

export const Default = {};

export const OnALightPage = { args: { palette: "inverse" } };
