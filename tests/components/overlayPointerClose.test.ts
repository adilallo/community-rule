import { describe, expect, it, vi } from "vitest";
import { createOverlayPointerClose } from "../../app/components/modals/Create/overlayPointerClose";

function pointerEvent(target: object, currentTarget: object) {
  return { target, currentTarget } as never;
}

describe("createOverlayPointerClose", () => {
  it("closes only when press starts and ends on the scrim", () => {
    const onClose = vi.fn();
    const handlers = createOverlayPointerClose(onClose, () => false);
    const scrim = { id: "scrim" };
    const dialog = { id: "dialog" };

    handlers.onPointerDown(pointerEvent(scrim, scrim));
    handlers.onPointerUp(pointerEvent(dialog, scrim));
    expect(onClose).not.toHaveBeenCalled();

    handlers.onPointerDown(pointerEvent(dialog, scrim));
    handlers.onPointerUp(pointerEvent(scrim, scrim));
    expect(onClose).not.toHaveBeenCalled();

    handlers.onPointerDown(pointerEvent(scrim, scrim));
    handlers.onPointerUp(pointerEvent(scrim, scrim));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
