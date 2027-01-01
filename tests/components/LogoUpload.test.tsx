import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import LogoUpload, {
  type LogoUploadProps,
} from "../../app/components/controls/LogoUpload";
import type { LogoUploadStatus } from "../../app/hooks";
import messages from "../../messages/en/index";
import { fireEvent, renderWithProviders, screen } from "../utils/test-utils";

const words = messages.logoUpload;
const OLD = "/api/uploads/old";
const sending = (patch = {}): LogoUploadStatus => ({
  kind: "sending",
  previewUrl: "blob:new",
  progress: 0.5,
  hasRing: true,
  isSlow: false,
  ...patch,
});
const failed: LogoUploadStatus = { kind: "failed", reason: "failed" };

const press = {
  onFile: vi.fn(),
  onCancel: vi.fn(),
  onRetry: vi.fn(),
  onRemove: vi.fn(),
};

beforeEach(() => {
  Object.values(press).forEach((fn) => fn.mockClear());
  vi.useFakeTimers({ toFake: ["Date"], now: 0 });
});
afterEach(() => vi.useRealTimers());

function open(props: Partial<LogoUploadProps> = {}) {
  const element = (next: Partial<LogoUploadProps>) => (
    <LogoUpload
      label="Add a logo"
      communityName="Oak Street Garden"
      status={{ kind: "idle" }}
      {...press}
      {...next}
    />
  );
  const { rerender } = renderWithProviders(element(props));
  return (next: Partial<LogoUploadProps>) => rerender(element(next));
}
const buttons = () =>
  screen.getAllByRole("button").map((button) => button.textContent);
const picture = () => screen.queryByRole("img", { name: words.previewAlt });
const visibleLine = () =>
  document.getElementById(
    screen.getAllByRole("button")[0].getAttribute("aria-describedby") ?? "",
  );
const announced = () => screen.getByRole("status").textContent;

describe("LogoUpload", () => {
  it.each([
    [words.upload, {}],
    [words.replace, { logoUrl: OLD }],
  ])("has %s once, and no file field beside it", (name, props) => {
    open(props);
    expect(screen.getAllByRole("button", { name })).toHaveLength(1);
    // Browsers call a file field a button too, jsdom does not.
    expect(document.querySelector('input[type="file"]')).not.toBeVisible();
  });

  it.each<
    [
      string,
      Partial<LogoUploadProps>,
      { buttons: string[]; src?: string; line?: string; says?: string },
    ]
  >([
    ["no logo", {}, { buttons: [words.upload], line: words.formats }],
    [
      "a logo",
      { logoUrl: OLD },
      {
        buttons: [words.replace, words.remove],
        src: OLD,
        line: words.formats,
      },
    ],
    [
      "the first half second",
      { logoUrl: OLD, status: sending({ hasRing: false }) },
      {
        buttons: [words.replace, words.remove],
        src: "blob:new",
        line: words.formats,
      },
    ],
    [
      "an upload",
      { status: sending() },
      {
        buttons: [words.cancel],
        src: "blob:new",
        line: words.uploading,
        says: words.uploading,
      },
    ],
    [
      "a slow upload",
      { logoUrl: OLD, status: sending({ isSlow: true }) },
      {
        buttons: [words.cancel],
        src: "blob:new",
        line: words.stillUploading,
        says: words.stillUploading,
      },
    ],
    [
      "a new logo",
      {
        logoUrl: "/api/uploads/new",
        status: {
          kind: "added",
          previewUrl: "blob:new",
          url: "/api/uploads/new",
        },
      },
      {
        buttons: [words.replace, words.remove],
        src: "blob:new",
        line: words.formats,
        says: words.added,
      },
    ],
    [
      "a failed first logo",
      { status: failed },
      {
        buttons: [words.tryAgain, words.cancel],
        line: words.failed,
        says: words.failed,
      },
    ],
    [
      "a failed second logo",
      { logoUrl: OLD, status: failed },
      {
        buttons: [words.tryAgain, words.cancel],
        src: OLD,
        line: words.failedOldKept,
        says: words.failedOldKept,
      },
    ],
    [
      "a file that is too large",
      { status: { kind: "failed", reason: "tooLarge" } },
      {
        buttons: [words.upload],
        line: words.tooLarge,
        says: words.tooLarge,
      },
    ],
    [
      "a file the account has no room for",
      { status: { kind: "failed", reason: "noRoom" } },
      {
        buttons: [words.upload],
        line: words.noRoom,
        says: words.noRoom,
      },
    ],
    [
      "a file it cannot use",
      { logoUrl: OLD, status: { kind: "failed", reason: "invalidType" } },
      {
        buttons: [words.replace, words.remove],
        src: OLD,
        line: words.invalidType,
        says: words.invalidType,
      },
    ],
    [
      "a logo whose file is gone",
      { logoUrl: OLD, isGone: true },
      { buttons: [words.upload], line: words.gone, says: words.gone },
    ],
    [
      "an upload in place of a logo that is gone",
      { logoUrl: OLD, isGone: true, status: sending() },
      {
        buttons: [words.cancel],
        src: "blob:new",
        line: words.uploading,
        says: words.uploading,
      },
    ],
    [
      "a failed upload in place of a logo that is gone",
      { logoUrl: OLD, isGone: true, status: failed },
      {
        buttons: [words.tryAgain, words.cancel],
        line: words.failed,
        says: words.failed,
      },
    ],
  ])("shows %s", (_what, props, shown) => {
    open(props);
    expect(buttons()).toEqual(shown.buttons);
    expect(picture()?.getAttribute("src")).toBe(shown.src);
    expect(visibleLine()?.textContent ?? "").toBe(shown.line ?? "");
    expect(announced()).toBe(shown.says ?? "");
  });

  it("keeps focus on the main button from Upload to Cancel to Replace", async () => {
    const show = open();
    const main = screen.getByRole("button", { name: words.upload });
    main.focus();
    show({ status: sending() });
    expect(screen.getByRole("button", { name: words.cancel })).toHaveFocus();
    await userEvent.click(main);
    expect(press.onCancel).toHaveBeenCalledTimes(1);
    show({ logoUrl: OLD });
    expect(screen.getByRole("button", { name: words.replace })).toHaveFocus();
  });

  it("ignores a press on Remove for its first second", async () => {
    const show = open({ status: sending() });
    show({ logoUrl: OLD });
    const remove = screen.getByRole("button", { name: words.remove });
    vi.setSystemTime(999);
    await userEvent.click(remove);
    expect(press.onRemove).not.toHaveBeenCalled();
    vi.setSystemTime(1000);
    await userEvent.click(remove);
    expect(press.onRemove).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: words.replace })).toHaveFocus();
  });

  it("sends the same file again, or puts the failure away", async () => {
    open({ status: failed });
    await userEvent.click(screen.getByRole("button", { name: words.tryAgain }));
    expect(press.onRetry).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: words.cancel }));
    expect(press.onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: words.tryAgain })).toHaveFocus();
  });

  it("takes a dropped file and says where to drop it", () => {
    open();
    const box = screen.getByRole("group", { name: "Add a logo" });
    fireEvent.dragOver(box);
    expect(visibleLine()).toHaveTextContent(words.drop);
    const file = new File(["x"], "oak.png", { type: "image/png" });
    fireEvent.drop(box, { dataTransfer: { files: [file] } });
    expect(press.onFile).toHaveBeenCalledWith(file);
    expect(visibleLine()).toHaveTextContent(words.formats);
  });

  it("gets taller with large text, which would otherwise stick out of the box", () => {
    open();
    const box = screen.getByRole("group", { name: "Add a logo" });
    expect(box).toHaveClass("min-h-[128px]");
    expect(box.className).not.toMatch(/(^| )h-/);
  });

  it("offers Upload again when the stored picture does not open", () => {
    open({ logoUrl: OLD });
    fireEvent.error(picture()!);
    expect(picture()).toBeNull();
    expect(buttons()).toEqual([words.upload]);
  });

  it("uses the dialog's own words while there is nothing else to say", () => {
    const show = open({ layout: "field", hint: "Optional." });
    expect(visibleLine()).toHaveTextContent("Optional.");
    show({ layout: "field", hint: "Optional.", status: failed });
    expect(visibleLine()).toHaveTextContent(words.failed);
  });
});
