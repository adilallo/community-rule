import { StrictMode } from "react";
import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useHasLeft } from "../../../app/hooks";

it("turns true when the page is gone, not on Strict Mode's extra cleanup", () => {
  const { result, unmount } = renderHook(() => useHasLeft(), {
    wrapper: StrictMode,
  });
  expect(result.current.current).toBe(false);
  unmount();
  expect(result.current.current).toBe(true);
});
