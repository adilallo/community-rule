import React from "react";
import LogoUpload from "../../app/components/controls/LogoUpload";
import { LOGO_UPLOAD_LAYOUT_OPTIONS } from "../../lib/propNormalization";

const LOGO = "assets/logos/community-rule-mark.png";
const sending = {
  kind: "sending",
  previewUrl: LOGO,
  progress: 0.4,
  hasRing: true,
  isSlow: false,
};
const failed = { kind: "failed", reason: "failed" };

export default {
  title: "Components/Controls/LogoUpload",
  component: LogoUpload,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Picks, replaces and removes a community's logo. Nothing moves from one state to the next. Take `status` and the actions from `useLogoUpload`. Figma: `Control / Logo Upload` (28853:425418).",
      },
    },
  },
  argTypes: {
    layout: {
      control: { type: "select" },
      options: [...LOGO_UPLOAD_LAYOUT_OPTIONS],
    },
    onFile: { action: "file" },
    onCancel: { action: "cancel" },
    onRetry: { action: "retry" },
    onRemove: { action: "remove" },
  },
  args: {
    label: "Add a logo",
    communityName: "Oak Street Garden",
    status: { kind: "idle" },
  },
  decorators: [
    (Story) => (
      <div className="w-[560px] max-w-[90vw]">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
};

export const Default = {};

export const Uploading = { args: { status: sending } };

export const StillUploading = {
  args: { status: { ...sending, progress: 0.8, isSlow: true } },
};

export const Added = { args: { logoUrl: LOGO } };

export const UploadFailed = { args: { status: failed } };

export const NewLogoFailed = { args: { logoUrl: LOGO, status: failed } };

export const TooLarge = {
  args: { status: { kind: "failed", reason: "tooLarge" } },
};

export const NoRoom = {
  args: { status: { kind: "failed", reason: "noRoom" } },
};

export const Gone = { args: { logoUrl: LOGO, isGone: true } };

export const InDialog = {
  args: {
    layout: "field",
    hint: "Optional. A simple logo or graphic works best.",
  },
};

export const InDialogAdded = {
  args: { ...InDialog.args, logoUrl: LOGO },
};

export const InDialogFailed = {
  args: { ...InDialog.args, status: failed },
};
