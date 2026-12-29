import React from "react";
import Upload from "../../app/components/controls/Upload";
import { UPLOAD_STATE_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Controls/Upload",
  component: Upload,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Upload button and hint on a panel that also takes dropped files. Figma: `Control / Upload` (19855:13998).",
      },
    },
  },
  argTypes: {
    state: {
      control: { type: "select" },
      options: [...UPLOAD_STATE_OPTIONS],
    },
    label: { control: { type: "text" } },
    hintText: { control: { type: "text" } },
    hasHelpIcon: { control: { type: "boolean" } },
    buttonSize: { control: { type: "select" }, options: ["medium", "large"] },
    onClick: { action: "clicked" },
  },
  decorators: [
    (Story) => (
      <div className="w-[474px] max-w-full">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
};

export const Default = {
  args: { label: "Upload" },
};

export const DragOver = {
  args: { label: "Upload", state: "dragover" },
};

export const Uploading = {
  args: {
    label: "Upload",
    state: "uploading",
    hintText: "Uploading your logo",
  },
};

export const Uploaded = {
  args: {
    label: "Upload",
    state: "uploaded",
    buttonLabel: "Add more",
    hintText: "3 files added",
  },
};

export const Disabled = {
  args: { label: "Upload", state: "disabled" },
};

export const Error = {
  args: {
    label: "Upload",
    state: "error",
    hintText: "That file isn't a supported image.",
  },
};

export const WithoutLabel = {
  args: { hasLabel: false },
};
