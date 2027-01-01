import { Suspense, type ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm, {
  LAST_LOGIN_EMAIL_KEY,
} from "../../app/components/modals/Login/LoginForm";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";
import { render, renderWithProviders, screen } from "../utils/test-utils";

const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(nav.query),
}));

const copy = messages.pages.login;
type Props = ComponentProps<typeof LoginForm>;
const form = (props: Props = {}) => (
  <Suspense fallback={null}>
    <LoginForm {...props} />
  </Suspense>
);
const field = () => screen.getByRole("textbox", { name: copy.emailLabel });
const send = (name = copy.sendMagicLink) =>
  screen.getByRole("button", { name });

beforeEach(() => {
  nav.query = "";
  window.sessionStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ user: null })),
  );
});
afterEach(() => {
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("Send login link without an address", () => {
  it.each(["default", "saveProgress", "keepRule", "invite", "share"] as const)(
    "is off until there is text, %s",
    async (variant) => {
      const user = userEvent.setup();
      renderWithProviders(form({ variant }));
      expect(send()).toBeDisabled();

      await user.type(field(), "a");
      expect(send()).toBeEnabled();
      await user.clear(field());
      expect(send()).toBeDisabled();
      expect(field()).toHaveFocus();
      await user.type(field(), "  ");
      expect(send()).toBeDisabled();
    },
  );

  it("is off for a new link after an expired one", async () => {
    nav.query = "error=expired_link";
    renderWithProviders(form());
    expect(send(copy.sendNewLink)).toBeDisabled();
    fireEvent.change(field(), { target: { value: "ana@example.org" } });
    expect(send(copy.sendNewLink)).toBeEnabled();
  });

  it("lets a mistyped address be sent and says what is wrong", async () => {
    const user = userEvent.setup();
    renderWithProviders(form());
    await user.type(field(), "ana");
    await user.click(send());
    expect(
      await screen.findByText(copy.errors.emailMissingAt),
    ).toBeInTheDocument();
    expect(send()).toBeEnabled();
  });

  it("is on beside an address the site fills in", () => {
    renderWithProviders(form({ initialEmail: "ana@example.org" }));
    expect(field()).toHaveValue("ana@example.org");
    expect(send()).toBeEnabled();
  });

  it("is on beside the last address used in this tab", () => {
    window.sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, "ana@example.org");
    renderWithProviders(form());
    expect(field()).toHaveValue("ana@example.org");
    expect(send()).toBeEnabled();
  });

  // Browsers differ in which of the two an address they fill in sends.
  it.each(["input", "change"])(
    "is on beside an address the browser fills in, with only %s",
    (event) => {
      renderWithProviders(form());
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(field(), "ana@example.org");
      fireEvent(field(), new Event(event, { bubbles: true }));
      expect(send()).toBeEnabled();
    },
  );

  it.each([
    { from: "stored in this tab", stored: "ana@example.org", typed: "" },
    { from: "in the box already", stored: "", typed: "ana@example.org" },
    { from: "nowhere", stored: "", typed: "" },
  ])(
    "follows the address on a page the server drew, $from",
    ({ stored, typed }) => {
      const page = (
        <MessagesProvider messages={messages}>{form()}</MessagesProvider>
      );
      const container = document.body.appendChild(
        document.createElement("div"),
      );
      container.innerHTML = renderToString(page);
      expect(send()).toBeDisabled();
      const drawn = send();
      if (stored) window.sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, stored);
      if (typed) container.querySelector("input")!.value = typed;

      render(page, { container, hydrate: true });
      expect(send()).toBe(drawn);
      expect(field()).toHaveValue(stored || typed);
      if (stored || typed) expect(send()).toBeEnabled();
      else expect(send()).toBeDisabled();
    },
  );
});
