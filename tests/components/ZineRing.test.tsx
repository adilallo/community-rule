import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ListenFor from "../../app/(marketing)/blog/integrating-new-members-without-dilution/_components/ListenFor";
import Ring from "../../app/(marketing)/blog/integrating-new-members-without-dilution/_components/Ring";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const windowWidth = window.innerWidth;

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  window.innerWidth = windowWidth;
});

describe("the ring of zine 003", () => {
  it("lets in one person at a time and starts over when it is full", async () => {
    window.innerWidth = 390;
    const user = userEvent.setup();
    render(
      <Ring alt="A ring of knitting" drawing={<i data-testid="start" />}>
        <h2>Keep the ring</h2>
      </Ring>,
    );
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();

    const letIn = () =>
      screen.getByRole("button", { name: "Let one more person into the ring" });
    letIn().focus();
    await user.keyboard("{Enter}");
    expect(status).toHaveTextContent("17 people in the ring.");
    expect(screen.queryByTestId("start")).not.toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "A ring of knitting" }),
    ).toBeInTheDocument();

    for (let press = 0; press < 9; press += 1) await user.click(letIn());
    expect(status).toHaveTextContent("26 people in the ring. It is full.");

    await user.click(
      screen.getByRole("button", { name: "Start the ring over" }),
    );
    expect(status).toHaveTextContent("16 people in the ring.");
    expect(screen.getByTestId("start")).toBeInTheDocument();
  });
});

describe("the words to listen for in zine 003", () => {
  const word = () => screen.getByRole("button", { name: /^CLIENTS/ });

  it("adds a mark with every press, ten at most, and keeps them", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ListenFor words={["CLIENTS", "TRIAGE"]} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    for (let press = 0; press < 12; press += 1) await user.click(word());
    expect(word()).toHaveAccessibleName("CLIENTS , 10 of 10 marks");
    unmount();

    render(<ListenFor words={["CLIENTS", "TRIAGE"]} />);
    expect(word()).toHaveAccessibleName("CLIENTS , 10 of 10 marks");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("takes a mark away with a key or a press on it", async () => {
    const user = userEvent.setup();
    render(<ListenFor words={["CLIENTS", "TRIAGE"]} />);
    word().focus();
    await user.keyboard("{Enter} {Enter}");
    expect(word()).toHaveAccessibleName("CLIENTS , 3 of 10 marks");
    await user.keyboard("{Backspace}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "CLIENTS, 2 of 10 marks",
    );
    const mark = word().querySelector("[data-mark='0']");
    await user.click(mark as Element);
    expect(word()).toHaveAccessibleName("CLIENTS , 1 of 10 marks");
    await user.keyboard("{Delete}{Delete}");
    expect(word()).toHaveAccessibleName("CLIENTS , 0 of 10 marks");
    expect(window.localStorage).toHaveLength(0);
  });
});
