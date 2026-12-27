import { useLayoutEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowToast,
  CreateFlowToastProvider,
} from "../../app/(app)/create/context/CreateFlowToastContext";
import { renderWithProviders as render, screen } from "../utils/test-utils";

type Shown = {
  title: string;
  status?: "danger" | "positive" | "warning";
  comesBack?: boolean;
};

const COPIED: Shown = { title: "Link copied", status: "positive" };
const OFFLINE: Shown = { title: "You are offline", status: "warning" };
const ONLINE: Shown = { title: "Back online", status: "positive" };
const CHECK_EMAIL: Shown = { title: "Check your email", comesBack: true };
const NOT_SAVED: Shown = { title: "Draft not saved", status: "danger" };
const NOT_FINISHED: Shown = { title: "Rule not finished", status: "danger" };

const toasts = (...shown: Shown[]) => (
  <CreateFlowToastProvider>
    {shown.map((toast) => (
      <CreateFlowToast key={toast.title} {...toast} />
    ))}
  </CreateFlowToastProvider>
);

const titles = () =>
  [COPIED, OFFLINE, ONLINE, CHECK_EMAIL, NOT_SAVED, NOT_FINISHED]
    .map(({ title }) => title)
    .filter((title) => screen.queryByText(title));

describe("Create flow toasts", () => {
  it("shows a new one in the place of the one before it", () => {
    const { rerender } = render(toasts(OFFLINE));
    expect(titles()).toEqual(["You are offline"]);
    rerender(toasts(COPIED, OFFLINE));
    expect(titles()).toEqual(["Link copied"]);
    rerender(toasts(OFFLINE));
    expect(titles()).toEqual([]);
  });

  it("keeps an error when Back online arrives, and shows Back online after it", () => {
    const { rerender } = render(toasts(OFFLINE));
    rerender(toasts(NOT_SAVED, OFFLINE));
    expect(titles()).toEqual(["Draft not saved"]);
    rerender(toasts(NOT_SAVED, ONLINE));
    expect(titles()).toEqual(["Draft not saved"]);
    rerender(toasts(ONLINE));
    expect(titles()).toEqual(["Back online"]);
  });

  it("shows Check your email again after the connection dropped and came back", () => {
    const { rerender } = render(toasts(CHECK_EMAIL));
    rerender(toasts(CHECK_EMAIL, OFFLINE));
    expect(titles()).toEqual(["You are offline"]);
    rerender(toasts(CHECK_EMAIL, ONLINE));
    expect(titles()).toEqual(["Back online"]);
    rerender(toasts(CHECK_EMAIL));
    expect(titles()).toEqual(["Check your email"]);
  });

  it("does not show Check your email again once it is gone", () => {
    const { rerender } = render(toasts(CHECK_EMAIL));
    rerender(toasts(CHECK_EMAIL, ONLINE));
    rerender(toasts(ONLINE));
    expect(titles()).toEqual(["Back online"]);
    rerender(toasts());
    expect(titles()).toEqual([]);
  });

  it("shows a newer error first and the older one after it is closed", () => {
    const { rerender } = render(toasts(NOT_SAVED));
    rerender(toasts(NOT_SAVED, NOT_FINISHED));
    expect(titles()).toEqual(["Rule not finished"]);
    rerender(toasts(NOT_SAVED));
    expect(titles()).toEqual(["Draft not saved"]);
  });

  it("is there as soon as a step measures the page, but never beside an error", () => {
    const measured: string[][] = [];
    const Step = ({ shown }: { shown: Shown[] }) => {
      useLayoutEffect(() => {
        measured.push(titles());
      });
      return toasts(...shown);
    };
    const { rerender } = render(<Step shown={[]} />);
    rerender(<Step shown={[COPIED]} />);
    rerender(<Step shown={[COPIED, NOT_SAVED]} />);
    rerender(<Step shown={[COPIED, NOT_SAVED, ONLINE]} />);
    expect(measured[1]).toEqual(["Link copied"]);
    expect(measured[3]).toEqual(["Draft not saved"]);
    expect(titles()).toEqual(["Draft not saved"]);
  });

  it("closes the one on screen", async () => {
    const onClose = vi.fn();
    render(
      <CreateFlowToastProvider>
        <CreateFlowToast {...COPIED} onClose={onClose} />
      </CreateFlowToastProvider>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
