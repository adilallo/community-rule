import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorkshopSignup from "../../app/components/sections/WorkshopSignup";
import { FORM_SEND_LIMIT_MS } from "../../lib/sendForm";
import messages from "../../messages/en/index";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
} from "../utils/test-utils";

const { challenges, errors, sent } = messages.pages.workshops.signup;

const ANSWERS = {
  challengeOther: "A hard vote",
  unspokenQuestion: "Who decides when we merge?",
  organizationName: "Test Housing Co-op",
  organizationKind: "housing-coop",
  memberCount: "under-1000",
  contactName: "Test Person",
  email: "person@example.org",
};
const TEXT_FIELDS = [
  "challengeOther",
  "unspokenQuestion",
  "organizationName",
  "contactName",
  "email",
] as const;
const SELECTS = { organizationKind: "credit-union", memberCount: "1000-10000" };

const field = (name: string) =>
  document.querySelector(`[name="${name}"]`) as HTMLInputElement;
const box = (id: string) =>
  screen.getByLabelText(
    challenges.options.find((option) => option.id === id)!.label,
  );
const [FIRST_BOX, SECOND_BOX] = challenges.options.map((option) => option.id);
const sendButton = () =>
  document.querySelector('button[type="submit"]') as HTMLButtonElement;
const submit = () => fireEvent.submit(document.querySelector("form")!);

const send = vi.fn();
let answers: Array<(_response: Response) => void>;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  answers = [];
  send.mockImplementation(
    () => new Promise<Response>((resolve) => answers.push(resolve)),
  );
  vi.stubGlobal("fetch", send);
  renderWithProviders(<WorkshopSignup issuedAt={Date.now() - 60_000} />);
  fireEvent.click(box(FIRST_BOX));
  fireEvent.click(box("something-else"));
  for (const [name, value] of Object.entries(ANSWERS)) {
    fireEvent.change(field(name), { target: { value } });
  }
  sendButton().focus();
  submit();
});
afterEach(() => {
  send.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const reply = (index: number, body: unknown, status: number) =>
  act(async () => {
    answers[index](new Response(JSON.stringify(body), { status }));
    await vi.advanceTimersByTimeAsync(0);
  });

function expectSubmittedAnswers() {
  for (const [name, value] of Object.entries(ANSWERS)) {
    expect(field(name)).toHaveValue(value);
  }
  expect(box(FIRST_BOX)).toBeChecked();
  expect(box("something-else")).toBeChecked();
  expect(box(SECOND_BOX)).not.toBeChecked();
}

async function tryToEdit() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  for (const name of TEXT_FIELDS) await user.type(field(name), "x");
  await user.click(box(FIRST_BOX));
  box(SECOND_BOX).focus();
  await user.keyboard(" ");
  for (const [name, value] of Object.entries(SELECTS)) {
    await user.selectOptions(field(name), value);
  }
  await user.selectOptions(field("organizationKind"), "");
  return user;
}

describe("Workshop form when the answer never comes", () => {
  it("keeps the answers, says so, and lets the reader send again", async () => {
    await wait(FORM_SEND_LIMIT_MS - 1_000);
    expect(screen.queryByText(errors.failed)).not.toBeInTheDocument();
    await wait(1_000);
    expect(screen.getByText(errors.failed)).toBeVisible();
    expect(sendButton()).toHaveFocus();
    expectSubmittedAnswers();

    submit();
    expect(send).toHaveBeenCalledTimes(2);
    await reply(0, { status: "sent" }, 200);
    expect(screen.queryByText(sent.title)).not.toBeInTheDocument();
    submit();
    expect(send).toHaveBeenCalledTimes(2);
    await reply(1, { status: "sent" }, 200);
    expect(screen.getByText(sent.title)).toBeVisible();
  });
});

describe("Workshop form sent in its first seconds", () => {
  it("asks to send again, keeps the answers, then thanks the reader in the form's place", async () => {
    await reply(0, { status: "rate_limited" }, 429);
    expect(screen.getByText(errors.rateLimited)).toBeVisible();
    expect(screen.queryByText(sent.title)).not.toBeInTheDocument();
    expect(sendButton()).toHaveFocus();
    expectSubmittedAnswers();

    submit();
    await reply(1, { status: "sent" }, 200);
    expect(send.mock.calls[1][1].body).toBe(send.mock.calls[0][1].body);
    expect(screen.getByText(sent.title)).toHaveFocus();
    expect(document.querySelector("form")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Editing the workshop form while it sends", () => {
  it("keeps Backspace from leaving the page until the send ends", async () => {
    // `false` means the browser's own action was stopped.
    const backspace = (target: HTMLElement) =>
      fireEvent.keyDown(target, { key: "Backspace" });
    const held = [
      ...Object.keys(ANSWERS).map(field),
      box(FIRST_BOX),
      sendButton(),
    ];
    for (const target of held) expect(backspace(target)).toBe(false);

    await reply(0, { status: "failed" }, 500);
    for (const name of TEXT_FIELDS) expect(backspace(field(name))).toBe(true);
  });

  it("holds every answer still, then thanks the reader", async () => {
    expect(sendButton()).toHaveFocus();
    await tryToEdit();
    expectSubmittedAnswers();
    for (const name of Object.keys(ANSWERS)) expect(field(name)).toBeEnabled();
    expect(box(FIRST_BOX)).toBeEnabled();
    await reply(0, { status: "sent" }, 200);
    expect(screen.getByText(sent.title)).toBeVisible();
  });

  it("gives every answer back to edit after a failure", async () => {
    const user = await tryToEdit();
    await reply(0, { status: "failed" }, 500);
    expect(screen.getByText(errors.failed)).toBeVisible();
    expectSubmittedAnswers();

    for (const name of TEXT_FIELDS) {
      await user.type(field(name), "x");
      expect(field(name)).toHaveValue(`${ANSWERS[name]}x`);
    }
    await user.click(box(FIRST_BOX));
    expect(box(FIRST_BOX)).not.toBeChecked();
    for (const [name, value] of Object.entries(SELECTS)) {
      await user.selectOptions(field(name), value);
      expect(field(name)).toHaveValue(value);
    }
  });
});
