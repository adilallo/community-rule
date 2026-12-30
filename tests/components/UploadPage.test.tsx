import { useEffect } from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  renderWithProviders as render,
  act,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { CommunityLogoUploadProvider } from "../../app/(app)/create/context/CommunityLogoUploadContext";
import { CommunityUploadScreen as UploadScreen } from "../../app/(app)/create/screens/upload/CommunityUploadScreen";
import { startNextLogoDraft } from "../../lib/create/logoDraft";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
  storePendingCommunityAvatarFile,
} from "../../lib/create/pendingCommunityAvatarUpload";
import { uploadCreateFlowFile } from "../../lib/create/uploadToServer";
import messages from "../../messages/en/index";

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: vi.fn().mockResolvedValue(null),
  storePendingCommunityAvatarFile: vi.fn().mockResolvedValue(undefined),
  clearPendingCommunityAvatarFile: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../lib/create/uploadToServer")>();
  return {
    ...actual,
    uploadCreateFlowFile: vi.fn(),
  };
});

const pngBytes = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
);

const copy = {
  ...messages.create.community.communityUpload,
  ...messages.logoUpload,
};

function CommunityUploadScreen() {
  return (
    <CommunityLogoUploadProvider>
      <UploadScreen />
    </CommunityLogoUploadProvider>
  );
}

const logoFile = () => new File([pngBytes], "logo.png", { type: "image/png" });
const stored = {
  url: "/api/uploads/guest-logo",
  id: "11111111-1111-4111-8111-111111111111",
  mimeType: "image/png",
  byteLength: pngBytes.byteLength,
};
const shownName = (name: string) => screen.findByRole("button", { name });

function fileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  expect(input).toBeInstanceOf(HTMLInputElement);
  return input as HTMLInputElement;
}

function LogoInState() {
  const { communityAvatarUrl, communityAvatarFileName } = useCreateFlow().state;
  return (
    <output>{`${communityAvatarUrl ?? ""}${communityAvatarFileName ?? ""}`}</output>
  );
}

/** A draft that already has a logo when the step opens. */
function StartWithLogo({ url }: { url: string }) {
  const { updateState } = useCreateFlow();
  useEffect(() => {
    updateState({
      communityAvatarUrl: url,
      communityAvatarFileName: "oak.png",
    });
  }, [updateState, url]);
  return null;
}

describe("CommunityUploadScreen", () => {
  beforeEach(() => {
    vi.mocked(readPendingCommunityAvatarFile).mockResolvedValue(null);
    vi.mocked(storePendingCommunityAvatarFile).mockResolvedValue(undefined);
    vi.mocked(clearPendingCommunityAvatarFile).mockResolvedValue(undefined);
    vi.mocked(uploadCreateFlowFile).mockReset();
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn(() => "blob:pending-avatar"),
      writable: true,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  });

  it("renders HeaderLockup", () => {
    render(<CommunityUploadScreen />);
    expect(
      screen.getByRole("heading", {
        name: "Add a logo",
      }),
    ).toBeInTheDocument();
  });

  it("renders Upload control and helper copy", () => {
    render(<CommunityUploadScreen />);
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
    expect(
      screen.getByText(
        /Only people who can read your Rule can see this image/i,
      ),
    ).toBeInTheDocument();
  });

  it("restores a pending IndexedDB photo into the uploaded preview", async () => {
    const pending = new File([pngBytes], "avatar.png", { type: "image/png" });
    vi.mocked(readPendingCommunityAvatarFile).mockResolvedValue(pending);

    render(<CommunityUploadScreen />);

    const preview = await screen.findByRole("img", { name: copy.previewAlt });
    expect(preview).toHaveAttribute("src", "blob:pending-avatar");
    expect(
      screen.getByRole("button", { name: copy.replace }),
    ).toBeInTheDocument();
    expect(screen.queryByText("avatar.png")).not.toBeInTheDocument();
  });

  it("writes a waiting photo's name to the draft when the photo is read before the draft", async () => {
    localStorage.clear();
    vi.mocked(readPendingCommunityAvatarFile).mockResolvedValue(
      new File([pngBytes], "avatar.png", { type: "image/png" }),
    );
    const screenWith = (sessionKnown: boolean) => (
      <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
        <CommunityUploadScreen />
      </CreateFlowProvider>
    );

    const { rerender } = render(screenWith(false));
    await screen.findByRole("img", { name: copy.previewAlt });
    rerender(screenWith(true));

    await waitFor(() =>
      expect(localStorage.getItem("create-flow-anonymous") ?? "").toContain(
        "avatar.png",
      ),
    );
  });

  it("does not bring a waiting photo back once it is removed", async () => {
    vi.mocked(readPendingCommunityAvatarFile).mockResolvedValue(
      new File([pngBytes], "avatar.png", { type: "image/png" }),
    );
    render(<CommunityUploadScreen />);
    await screen.findByRole("img", { name: copy.previewAlt });
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 1000 });
    fireEvent.click(await shownName(copy.remove));

    expect(await shownName(copy.upload)).toHaveFocus();
    await act(async () => {});
    expect(screen.queryByRole("img", { name: copy.previewAlt })).toBeNull();
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalled();
  });

  it("shows the chosen image at once and never the file name", async () => {
    let finish = () => {};
    vi.mocked(uploadCreateFlowFile).mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve(stored);
      }),
    );
    render(
      <>
        <CommunityUploadScreen />
        <LogoInState />
      </>,
    );
    fireEvent.change(fileInput(), { target: { files: [logoFile()] } });
    expect(
      await screen.findByRole("img", { name: copy.previewAlt }),
    ).toHaveAttribute("src", "blob:pending-avatar");

    await act(async () => finish());
    expect(await shownName(copy.replace)).toBeInTheDocument();
    expect(await shownName(copy.remove)).toBeInTheDocument();
    expect(screen.getByText(copy.added)).toHaveAttribute("role", "status");
    expect(document.querySelector("output")).toHaveTextContent(
      "/api/uploads/guest-logologo.png",
    );
    expect(screen.queryByText("logo.png")).not.toBeInTheDocument();
    expect(uploadCreateFlowFile).toHaveBeenCalledWith(
      expect.any(File),
      "communityAvatar",
      undefined,
      expect.anything(),
    );
    expect(storePendingCommunityAvatarFile).not.toHaveBeenCalled();
  });

  it("keeps the logo in the draft when its picture cannot load", async () => {
    vi.mocked(uploadCreateFlowFile).mockResolvedValue(stored);
    render(
      <>
        <CommunityUploadScreen />
        <LogoInState />
      </>,
    );
    fireEvent.change(fileInput(), { target: { files: [logoFile()] } });
    await shownName(copy.replace);
    fireEvent.error(screen.getByRole("img", { name: copy.previewAlt }));

    expect(await shownName(copy.upload)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: copy.previewAlt })).toBeNull();
    expect(document.querySelector("output")).toHaveTextContent(stored.url);
  });

  it("asks for a deleted logo again, leaves the draft alone, and takes a new one", async () => {
    const old = `/api/uploads/${stored.id}`;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) =>
        path === old
          ? new Response(null, { status: 404 })
          : Response.json({ user: null }),
      ),
    );
    vi.mocked(uploadCreateFlowFile).mockResolvedValue(stored);
    render(
      <>
        <StartWithLogo url={old} />
        <CommunityUploadScreen />
        <LogoInState />
      </>,
    );
    expect(
      await screen.findByText(copy.gone, { selector: "[role=status]" }),
    ).toBeInTheDocument();
    expect(await shownName(copy.upload)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: copy.previewAlt })).toBeNull();
    expect(document.querySelector("output")).toHaveTextContent(`${old}oak.png`);

    fireEvent.change(fileInput(), { target: { files: [logoFile()] } });
    expect(await shownName(copy.replace)).toBeInTheDocument();
    expect(screen.queryByText(copy.gone)).not.toBeInTheDocument();
    expect(document.querySelector("output")).toHaveTextContent(stored.url);
  });

  it.each([
    ["an empty file", new File([], "empty.png", { type: "image/png" })],
    [
      "a text file with a picture's name",
      new File(["hello"], "photo.png", { type: "image/png" }),
    ],
    [
      "an SVG",
      new File(
        ['<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
        "photo.png",
        { type: "image/png" },
      ),
    ],
  ])("says that %s cannot be used, and sends nothing", async (_what, file) => {
    render(<CommunityUploadScreen />);
    fireEvent.change(fileInput(), { target: { files: [file] } });
    expect(
      await screen.findByText(copy.invalidType, { selector: "[role=status]" }),
    ).toBeInTheDocument();
    expect(uploadCreateFlowFile).not.toHaveBeenCalled();
    expect(storePendingCommunityAvatarFile).not.toHaveBeenCalled();
  });

  describe("when another Rule is opened meanwhile", () => {
    const chosen = new File([pngBytes], "logo.png", { type: "image/png" });
    const renderScreen = () =>
      render(
        <>
          <CommunityUploadScreen />
          <LogoInState />
        </>,
      );

    it("keeps a leftover file off it", async () => {
      let found = (_file: File) => {};
      vi.mocked(readPendingCommunityAvatarFile).mockReturnValue(
        new Promise((resolve) => (found = resolve)),
      );
      renderScreen();
      startNextLogoDraft();
      await act(async () => found(chosen));
      expect(screen.queryByRole("img", { name: copy.previewAlt })).toBeNull();
      expect(document.querySelector("output")).toHaveTextContent(/^$/);
    });

    it.each(["ends", "fails"])(
      "keeps an upload that %s off it, and says nothing",
      async (how) => {
        let end = () => {};
        vi.mocked(uploadCreateFlowFile).mockReturnValue(
          new Promise((resolve, reject) => {
            end = () =>
              how === "fails"
                ? reject(new Error("network"))
                : resolve({
                    url: "/api/uploads/old",
                    id: "11111111-1111-4111-8111-111111111111",
                    mimeType: "image/png",
                    byteLength: pngBytes.byteLength,
                  });
          }),
        );
        renderScreen();
        fireEvent.change(fileInput(), { target: { files: [chosen] } });
        await screen.findByRole("img", { name: copy.previewAlt });
        startNextLogoDraft();
        await act(async () => end());

        expect(screen.queryByRole("img", { name: copy.previewAlt })).toBeNull();
        expect(document.querySelector("[role=status]")).toBeEmptyDOMElement();
        expect(document.querySelector("output")).toHaveTextContent(/^$/);
      },
    );
  });
});
