import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import AskOrganizerInquiryModal from "../../app/components/modals/AskOrganizerInquiry";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
// The words public pages get. The full set would hide a missing file.
import messages from "../../messages/en/marketing";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

const copy = messages.modals.askOrganizerInquiry;
const send = vi.fn();
const onClose = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", send);
  render(
    <MessagesProvider messages={messages}>
      <AskOrganizerInquiryModal isOpen onClose={onClose} />
    </MessagesProvider>,
  );
});
afterEach(() => {
  send.mockReset();
  onClose.mockReset();
  vi.unstubAllGlobals();
});

const email = () => screen.getByLabelText(copy.emailLabel);
const question = () => screen.getByLabelText(copy.questionLabel);
const sendButton = () =>
  screen.getByRole("button", { name: copy.submitButton });
const closeButton = () => screen.getAllByRole("button", { name: "Close" })[0];
function write(message: string) {
  fireEvent.change(email(), { target: { value: "person@example.org" } });
  fireEvent.change(question(), { target: { value: message } });
}
const submit = () => fireEvent.submit(document.querySelector("form")!);
const reply = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status });

describe("Ask an organizer", () => {
  it("never answers a question over 10,000 characters with send failed", async () => {
    send.mockResolvedValue(
      reply({ error: { message: "Message is too long" } }, 400),
    );
    write("a".repeat(11_234));
    submit();
    await waitFor(() => expect(question()).toBeInvalid());
    expect(question()).toHaveAccessibleDescription(
      expect.stringContaining(
        "A question can be up to 10,000 characters. Yours is over by 1,234.",
      ),
    );
    expect(send).not.toHaveBeenCalled();
    expect(screen.queryByText(copy.sendFailed)).not.toBeInTheDocument();
  });

  it("sends a question of exactly 10,000 characters", async () => {
    send.mockResolvedValue(reply({ ok: true }, 200));
    write("a".repeat(10_000));
    submit();
    await screen.findByRole("heading", { name: copy.successTitle });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the first field with an error", async () => {
    submit();
    await waitFor(() => expect(email()).toHaveFocus());
    expect(email()).toBeInvalid();
    expect(question()).toBeInvalid();

    // Fixing one field must not pull focus into the next.
    fireEvent.change(email(), { target: { value: "person@example.org" } });
    expect(email()).toHaveFocus();
    submit();
    await waitFor(() => expect(question()).toHaveFocus());
  });

  it("moves focus to the field the server refused", async () => {
    send.mockResolvedValue(
      reply({ error: { message: "Enter a valid email address" } }, 400),
    );
    write("How do we begin with six people?");
    sendButton().focus();
    submit();
    await waitFor(() => expect(email()).toHaveFocus());
    expect(email()).toHaveAccessibleDescription(copy.emailInvalid);
  });

  it("keeps focus in the dialog after a failed send", async () => {
    send.mockRejectedValue(new Error("offline"));
    write("How do we begin with six people?");
    sendButton().focus();
    submit();
    await screen.findAllByText(copy.sendFailed);
    expect(screen.getByRole("dialog")).toContainElement(
      document.activeElement as HTMLElement,
    );
    expect(document.activeElement).not.toBe(screen.getByRole("dialog"));
  });

  it("keeps focus on Send while sending, and sends once", async () => {
    let answer: (_response: Response) => void = () => {};
    send.mockReturnValue(
      new Promise<Response>((resolve) => {
        answer = resolve;
      }),
    );
    write("How do we begin with six people?");
    const button = sendButton();
    button.focus();
    submit();
    submit();
    expect(button).toHaveFocus();
    expect(button).toBeEnabled();
    expect(send).toHaveBeenCalledTimes(1);

    answer(reply({ ok: true }, 200));
    await screen.findByRole("heading", { name: copy.successTitle });
  });

  it("says Thanks once", async () => {
    send.mockResolvedValue(reply({ ok: true }, 200));
    write("How do we begin with six people?");
    submit();
    await screen.findByRole("heading", { name: copy.successTitle });
    const said = [
      ...screen.queryAllByRole("status"),
      ...screen.queryAllByRole("alert"),
    ].filter((el) => el.textContent?.includes(copy.successTitle));
    expect(said).toHaveLength(1);
    expect(said[0]).toHaveTextContent(copy.successDescription);
  });

  it("has no Back to home link", () => {
    expect(
      screen.queryByRole("link", { name: messages.pages.login.backToHome }),
    ).not.toBeInTheDocument();
  });

  it("keeps the emergency words under the question, next to its error", async () => {
    expect(question()).toHaveAccessibleDescription(copy.emergencyHint);
    expect(screen.getByText(copy.description)).toBeInTheDocument();
    submit();
    await waitFor(() =>
      expect(question()).toHaveAccessibleDescription(
        `${copy.emergencyHint} ${copy.questionTooShort}`,
      ),
    );
  });
});

describe("Closing Ask an organizer", () => {
  const ways: [string, () => void][] = [
    ["Close", () => fireEvent.click(closeButton())],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
    [
      "a press outside",
      () => {
        const scrim = screen.getByRole("dialog").parentElement!;
        fireEvent.pointerDown(scrim);
        fireEvent.pointerUp(scrim);
        fireEvent.click(scrim);
      },
    ],
  ];

  it.each(ways)(
    "%s closes at once with nothing typed",
    async (_name, leave) => {
      leave();
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    },
  );

  it.each(ways)(
    "%s asks before a typed question is lost",
    async (_name, leave) => {
      const user = userEvent.setup();
      fireEvent.change(question(), { target: { value: "How do we" } });
      leave();
      const ask = await screen.findByRole("dialog", {
        name: "Leave without sending?",
      });
      expect(ask).toHaveTextContent("Your question will be lost.");
      await user.click(screen.getByRole("button", { name: "Keep writing" }));
      expect(onClose).not.toHaveBeenCalled();
      expect(question()).toHaveValue("How do we");

      leave();
      await user.click(await screen.findByRole("button", { name: "Leave" }));
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("asks with Leave before Keep writing, and Escape goes on writing", async () => {
    const user = userEvent.setup();
    fireEvent.change(question(), { target: { value: "How do we" } });
    fireEvent.click(closeButton());
    const ask = within(
      await screen.findByRole("dialog", { name: "Leave without sending?" }),
    );
    await waitFor(() =>
      expect(ask.getByRole("button", { name: "Close" })).toHaveFocus(),
    );
    await user.tab();
    expect(ask.getByRole("button", { name: "Leave" })).toHaveFocus();
    await user.tab();
    expect(ask.getByRole("button", { name: "Keep writing" })).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Leave without sending?" }),
      ).not.toBeInTheDocument(),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(question()).toHaveValue("How do we");
  });

  it("closes at once when the question is emptied again", async () => {
    fireEvent.change(email(), { target: { value: "person@example.org" } });
    fireEvent.change(question(), { target: { value: "How do we" } });
    fireEvent.change(question(), { target: { value: "" } });
    fireEvent.click(closeButton());
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("closes at once after the question is sent", async () => {
    send.mockResolvedValue(reply({ ok: true }, 200));
    write("How do we begin with six people?");
    submit();
    await screen.findByRole("heading", { name: copy.successTitle });
    const buttons = screen.getAllByRole("button", {
      name: copy.closeAfterSuccess,
    });
    expect(buttons).toHaveLength(2);
    expect(buttons[1]).toBeEnabled();
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
