import LogoWall from "../../app/components/sections/LogoWall";

export default {
  title: "Components/Sections/LogoWall",
  component: LogoWall,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: `Home Logo Wall: six marks (Food Not Bombs, START.COOP, Metagov, Boulder County Street Medics, Mutual Aid Colorado, University of Colorado Boulder) with no heading.

## Responsive Behavior

- **Mobile**: two columns
- **SM+**: three columns
- **MD+**: one row across the page

## Props

- **logos** (optional): Array of logo objects with src, alt, and size properties. If not provided, uses the six marks.`,
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    logos: {
      control: "object",
      description:
        "Array of logo objects with src, alt, and size properties. If not provided, uses the six marks.",
    },
  },
};

export const Default = {
  args: {},
  parameters: {
    docs: {
      description: {
        story:
          "Default LogoWall with the six marks at Figma 60% opacity.",
      },
    },
  },
};
