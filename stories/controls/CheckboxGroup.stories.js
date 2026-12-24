import React from "react";
import CheckboxGroup from "../../app/components/controls/CheckboxGroup";
import { PALETTE_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Controls/CheckboxGroup",
  component: CheckboxGroup,
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [
        { name: "light", value: "#ffffff" },
        { name: "dark", value: "#000000" },
      ],
    },
  },
  argTypes: {
    palette: {
      control: "select",
      options: [...PALETTE_OPTIONS],
      description: "Palette of the checkbox group",
    },
    disabled: {
      control: "boolean",
      description: "Whether the checkbox group is disabled",
    },
  },
};

export const Default = {
  render: () => {
    const [value, setValue] = React.useState([]);

    return (
      <CheckboxGroup
        name="default-checkbox-group"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        options={[
          { value: "option1", label: "Checkbox label" },
          { value: "option2", label: "Checkbox label" },
        ]}
      />
    );
  },
};

export const WithSubtext = {
  render: () => {
    const [value, setValue] = React.useState([]);

    return (
      <CheckboxGroup
        name="subtext-checkbox-group"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        options={[
          { value: "option1", label: "Checkbox label" },
          {
            value: "option2",
            label: "Checkbox label",
            subtext: "Nunc sed hendrerit consequat.",
          },
        ]}
      />
    );
  },
};

export const Inverse = {
  render: () => {
    const [value, setValue] = React.useState([]);

    return (
      <CheckboxGroup
        name="inverse-checkbox-group"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        palette="inverse"
        options={[
          { value: "option1", label: "Checkbox label" },
          { value: "option2", label: "Checkbox label" },
        ]}
      />
    );
  },
};

export const InverseWithSubtext = {
  render: () => {
    const [value, setValue] = React.useState([]);

    return (
      <CheckboxGroup
        name="inverse-subtext-checkbox-group"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        palette="inverse"
        options={[
          { value: "option1", label: "Checkbox label" },
          {
            value: "option2",
            label: "Checkbox label",
            subtext: "Nunc sed hendrerit consequat.",
          },
        ]}
      />
    );
  },
};

export const Disabled = {
  render: () => (
    <CheckboxGroup
      name="disabled-checkbox-group"
      value={[]}
      disabled
      options={[
        { value: "option1", label: "Checkbox label" },
        { value: "option2", label: "Checkbox label" },
      ]}
    />
  ),
};

export const AllPalettes = () => {
  const [standardValue, setStandardValue] = React.useState([]);
  const [inverseValue, setInverseValue] = React.useState([]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 text-white">
          Default palette
        </h3>
        <CheckboxGroup
          name="standard-all-checkbox-group"
          value={standardValue}
          onChange={({ value }) => setStandardValue(value)}
          options={[
            { value: "option1", label: "Checkbox label" },
            {
              value: "option2",
              label: "Checkbox label",
              subtext: "Nunc sed hendrerit consequat.",
            },
          ]}
        />
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4 text-white">
          Inverse palette
        </h3>
        <CheckboxGroup
          name="inverse-all-checkbox-group"
          value={inverseValue}
          onChange={({ value }) => setInverseValue(value)}
          palette="inverse"
          options={[
            { value: "option3", label: "Checkbox label" },
            {
              value: "option4",
              label: "Checkbox label",
              subtext: "Nunc sed hendrerit consequat.",
            },
          ]}
        />
      </div>
    </div>
  );
};
