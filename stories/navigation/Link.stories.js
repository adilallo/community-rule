import Link, {
  LINK_PALETTE_OPTIONS,
  LINK_TYPE_OPTIONS,
  LINK_VARIANT_OPTIONS,
} from "../../app/components/navigation/Link";

export default {
  title: "Components/Navigation/Link",
  component: Link,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Figma Navigation / Link (21861:21428). States are CSS-only (hover, focus-visible, active).",
      },
    },
  },
  argTypes: {
    type: {
      control: { type: "select" },
      options: LINK_TYPE_OPTIONS,
    },
    variant: {
      control: { type: "select" },
      options: LINK_VARIANT_OPTIONS,
    },
    palette: {
      control: { type: "select" },
      options: LINK_PALETTE_OPTIONS,
    },
    leadingIcon: { control: { type: "boolean" } },
    trailingIcon: { control: { type: "boolean" } },
    href: { control: { type: "text" } },
    children: { control: { type: "text" } },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    children: "Link Text",
    type: "primary",
    variant: "paragraph",
    palette: "default",
    href: "#",
  },
};

/**
 * Static grid: type × variant × palette (use browser :hover / Tab for states).
 */
export const Matrix = {
  render: () => (
    <div className="flex flex-col gap-8 p-6">
      <div>
        <p className="mb-3 font-inter text-sm text-[var(--color-content-default-secondary)]">
          Light background
        </p>
        <div className="flex flex-col gap-4 rounded-lg bg-white p-4">
          <div className="flex flex-wrap gap-6">
            <Link type="primary" variant="default" palette="default" href="#">
              Primary / default
            </Link>
            <Link type="primary" variant="paragraph" palette="default" href="#">
              Primary / paragraph
            </Link>
            <Link type="secondary" variant="default" palette="default" href="#">
              Secondary / default
            </Link>
            <Link
              type="secondary"
              variant="paragraph"
              palette="default"
              href="#"
            >
              Secondary / paragraph
            </Link>
          </div>
        </div>
      </div>
      <div>
        <p className="mb-3 font-inter text-sm text-[var(--color-content-default-secondary)]">
          Dark background
        </p>
        <div className="flex flex-col gap-4 rounded-lg bg-[var(--color-gray-800)] p-4">
          <div className="flex flex-wrap gap-6">
            <Link type="primary" variant="default" palette="inverse" href="#">
              Primary / default
            </Link>
            <Link type="primary" variant="paragraph" palette="inverse" href="#">
              Primary / paragraph
            </Link>
            <Link type="secondary" variant="default" palette="inverse" href="#">
              Secondary / default
            </Link>
            <Link
              type="secondary"
              variant="paragraph"
              palette="inverse"
              href="#"
            >
              Secondary / paragraph
            </Link>
          </div>
        </div>
      </div>
    </div>
  ),
};

export const AsButton = {
  args: {
    children: "Action",
    type: "primary",
    variant: "paragraph",
    palette: "default",
    onClick: () => {},
  },
};
