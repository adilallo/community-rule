import { act, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateFlowMdUp } from "../../../app/(app)/create/hooks/useCreateFlowMdUp";

let isWide = false;
const listeners = new Set<() => void>();
let seen: boolean[] = [];

function Probe() {
  const mdUp = useCreateFlowMdUp();
  seen.push(mdUp);
  return <p>{mdUp ? "wide" : "narrow"}</p>;
}

describe("useCreateFlowMdUp", () => {
  beforeEach(() => {
    isWide = false;
    seen = [];
    vi.spyOn(window, "matchMedia").mockImplementation(
      () =>
        ({
          get matches() {
            return isWide;
          },
          addEventListener: (_: string, listener: () => void) =>
            listeners.add(listener),
          removeEventListener: (_: string, listener: () => void) =>
            listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );
  });
  afterEach(() => vi.restoreAllMocks());

  it("is right from the first time a step is drawn", () => {
    render(<Probe />);
    expect(new Set(seen)).toEqual(new Set([false]));
  });

  it("follows the width and stops when the step closes", () => {
    const { container, unmount } = render(<Probe />);
    isWide = true;
    act(() => listeners.forEach((listener) => listener()));
    expect(container).toHaveTextContent("wide");
    unmount();
    expect(listeners.size).toBe(0);
  });

  it("starts as the server drew it on a first load", async () => {
    const onRecoverableError = vi.fn();
    const box = document.createElement("div");
    box.innerHTML = renderToString(<Probe />);
    expect(box).toHaveTextContent("wide");
    const root = await act(async () =>
      hydrateRoot(box, <Probe />, { onRecoverableError }),
    );
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(box).toHaveTextContent("narrow");
    act(() => root.unmount());
  });
});
