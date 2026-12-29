import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOverlayPointerClose } from "../../app/components/modals/Create/overlayPointerClose";

const scrim = { id: "scrim" };
const dialog = { id: "dialog" };

describe("createOverlayPointerClose", () => {
  const onClose = vi.fn();
  let isJustOpened = false;
  let handlers: ReturnType<typeof createOverlayPointerClose>;

  beforeEach(() => {
    onClose.mockReset();
    isJustOpened = false;
    handlers = createOverlayPointerClose(onClose, () => isJustOpened);
  });

  const press = (from: object, to: object, pointerType = "mouse") => {
    handlers.onPointerDown({
      target: from,
      currentTarget: scrim,
      pointerType,
    } as never);
    handlers.onPointerUp({ target: to, currentTarget: scrim } as never);
  };
  const click = (detail = 1) =>
    handlers.onClick({ target: scrim, currentTarget: scrim, detail } as never);

  it("closes on the click after a press on the scrim", () => {
    press(scrim, scrim);
    expect(onClose).not.toHaveBeenCalled();
    click();
    expect(onClose).toHaveBeenCalledTimes(1);
    click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["from the dialog to the scrim", dialog, scrim],
    ["from the scrim to the dialog", scrim, dialog],
  ])("stays open after a press %s", (_name, from, to) => {
    press(from, to);
    click();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stays open on the second click of a double click", () => {
    press(scrim, scrim);
    click(2);
    expect(onClose).not.toHaveBeenCalled();
    press(scrim, scrim);
    click(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["touch", 0],
    ["pen", 0],
    ["mouse", 1],
  ])("counts a %s on a new dialog %i times", (pointerType, times) => {
    isJustOpened = true;
    press(scrim, scrim, pointerType);
    click();
    expect(onClose).toHaveBeenCalledTimes(times);
    isJustOpened = false;
    press(scrim, scrim, pointerType);
    click();
    expect(onClose).toHaveBeenCalledTimes(times + 1);
  });
});
