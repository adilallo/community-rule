import React from "react";
import ModalTextAreaField from "../../app/(app)/create/components/ModalTextAreaField";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import draftField from "../../messages/en/create/draftField.json";

export default {
  title: "Create Flow/ModalTextAreaField",
  component: ModalTextAreaField,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Shared labelled text area for create-flow modal sections. With `generateDraftText`, matches Figma Step Modal (23746:49780): tall compose field plus Generate draft.",
      },
    },
  },
  argTypes: {
    label: { control: { type: "text" } },
    placeholder: { control: { type: "text" } },
    hasHelpIcon: { control: { type: "boolean" } },
    disabled: { control: { type: "boolean" } },
    readOnly: { control: { type: "boolean" } },
    onChange: { action: "change" },
  },
  tags: ["autodocs"],
};

export const Default = {
  render: (args) => {
    const [value, setValue] = React.useState("");
    return (
      <div className="w-[520px]">
        <ModalTextAreaField {...args} value={value} onChange={setValue} />
      </div>
    );
  },
  args: {
    label: "Description",
    hasHelpIcon: false,
    placeholder: coreValues.detailModal.placeholder,
  },
};

export const WithValue = {
  render: () => {
    const [value, setValue] = React.useState(
      "We decide together whenever a change would affect more than two teams.",
    );
    return (
      <div className="w-[520px]">
        <ModalTextAreaField
          label="Core principle"
          value={value}
          onChange={setValue}
        />
      </div>
    );
  },
};

export const GenerateDraft = {
  render: () => {
    const [value, setValue] = React.useState("");
    return (
      <div className="w-[520px]">
        <ModalTextAreaField
          label={coreValues.detailModal.meaningLabel}
          value={value}
          onChange={setValue}
          placeholder={coreValues.detailModal.placeholder}
          generateDraftText={coreValues.values[0].meaning}
          generateDraftLabel={draftField.generateDraft}
          generateDraftHint={coreValues.detailModal.generateDraftHint}
          filledHint={coreValues.detailModal.filledHint}
          draftedHint={coreValues.detailModal.draftedHint}
        />
      </div>
    );
  },
};

/** The note a catalog card leaves for whoever fills it. */
export const WithWriterNote = {
  render: () => {
    const [value, setValue] = React.useState("");
    return (
      <div className="w-[520px]">
        <ModalTextAreaField
          label="Core principle"
          value={value}
          onChange={setValue}
          placeholder={coreValues.detailModal.placeholder}
          generateDraftText="We keep few records."
          generateDraftLabel={draftField.generateDraft}
          generateDraftHint={draftField.generateDraftHint}
          writerNote="Change this if you keep no records."
        />
      </div>
    );
  },
};

export const ReadOnly = {
  render: () => (
    <div className="w-[520px]">
      <ModalTextAreaField
        label="Description"
        value="Read-only content"
        onChange={() => {}}
        readOnly
      />
    </div>
  ),
};
