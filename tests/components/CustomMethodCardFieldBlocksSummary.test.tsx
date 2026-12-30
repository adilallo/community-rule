import { useState } from "react";
import { describe, it, expect, afterEach, vi } from "vitest";
import {
  renderWithProviders as render,
  screen,
  cleanup,
  fireEvent,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import CustomMethodCardFieldBlocksSummary from "../../app/(app)/create/components/CustomMethodCardFieldBlocksSummary";
import { ShownAccountProvider } from "../../app/(app)/create/context/ShownAccountContext";
import { SHOWN_ACCOUNT_HEADER } from "../../lib/shownAccountHeader";
import messages from "../../messages/en/index";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const uploadCopy =
  messages.create.customRule.customMethodCardWizard.fieldModals.upload;

describe("CustomMethodCardFieldBlocksSummary", () => {
  it("calls a section without a name after its kind", () => {
    render(
      <CustomMethodCardFieldBlocksSummary
        blocks={[
          { kind: "text", id: "t", blockTitle: " ", placeholderText: "Ask first." },
          { kind: "badges", id: "b", blockTitle: "", options: ["Tools"] },
        ]}
      />,
    );
    expect(screen.getByText("Text")).toBeInTheDocument();
    expect(screen.getByText("Choices")).toBeInTheDocument();
    expect(screen.queryByText(/\/8000/)).not.toBeInTheDocument();
  });

  it("hides Upload when an upload block already has assetUrl; shows preview and remove control", () => {
    const onBlocksChange = vi.fn();
    render(
      <CustomMethodCardFieldBlocksSummary
        blocks={[
          {
            kind: "upload",
            id: "u1",
            blockTitle: "Attachment",
            fileName: "photo.png",
            assetUrl: "/api/uploads/test-id",
          },
        ]}
        onBlocksChange={onBlocksChange}
      />,
    );

    expect(
      screen.getByRole("img", { name: uploadCopy.uploadPreviewImageAlt }),
    ).toHaveAttribute("src", "/api/uploads/test-id");
    expect(
      screen.getByRole("button", {
        name: uploadCopy.clearPendingUploadAriaLabel,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
    expect(screen.queryByAltText("Help")).not.toBeInTheDocument();
  });

  it("asks for a deleted file again and changes no answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) =>
        path.startsWith("/api/uploads/")
          ? new Response(null, { status: 404 })
          : Response.json({ user: null }),
      ),
    );
    const onBlocksChange = vi.fn();
    render(
      <CustomMethodCardFieldBlocksSummary
        blocks={[
          {
            kind: "upload",
            id: "u1",
            blockTitle: "Attachment",
            fileName: "photo.png",
            assetUrl: "/api/uploads/test-id",
          },
        ]}
        onBlocksChange={onBlocksChange}
      />,
    );

    expect(
      await screen.findByText(messages.create.upload.errors.gone),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(onBlocksChange).not.toHaveBeenCalled();
  });

  it("after remove, parent can pass cleared blocks and Upload shows again", () => {
    function Harness() {
      const [blocks, setBlocks] = useState<CustomMethodCardFieldBlock[]>([
        {
          kind: "upload",
          id: "u1",
          blockTitle: "Attachment",
          fileName: "photo.png",
          assetUrl: "/api/uploads/test-id",
        },
      ]);
      return (
        <CustomMethodCardFieldBlocksSummary
          blocks={blocks}
          onBlocksChange={setBlocks}
        />
      );
    }

    render(<Harness />);

    fireEvent.click(
      screen.getByRole("button", {
        name: uploadCopy.clearPendingUploadAriaLabel,
      }),
    );

    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: uploadCopy.clearPendingUploadAriaLabel,
      }),
    ).not.toBeInTheDocument();
  });

  it("says once that an upload failed", async () => {
    render(
      <CustomMethodCardFieldBlocksSummary
        blocks={[{ kind: "upload", id: "u1", blockTitle: "Attachment" }]}
        onBlocksChange={() => undefined}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(uploadCopy.uploadFileInputAriaLabel, {
        selector: "input",
      }),
      { target: { files: [new File([], "empty.png", { type: "image/png" })] } },
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      messages.create.upload.uploading,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      messages.create.upload.errors.empty,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it.each([
    ["the account the page shows", "u1", "u1"],
    ["nobody for a guest", undefined, null],
  ])("sends a file for %s", async (_name, userId, named) => {
    const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) =>
      Response.json(
        { error: { code: "other_account", message: "x" } },
        { status: 409 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const onBlocksChange = vi.fn();
    render(
      <ShownAccountProvider userId={userId}>
        <CustomMethodCardFieldBlocksSummary
          blocks={[{ kind: "upload", id: "u1", blockTitle: "Attachment" }]}
          onBlocksChange={onBlocksChange}
        />
      </ShownAccountProvider>,
    );
    fireEvent.change(
      screen.getByLabelText(uploadCopy.uploadFileInputAriaLabel, {
        selector: "input",
      }),
      {
        target: {
          files: [new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" })],
        },
      },
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      messages.create.upload.errors.unauthorized,
    );
    const upload = fetchMock.mock.calls.find(([path]) =>
      path.startsWith("/api/uploads"),
    );
    expect(new Headers(upload?.[1]?.headers).get(SHOWN_ACCOUNT_HEADER)).toBe(
      named,
    );
    expect(onBlocksChange).not.toHaveBeenCalled();
  });

  it("says that the account has no room, and keeps what was there", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          {
            error: { code: "conflict", message: "No room." },
            details: { reason: "noRoom" },
          },
          { status: 409 },
        ),
      ),
    );
    const onBlocksChange = vi.fn();
    render(
      <CustomMethodCardFieldBlocksSummary
        blocks={[{ kind: "upload", id: "u1", blockTitle: "Attachment" }]}
        onBlocksChange={onBlocksChange}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(uploadCopy.uploadFileInputAriaLabel, {
        selector: "input",
      }),
      {
        target: {
          files: [new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" })],
        },
      },
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      messages.create.upload.errors.noRoom,
    );
    expect(onBlocksChange).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
