import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AskOrganizerInquiryModal from "../../app/components/modals/AskOrganizerInquiry";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { FORM_SEND_LIMIT_MS } from "../../lib/sendForm";
import messages from "../../messages/en/marketing";

const copy = messages.modals.askOrganizerInquiry;
const EMAIL = "person@example.org";
const QUESTION = "How do we begin with six people?";

const onClose = vi.fn();
const send = vi.fn();
/** One entry for each send, in order. Each waits until a test answers it. */
let answers: Array<(_response: Response) => void>;

const dialog = (isOpen: boolean) => (
  <MessagesProvider messages={messages}>
    <AskOrganizerInquiryModal isOpen={isOpen} onClose={onClose} />
  </MessagesProvider>
);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  answers = [];
  send.mockImplementation(
    () => new Promise<Response>((resolve) => answers.push(resolve)),
  );
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  send.mockReset();
  onClose.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const typist = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const email = () => screen.getByLabelText(copy.emailLabel);
const question = () => screen.getByLabelText(copy.questionLabel);
const sendButton = () =>
  screen.getByRole("button", { name: copy.submitButton });
const closeButton = () => screen.getAllByRole("button", { name: "Close" })[0];
const thanks = () => screen.queryByRole("heading", { name: copy.successTitle });

function ask(message: string) {
  fireEvent.change(email(), { target: { value: EMAIL } });
  fireEvent.change(question(), { target: { value: message } });
  sendButton().focus();
  fireEvent.submit(document.querySelector("form")!);
}
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const reply = (index: number, status: number) =>
  act(async () => {
    answers[index](
      new Response(JSON.stringify({ ok: status === 200 }), { status }),
    );
    await vi.advanceTimersByTimeAsync(0);
  });

describe("The Send button while it sends", () => {
  const button = () =>
    document.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  it("says Sending, keeps focus and sends once however it is pressed", async () => {
    render(dialog(true));
    expect(button()).toHaveAccessibleName(copy.submitButton);
    ask(QUESTION);
    await wait(500);
    expect(button()).toHaveAccessibleName(copy.submitting);
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toBeEnabled();
    expect(button()).toHaveFocus();

    fireEvent.click(button());
    const user = typist();
    await user.keyboard("{Enter}");
    await user.type(email(), "{Enter}");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("is free again after a failed send, with the words kept", async () => {
    render(dialog(true));
    ask(QUESTION);
    await wait(500);
    await reply(0, 500);

    expect(screen.getAllByText(copy.sendFailed)[0]).toBeInTheDocument();
    expect(button()).toHaveAccessibleName(copy.submitButton);
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(email()).toHaveValue(EMAIL);
    expect(question()).toHaveValue(QUESTION);

    fireEvent.click(button());
    expect(send).toHaveBeenCalledTimes(2);
    await wait(500);
    expect(button()).toHaveAccessibleName(copy.submitting);
  });

  it("does not say Sending over a field that must be corrected", async () => {
    render(dialog(true));
    ask("Too short");
    await wait(500);
    expect(button()).toHaveAccessibleName(copy.submitButton);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("Ask an organizer when the answer never comes", () => {
  it("keeps the question, says so, and lets the reader send again", async () => {
    render(dialog(true));
    ask(QUESTION);
    await wait(FORM_SEND_LIMIT_MS - 1_000);
    expect(screen.queryByText(copy.sendFailed)).not.toBeInTheDocument();
    await wait(1_000);

    expect(screen.getAllByText(copy.sendFailed)[0]).toBeInTheDocument();
    expect(email()).toHaveValue(EMAIL);
    expect(question()).toHaveValue(QUESTION);
    expect(sendButton()).toHaveFocus();

    fireEvent.submit(document.querySelector("form")!);
    expect(send).toHaveBeenCalledTimes(2);
    await reply(1, 200);
    expect(thanks()).toBeInTheDocument();
  });

  it("lets the reader close again", async () => {
    render(dialog(true));
    ask(QUESTION);
    fireEvent.click(closeButton());
    await wait(0);
    expect(
      screen.queryByRole("button", {
        name: copy.leaveProceed,
      }),
    ).not.toBeInTheDocument();

    await wait(FORM_SEND_LIMIT_MS);
    fireEvent.click(closeButton());
    fireEvent.click(
      await screen.findByRole("button", {
        name: copy.leaveProceed,
      }),
    );
    await wait(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("Ask an organizer when an old answer comes late", () => {
  it("leaves a newer send alone", async () => {
    render(dialog(true));
    ask(QUESTION);
    await wait(FORM_SEND_LIMIT_MS);
    ask("A second question, not yet answered.");
    await reply(0, 200);

    expect(thanks()).not.toBeInTheDocument();
    expect(question()).toHaveValue("A second question, not yet answered.");
    expect(question()).toHaveAttribute("readonly");
    fireEvent.submit(document.querySelector("form")!);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([200, 500])(
    "leaves a dialog that was closed and opened again alone (%s)",
    async (status) => {
      const { rerender } = render(dialog(true));
      ask(QUESTION);
      rerender(dialog(false));
      rerender(dialog(true));
      fireEvent.change(question(), { target: { value: "Something new" } });
      await reply(0, status);

      expect(thanks()).not.toBeInTheDocument();
      expect(screen.queryByText(copy.sendFailed)).not.toBeInTheDocument();
      expect(question()).toHaveValue("Something new");
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it("does not free a newer send in a dialog opened again", async () => {
    const { rerender } = render(dialog(true));
    ask(QUESTION);
    rerender(dialog(false));
    rerender(dialog(true));
    ask("A second question, not yet answered.");
    await reply(0, 500);
    expect(question()).toHaveAttribute("readonly");
    await reply(1, 200);
    expect(thanks()).toBeInTheDocument();
  });
});

describe("Editing Ask an organizer while it sends", () => {
  it("keeps Backspace from leaving the page until the send ends", async () => {
    render(dialog(true));
    ask(QUESTION);
    // `false` means the browser's own action was stopped.
    const backspace = (target: HTMLElement) =>
      fireEvent.keyDown(target, { key: "Backspace" });
    expect(backspace(email())).toBe(false);
    expect(backspace(question())).toBe(false);
    expect(backspace(sendButton())).toBe(false);

    await reply(0, 500);
    expect(backspace(email())).toBe(true);
    expect(backspace(question())).toBe(true);
  });

  const editBoth = async () => {
    const user = typist();
    await user.type(email(), "x");
    await user.type(question(), " And one more thing.");
    expect(email()).toHaveValue(EMAIL);
    expect(question()).toHaveValue(QUESTION);
    expect(email()).toBeEnabled();
    expect(question()).toBeEnabled();
    return user;
  };

  it("holds the question still, then thanks the reader", async () => {
    render(dialog(true));
    ask(QUESTION);
    expect(sendButton()).toHaveFocus();
    await editBoth();
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
      email: EMAIL,
      message: QUESTION,
    });
    await reply(0, 200);
    expect(thanks()).toBeInTheDocument();
  });

  it("gives the question back to edit after a failure", async () => {
    render(dialog(true));
    ask(QUESTION);
    const user = await editBoth();
    await reply(0, 500);
    expect(email()).toHaveValue(EMAIL);
    expect(question()).toHaveValue(QUESTION);
    await user.type(question(), " Thanks.");
    expect(question()).toHaveValue(`${QUESTION} Thanks.`);
    await user.type(email(), "x");
    expect(email()).toHaveValue(`${EMAIL}x`);
  });
});
