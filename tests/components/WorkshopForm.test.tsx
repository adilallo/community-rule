import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorkshopSignup from "../../app/components/sections/WorkshopSignup";
import messages from "../../messages/en/index";
import {
  fireEvent,
  renderWithProviders,
  screen,
  waitFor,
} from "../utils/test-utils";

const { errors, challenges, question } = messages.pages.workshops.signup;

const field = (name: string) =>
  document.querySelector(`[name="${name}"]`) as HTMLInputElement;
const submit = () => fireEvent.submit(document.querySelector("form")!);

const REQUIRED = [
  "organizationName",
  "organizationKind",
  "memberCount",
  "contactName",
  "email",
];

function fillAll() {
  fireEvent.click(screen.getByLabelText(challenges.options[0].label));
  for (const [name, value] of Object.entries({
    organizationName: "Test Housing Co-op",
    organizationKind: "housing-coop",
    memberCount: "under-1000",
    contactName: "Test Person",
    email: "person@example.org",
  })) {
    fireEvent.change(field(name), { target: { value } });
  }
}

const send = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", send));
afterEach(() => {
  send.mockReset();
  vi.unstubAllGlobals();
});

const show = (props = {}) =>
  renderWithProviders(
    <WorkshopSignup issuedAt={Date.now() - 60_000} {...props} />,
  );

describe("Workshop form names and errors", () => {
  it("names the question area with its visible question", () => {
    show();
    expect(field("unspokenQuestion")).toHaveAccessibleName(
      expect.stringContaining(question.label),
    );
  });

  it.each(REQUIRED)("says %s is required", (name) => {
    show();
    expect(field(name)).toBeRequired();
  });

  it("offers autofill for the name and the email", () => {
    show();
    expect(field("contactName")).toHaveAttribute("autocomplete", "name");
    expect(field("email")).toHaveAttribute("autocomplete", "email");
  });

  it.each(REQUIRED)("reads the error with %s", (name) => {
    show();
    submit();
    expect(field(name)).toHaveAccessibleDescription(
      expect.stringContaining(errors[name as keyof typeof errors]),
    );
  });

  it("moves focus to the first answer with an error", async () => {
    show();
    submit();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByLabelText(challenges.options[0].label),
      ),
    );
  });
});

describe("Workshop form keeps focus", () => {
  it("says a question over 1,000 characters is too long", () => {
    show();
    fillAll();
    fireEvent.change(field("unspokenQuestion"), {
      target: { value: "a".repeat(1001) },
    });
    submit();
    expect(field("unspokenQuestion")).toHaveAccessibleDescription(
      expect.stringContaining(errors.unspokenQuestion),
    );
    expect(send).not.toHaveBeenCalled();
  });

  it.each(["Send", "a field"])(
    "puts focus on Send and says so under it when a send from %s fails",
    async (from) => {
      send.mockResolvedValue(new Response("{}", { status: 500 }));
      show();
      // There before its words, or they would not be read out.
      const line = screen.getByRole("alert");
      expect(line).toBeEmptyDOMElement();
      fillAll();
      const button = document.querySelector(
        'button[type="submit"]',
      ) as HTMLButtonElement;
      (from === "Send" ? button : field("email")).focus();
      submit();
      await waitFor(() => expect(line).toHaveTextContent(errors.failed));
      expect(button.nextElementSibling).toBe(line);
      await waitFor(() => expect(button).toHaveFocus());
      expect(field("organizationName")).toHaveValue("Test Housing Co-op");
    },
  );

  it("shows the server's reason for a refusal beside Send", async () => {
    const message = "Too many signups. Ask an organizer.";
    send.mockResolvedValue(
      new Response(
        JSON.stringify({ ok: false, status: "rate_limited", message }),
        { status: 429 },
      ),
    );
    show();
    fillAll();
    submit();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(message),
    );
    // Described by the same words, the button would have them read out twice.
    expect(
      document.querySelector('button[type="submit"]'),
    ).not.toHaveAccessibleDescription();
    expect(screen.queryByText(errors.rateLimited)).toBeNull();
    expect(field("organizationName")).toHaveValue("Test Housing Co-op");
  });

  it("asks for a short wait when a refusal gives no reason", async () => {
    send.mockResolvedValue(
      new Response(JSON.stringify({ ok: false, status: "rate_limited" }), {
        status: 429,
      }),
    );
    show();
    fillAll();
    submit();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(errors.rateLimited),
    );
  });

  it("keeps Send in reach while sending", () => {
    send.mockReturnValue(new Promise(() => {}));
    show();
    fillAll();
    const button = document.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    button.focus();
    submit();
    expect(button).not.toBeDisabled();
    expect(button).toHaveFocus();
  });

  it("sends once when Send is pressed twice", () => {
    send.mockReturnValue(new Promise(() => {}));
    show();
    fillAll();
    submit();
    submit();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the thank you", async () => {
    send.mockResolvedValue(
      new Response(JSON.stringify({ status: "sent" }), { status: 200 }),
    );
    show();
    fillAll();
    submit();
    const title = await screen.findByText("Thank you.");
    await waitFor(() => expect(title).toHaveFocus());
  });
});

describe("Workshop thank you", () => {
  it.each([false, true])(
    "sets Thank you. as its own title (large %s)",
    (large) => {
      show({ initialStatus: "sent", initialLarge: large });
      expect(screen.getByRole("heading", { name: "Thank you." })).toBeVisible();
    },
  );

  it("offers a booking link and the kit to a large organization", () => {
    show({
      initialStatus: "sent",
      initialLarge: true,
      schedulingUrl: "https://example.org/book",
    });
    expect(screen.getByText("Want to pick a time now?")).toBeVisible();
    expect(screen.getByRole("link", { name: "Choose a time" })).toHaveAttribute(
      "href",
      "https://example.org/book",
    );
    // One in the thank you, one in the box beside the form.
    expect(screen.getAllByRole("link", { name: /get the kit/i })).toHaveLength(
      2,
    );
  });

  it("shows no booking words without a booking address", () => {
    show({ initialStatus: "sent", initialLarge: true });
    expect(screen.queryByText("Choose a time")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Want to pick a time now?"),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /get the kit/i })).toHaveLength(
      2,
    );
  });
});
