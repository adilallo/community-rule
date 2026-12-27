import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import ButtonError from "../../app/components/buttons/ButtonError";
import LiveRegions from "../../app/_components/LiveRegions";
import { componentTestSuite } from "../utils/componentTestSuite";

type Props = React.ComponentProps<typeof ButtonError>;

componentTestSuite<Props>({
  component: ButtonError,
  name: "ButtonError",
  props: { error: "It was not sent. Try again." },
  testCases: { renders: true, accessibility: true },
});

describe("ButtonError", () => {
  it("shows the words, describes its button and speaks once per failure", () => {
    vi.useFakeTimers();
    const place = (error: string | null) => (
      <>
        <LiveRegions />
        <button aria-describedby="send-error">Send</button>
        <ButtonError id="send-error" error={error} />
      </>
    );
    const { container, rerender } = render(place(null));
    const spoken = () =>
      container.querySelectorAll('[aria-live="assertive"] p').length;

    rerender(place("It was not sent."));
    act(() => vi.advanceTimersByTime(100));
    expect(screen.getByRole("button")).toHaveAccessibleDescription(
      "It was not sent.",
    );
    expect(spoken()).toBe(1);

    rerender(place(null));
    rerender(place("It was not sent."));
    act(() => vi.advanceTimersByTime(100));
    expect(spoken()).toBe(2);
    vi.useRealTimers();
  });
});
