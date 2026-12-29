import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders, screen, waitFor } from "../utils/test-utils";
import messages from "../../messages/en/index";
import { rememberLoginEmail } from "../../app/(app)/create/utils/lastLoginEmail";
import { useAuthModal } from "../../app/contexts/AuthModalContext";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const copy = messages.pages.login;
const SENDING = copy.sending;

function OpenLogin() {
  const { openLogin } = useAuthModal();
  return (
    <button type="button" onClick={() => openLogin()}>
      open
    </button>
  );
}

const networkFull = (retryAfterMs: number) =>
  Response.json(
    {
      error: { code: "rate_limited", message: "Too many requests" },
      details: { retryAfterMs, limit: "network" },
    },
    { status: 429 },
  );

let reply: () => Promise<Response>;

beforeEach(() => {
  sessionStorage.clear();
  reply = async () => new Response('{"ok":true}', { status: 200 });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => reply()),
  );
});

async function openDialog() {
  const user = userEvent.setup();
  renderWithProviders(<OpenLogin />);
  await user.click(screen.getByRole("button", { name: "open" }));
  const dialog = await screen.findByRole("dialog", { name: copy.title });
  const field = screen.getByRole("textbox", { name: copy.emailLabel });
  return { user, dialog, field };
}

function describedText(control: HTMLElement): string {
  return (control.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");
}

describe("Log in dialog", () => {
  it("ties a bad address's error to the field", async () => {
    const { user, field } = await openDialog();
    await user.type(field, "ana{Enter}");
    await waitFor(() => expect(field).toBeInvalid());
    expect(describedText(field)).toContain(copy.errors.emailMissingAt);
  });

  it.each([
    {
      name: "the server fails",
      answer: async () => new Response("{}", { status: 503 }),
      words: copy.errors.sendFailed,
    },
    {
      name: "the server cannot be reached",
      answer: async () => {
        throw new TypeError("Failed to fetch");
      },
      words: copy.errors.network,
    },
    {
      name: "links are asked for too fast",
      answer: async () =>
        new Response(
          JSON.stringify({
            error: { code: "rate_limited", message: "Too many requests" },
            details: { retryAfterMs: 45_000 },
          }),
          { status: 429 },
        ),
      words: copy.errors.rateLimited.replace("{seconds}", "45"),
    },
    {
      name: "the whole network asks for links too fast",
      answer: async () => networkFull(45_000),
      words:
        "Many people on this network asked for a link just now. Try again in 45 seconds.",
    },
    {
      name: "the network has used up its hour",
      answer: async () => networkFull(1_790_000),
      words:
        "Many people on this network asked for a link just now. Try again in 30 minutes.",
    },
  ])(
    "says under the field, once and inside the dialog, that $name",
    async ({ answer, words }) => {
      reply = answer;
      const { user, dialog, field } = await openDialog();
      await user.type(field, "ana@example.org{Enter}");

      await waitFor(() => expect(dialog).toHaveTextContent(words));
      expect(describedText(field)).toContain(words);
      expect(screen.getAllByText(words)).toHaveLength(1);
      expect(field).toHaveValue("ana@example.org");
      expect(dialog.contains(document.activeElement)).toBe(true);
    },
  );

  it("takes the failure away once the address is edited, and sends again", async () => {
    reply = async () => new Response("{}", { status: 503 });
    const { user, dialog, field } = await openDialog();
    await user.type(field, "ana@example.org{Enter}");
    await waitFor(() =>
      expect(dialog).toHaveTextContent(copy.errors.sendFailed),
    );

    reply = async () => new Response('{"ok":true}', { status: 200 });
    await user.type(field, ".uk");
    expect(screen.queryByText(copy.errors.sendFailed)).not.toBeInTheDocument();
    await user.type(field, "{Enter}");
    expect(
      await screen.findByRole("dialog", { name: copy.successTitle }),
    ).toHaveTextContent("ana@example.org.uk");
  });

  it("keeps focus in the dialog and announces that the link was sent", async () => {
    const { user, field } = await openDialog();
    await user.type(field, "ana@example.org{Enter}");

    const sent = await screen.findByRole("dialog", { name: copy.successTitle });
    expect(sent.contains(document.activeElement)).toBe(true);
    const live = [
      ...document.querySelectorAll('[role="status"], [aria-live="polite"]'),
    ].filter((el) => el.textContent?.includes("ana@example.org"));
    const heading = screen.getByRole("heading", { name: copy.successTitle });
    expect(live.length === 1 || document.activeElement === heading).toBe(true);
  });

  it("fades in only the words that change, and announces them", async () => {
    const { user, dialog, field } = await openDialog();
    const live = dialog.querySelector('[aria-live="polite"]');
    const mark = dialog.querySelector("[aria-live] svg");
    expect(dialog.querySelector(".motion-fade")).toBeNull();
    await user.type(field, "ana@example.org{Enter}");

    const heading = await screen.findByRole("heading", {
      name: copy.successTitle,
    });
    expect(heading.closest(".motion-fade")).not.toBeNull();
    expect(screen.getByRole("button", { name: copy.sendAgain })).toHaveClass(
      "motion-fade",
    );
    expect(live).toContainElement(heading);
    expect(live).toContainElement(mark as SVGElement);
    expect(mark?.closest(".motion-fade")).toBeNull();
  });

  it("says it is sending, on the button and aloud, and keeps focus", async () => {
    let answer = (_res: Response) => {};
    const { user, dialog, field } = await openDialog();
    reply = () => new Promise((resolve) => (answer = resolve));
    await user.type(field, "ana@example.org");
    await user.click(screen.getByRole("button", { name: copy.sendMagicLink }));

    expect(
      await screen.findByRole("button", { name: SENDING }),
    ).toBeInTheDocument();
    const live = [
      ...document.querySelectorAll('[role="status"], [aria-live="polite"]'),
    ].filter((el) => el.textContent?.includes(SENDING));
    expect(live).toHaveLength(1);
    expect(dialog.contains(document.activeElement)).toBe(true);

    answer(new Response("{}", { status: 503 }));
    expect(
      await screen.findByRole("button", { name: copy.sendMagicLink }),
    ).toBeEnabled();
    expect(field).toBeEnabled();
  });

  it("starts with the address just used in this tab, until the person types one", async () => {
    rememberLoginEmail("ana@example.org");
    const { user, field } = await openDialog();
    expect(field).toHaveValue("ana@example.org");
    await user.clear(field);
    expect(field).toHaveValue("");
  });
});
