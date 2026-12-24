import Chip from "../../app/components/controls/Chip";
import {
  CHIP_PALETTE_OPTIONS,
  CHIP_SIZE_OPTIONS,
  CHIP_TYPE_OPTIONS,
} from "../../lib/propNormalization";

export default {
  title: "Components/Controls/Chip",
  component: Chip,
  parameters: {
    layout: "centered",
    backgrounds: { default: "dark" },
  },
  argTypes: {
    label: { control: "text" },
    type: { control: "select", options: [...CHIP_TYPE_OPTIONS] },
    selected: { control: "boolean" },
    disabled: { control: "boolean" },
    palette: { control: "select", options: [...CHIP_PALETTE_OPTIONS] },
    size: { control: "select", options: [...CHIP_SIZE_OPTIONS] },
    hasWarning: { control: "boolean" },
    onClick: { action: "clicked" },
    onCheck: { action: "checked" },
    onClose: { action: "closed" },
  },
  args: {
    label: "Worker cooperative",
    type: "default",
    selected: false,
    disabled: false,
    palette: "default",
    size: "m",
    hasWarning: false,
  },
};

export const Default = {};

export const Selected = { args: { selected: true } };

export const Disabled = { args: { disabled: true } };

export const Warning = { args: { selected: true, hasWarning: true } };

export const Small = { args: { size: "s" } };

export const Custom = { args: { type: "custom", label: "" } };

export const Inverse = {
  args: { palette: "inverse", selected: true },
  parameters: { backgrounds: { default: "light" } },
};

const LOOKS = [
  {},
  { selected: true },
  { disabled: true },
  { selected: true, disabled: true },
  { hasWarning: true },
  { type: "custom", label: "" },
];

export const Matrix = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div>
      {CHIP_PALETTE_OPTIONS.map((palette) => (
        <div
          key={palette}
          className={`flex flex-col gap-[var(--space-400)] p-[var(--space-600)] ${
            palette === "inverse"
              ? "bg-[var(--color-surface-invert-primary)]"
              : "bg-[var(--color-surface-default-primary)]"
          }`}
        >
          {CHIP_SIZE_OPTIONS.map((size) => (
            <div
              key={size}
              className="flex flex-wrap items-center gap-[var(--space-300)]"
            >
              {LOOKS.filter(
                (look) => palette === "default" || look.type !== "custom",
              ).map((look) => (
                <Chip
                  key={JSON.stringify(look)}
                  label="Mutual aid"
                  palette={palette}
                  size={size}
                  {...look}
                />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};
