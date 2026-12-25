import type React from "react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import messages from "../../../messages/en/index";
import { communityMark } from "../../../lib/create/communityMark";
import DeleteAccount from "../../../app/components/modals/DeleteAccount";

describe("DeleteAccount modal", () => {
  it("does not render dialog when closed", () => {
    render(
      <DeleteAccount
        isOpen={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        rules={[]}
        listStatus="ready"
        onRetryList={vi.fn()}
        onExportPdf={vi.fn()}
        onExportMarkdown={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("centers the sheet as a dialog from md", () => {
    render(
      <DeleteAccount
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        rules={[]}
        listStatus="ready"
        onRetryList={vi.fn()}
        onExportPdf={vi.fn()}
        onExportMarkdown={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toMatch(/\bmd:my-auto\b/);
    expect(dialog.parentElement?.className).toMatch(/\bmd:items-center\b/);
  });

  it("keeps Delete account disabled until the box is ticked", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onExportPdf = vi.fn();
    render(
      <DeleteAccount
        isOpen
        onClose={vi.fn()}
        onConfirm={onConfirm}
        rules={[
          {
            id: "rule-1",
            title: "Juniper Street Food Share",
            status: "Finished",
          },
        ]}
        listStatus="ready"
        onRetryList={vi.fn()}
        onExportPdf={onExportPdf}
        onExportMarkdown={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Delete your account" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Juniper Street Food Share")).toBeInTheDocument();
    expect(
      document.querySelector(
        `path[d="${communityMark("Juniper Street Food Share").shape}"]`,
      ),
    ).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "Delete account" });
    expect(confirm).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: "PDF of Juniper Street Food Share" }),
    );
    expect(onExportPdf).toHaveBeenCalledWith("rule-1");
    await user.click(
      screen.getByRole("checkbox", {
        name: "I understand this cannot be undone",
      }),
    );
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("speaks of Rules only when there are some to lose", () => {
    const copy = messages.modals.deleteAccount;
    const dialog = (
      rules: React.ComponentProps<typeof DeleteAccount>["rules"],
      listStatus: "loading" | "failed" | "ready",
    ) => (
      <DeleteAccount
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        rules={rules}
        listStatus={listStatus}
        onRetryList={vi.fn()}
        onExportPdf={vi.fn()}
        onExportMarkdown={vi.fn()}
      />
    );
    const { rerender } = render(dialog([], "ready"));
    expect(screen.getByText(copy.descriptionNoRules)).toBeInTheDocument();
    expect(screen.queryByText(copy.description)).not.toBeInTheDocument();
    expect(screen.queryByText(copy.yourRules)).not.toBeInTheDocument();

    // An empty list that is not complete yet may still turn out to hold Rules.
    for (const status of ["loading", "failed"] as const) {
      rerender(dialog([], status));
      expect(screen.getByText(copy.description)).toBeInTheDocument();
    }

    rerender(
      dialog(
        [{ id: "draft", title: "Seed Library", status: "Draft" }],
        "ready",
      ),
    );
    expect(screen.getByText(copy.description)).toBeInTheDocument();
    expect(screen.queryByText(copy.descriptionInvited)).not.toBeInTheDocument();

    rerender(
      dialog(
        [
          { id: "r1", title: "Seed Library", status: "Finished" },
          {
            id: "r2",
            title: "Tool Shed",
            status: "Finished",
            hasInvitedPeople: true,
          },
        ],
        "ready",
      ),
    );
    expect(screen.getByText(copy.descriptionInvited)).toBeInTheDocument();
  });

  it("needs the whole list before the account can be deleted", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onRetryList = vi.fn();
    const dialog = (listStatus: "loading" | "failed" | "ready") => (
      <DeleteAccount
        isOpen
        onClose={vi.fn()}
        onConfirm={onConfirm}
        rules={[{ id: "rule-1", title: "Seed Library", status: "Finished" }]}
        listStatus={listStatus}
        onRetryList={onRetryList}
        onExportPdf={vi.fn()}
        onExportMarkdown={vi.fn()}
      />
    );
    const copy = messages.modals.deleteAccount;
    const { rerender } = render(dialog("loading"));
    const status = screen.getByRole("status");
    const confirm = screen.getByRole("button", { name: copy.confirm });
    await user.click(screen.getByRole("checkbox"));
    expect(status).toHaveTextContent(copy.listLoading);
    expect(confirm).toBeDisabled();

    rerender(dialog("failed"));
    expect(status).toHaveTextContent(copy.listFailed);
    expect(confirm).toBeDisabled();
    await user.click(screen.getByRole("button", { name: copy.listRetry }));
    expect(onRetryList).toHaveBeenCalledTimes(1);
    expect(status).toHaveFocus();

    rerender(dialog("loading"));
    expect(
      screen.queryByRole("button", { name: copy.listRetry }),
    ).not.toBeInTheDocument();
    expect(status).toHaveFocus();

    rerender(dialog("ready"));
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toBeEmptyDOMElement();
    expect(confirm).toBeEnabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
