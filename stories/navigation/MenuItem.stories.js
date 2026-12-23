import MenuItem from "../../app/components/navigation/MenuItem";
import {
  MENU_ITEM_PALETTE_OPTIONS,
  MENU_ITEM_SIZE_OPTIONS,
} from "../../lib/propNormalization";

export default {
  title: "Components/Navigation/MenuItem",
  component: MenuItem,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A navigation menu item with multiple variants, sizes, and states. Renders as a link, or a span when disabled. Use Tab to test focus indicators.",
      },
    },
  },
  argTypes: {
    palette: {
      control: { type: "select" },
      options: [...MENU_ITEM_PALETTE_OPTIONS],
      description: "The color palette of the menu item",
    },
    size: {
      control: { type: "select" },
      options: [...MENU_ITEM_SIZE_OPTIONS],
      description: "The size of the menu item",
    },
    disabled: {
      control: { type: "boolean" },
      description: "Whether the menu item is disabled",
    },
    selected: {
      control: { type: "boolean" },
      description: "Marks the page you are on",
    },
    href: {
      control: { type: "text" },
      description: "The link destination",
    },
    onClick: { action: "clicked" },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    children: "Menu Item",
    size: "Large",
  },
};

export const Palettes = {
  args: {
    children: "Menu Item",
    size: "Large",
  },
  render: (args) => (
    <div className="space-y-4">
      <div className="space-x-4">
        <MenuItem {...args} palette="default">
          Default
        </MenuItem>
        <span className="inline-block bg-[var(--color-surface-invert-brand-primary)] p-4">
          <MenuItem {...args} palette="inverse">
            Inverse
          </MenuItem>
        </span>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: "Different palettes of the menu item component.",
      },
    },
  },
};

export const Sizes = {
  args: {
    children: "Menu Item",
    palette: "default",
  },
  render: (args) => (
    <div className="space-y-4">
      <div className="space-x-4">
        <MenuItem {...args} size="X Small">
          X Small
        </MenuItem>
        <MenuItem {...args} size="Small">
          Small
        </MenuItem>
        <MenuItem {...args} size="Medium">
          Medium
        </MenuItem>
        <MenuItem {...args} size="Large">
          Large
        </MenuItem>
        <MenuItem {...args} size="X Large">
          X Large
        </MenuItem>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: "Different sizes available for the menu item component.",
      },
    },
  },
};

export const States = {
  args: {
    children: "Menu Item",
    size: "Large",
    palette: "default",
  },
  render: (args) => (
    <div className="space-y-4">
      <div className="space-x-4">
        <MenuItem {...args}>Normal</MenuItem>
        <MenuItem {...args} selected>
          Selected
        </MenuItem>
        <MenuItem {...args} disabled>
          Disabled
        </MenuItem>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: "Different states of the menu item component.",
      },
    },
  },
};

export const AllPalettes = {
  args: {},
  render: () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-white font-semibold mb-3">Default palette</h3>
        <div className="space-x-4">
          <MenuItem size="X Small" palette="default">
            X Small
          </MenuItem>
          <MenuItem size="Large" palette="default">
            Large
          </MenuItem>
          <MenuItem size="X Large" palette="default">
            X Large
          </MenuItem>
        </div>
      </div>

      <div>
        <h3 className="text-white font-semibold mb-3">Inverse palette</h3>
        <div className="space-x-4 bg-[var(--color-surface-invert-brand-primary)] p-4">
          <MenuItem palette="inverse" size="X Small">
            X Small
          </MenuItem>
          <MenuItem palette="inverse" size="Large">
            Large
          </MenuItem>
          <MenuItem palette="inverse" size="X Large">
            X Large
          </MenuItem>
        </div>
      </div>

      <div>
        <h3 className="text-white font-semibold mb-3">Disabled States</h3>
        <div className="space-x-4">
          <MenuItem size="Large" palette="default" disabled>
            Default Disabled
          </MenuItem>
          <span className="inline-block bg-[var(--color-surface-invert-brand-primary)] p-4">
            <MenuItem palette="inverse" size="Large" disabled>
              Inverse Disabled
            </MenuItem>
          </span>
        </div>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Complete overview of all menu item palettes, sizes, and states.",
      },
    },
  },
};
