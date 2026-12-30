import React, { useState } from "react";
import DeleteAccount from "../../app/components/modals/DeleteAccount";

/** Figma: Overlay / Modal / Delete Account — node 24985-1959. */
export default {
  title: "Components/Modals/DeleteAccount",
  component: DeleteAccount,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Account deletion lists the saved draft and each owned Rule with its status and PDF and Markdown export, then requires a confirmation checkbox. Nothing can be deleted until the list is complete.",
      },
    },
  },
};

const RULES = [
  { id: "draft", title: "Mill Lane Tenants Union", status: "Draft" },
  {
    id: "rule-1",
    title: "Juniper Street Food Share",
    status: "Finished",
    hasInvitedPeople: true,
  },
  { id: "rule-2", title: "Mutual Aid Colorado", status: "Finished" },
];

function DeleteAccountStoryHost({ listStatus = "ready", rules = RULES }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)] p-6">
      <button
        type="button"
        className="rounded-md bg-[var(--color-surface-default-primary)] px-4 py-2 text-small-paragraph text-[var(--color-content-default-primary)]"
        onClick={() => setOpen(true)}
      >
        Open Delete Account
      </button>
      <DeleteAccount
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
        rules={rules}
        listStatus={listStatus}
        onRetryList={() => undefined}
        onExportPdf={() => undefined}
        onExportMarkdown={() => undefined}
      />
    </div>
  );
}

export const Default = {
  render: () => <DeleteAccountStoryHost />,
};

export const NoRules = {
  render: () => <DeleteAccountStoryHost rules={[]} />,
};

export const ListLoading = {
  render: () => <DeleteAccountStoryHost listStatus="loading" />,
};

export const ListFailed = {
  render: () => <DeleteAccountStoryHost listStatus="failed" />,
};
