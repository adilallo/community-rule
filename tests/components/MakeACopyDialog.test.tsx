import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { MakeACopyDialog } from "../../app/(app)/_components/MakeACopyDialog";
import { uploadCreateFlowFile } from "../../lib/create/uploadToServer";

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));
vi.mock(
  "../../lib/create/createFlowUploadValidation",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../lib/create/createFlowUploadValidation")
    >()),
    validateCreateFlowUploadFile: vi.fn(async () => ({ ok: true })),
  }),
);

const LOGO = "/api/uploads/550e8400-e29b-41d4-a716-446655440000";
const oak = new File(["oak"], "oak.png", { type: "image/png" });

let finish: (_url: string) => Promise<void>;
let fail: () => Promise<void>;

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:oak");
  URL.revokeObjectURL = vi.fn();
  vi.mocked(uploadCreateFlowFile).mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        finish = (url) => act(async () => resolve({ url } as never));
        fail = () => act(async () => reject(new Error("offline")));
      }),
  );
});
afterEach(() => vi.clearAllMocks());

const confirm = () =>
  screen.getByRole("button", { name: /^(Make a copy|Copying)$/ });

async function openWithLogo() {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  const { container, unmount } = render(
    <MakeACopyDialog
      isOpen
      onClose={onClose}
      originalName="Juniper Street"
      document={{ sections: [] }}
      viewerEmail="reader@example.org"
      isCopying={false}
      failure={null}
      onConfirm={onConfirm}
    />,
  );
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText("What is your community called?"),
    "Cedar Tenants",
  );
  await user.upload(
    container.ownerDocument.querySelector<HTMLInputElement>(
      'input[type="file"]',
    )!,
    oak,
  );
  await waitFor(() => expect(uploadCreateFlowFile).toHaveBeenCalled());
  return { user, onConfirm, onClose, unmount };
}

describe("the logo in Make a copy", () => {
  it("goes along with the name, and not after Remove", async () => {
    const { user, onConfirm } = await openWithLogo();
    await finish(LOGO);
    await user.click(confirm());
    expect(onConfirm).toHaveBeenLastCalledWith("Cedar Tenants", LOGO);

    // Remove ignores a press in its first second, as long as waitFor waits.
    await waitFor(
      async () => {
        await user.click(screen.getByRole("button", { name: "Remove" }));
        expect(
          screen.queryByRole("button", { name: "Remove" }),
        ).not.toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    await user.click(confirm());
    expect(onConfirm).toHaveBeenLastCalledWith("Cedar Tenants", null);
  });

  it("is waited for, once, when it is still on its way", async () => {
    const { user, onConfirm } = await openWithLogo();
    await user.click(confirm());
    await waitFor(() => expect(confirm()).toHaveAccessibleName("Copying"));
    await user.click(confirm());
    expect(onConfirm).not.toHaveBeenCalled();

    await finish(LOGO);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Cedar Tenants", LOGO);
  });

  it("stops the copy once when it does not arrive, so that this can be seen", async () => {
    const { user, onConfirm } = await openWithLogo();
    await user.click(confirm());
    await fail();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(confirm()).toHaveAccessibleName("Make a copy");

    await user.click(confirm());
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Cedar Tenants", null);
  });

  it.each(["Cancel", "leaving the page"])(
    "makes no copy after %s while it is on its way",
    async (way) => {
      const { user, onConfirm, onClose, unmount } = await openWithLogo();
      await user.click(confirm());
      if (way === "Cancel") {
        // The field has a Cancel of its own; the dialog's comes last.
        await user.click(
          screen.getAllByRole("button", { name: "Cancel" }).at(-1)!,
        );
        expect(onClose).toHaveBeenCalledOnce();
      } else {
        unmount();
      }
      await finish(LOGO);
      expect(onConfirm).not.toHaveBeenCalled();
    },
  );
});
