import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { CREATE_FLOW_COMMUNITY_SAVE_FORM_ID } from "../../app/(app)/create/utils/createFlowPaths";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create/community-save",
  useSearchParams: () => new URLSearchParams(),
}));

const errorCopy = "Check your email address. We need it to send your link.";
const hintCopy =
  "This is optional. You can finish your Rule without an email and open it only in this browser. Anyone who can open this inbox can edit your Rule.";
const lineCopy =
  "We will email a link so you can come back to your Rule. If you never log in we delete your Rule thirty days after you finish.";

/** A screen reader reads the parts of the description in this order. */
function expectErrorAboveHint(field: HTMLElement, error: string) {
  const described = document.getElementById(
    field.getAttribute("aria-describedby")!,
  )!;
  expect([...described.children].map((part) => part.textContent)).toEqual([
    error,
    hintCopy,
  ]);
  for (const part of described.children) {
    expect(part).toHaveClass("block");
    expect(part).not.toHaveClass("invisible");
    expect(part).not.toHaveAttribute("aria-hidden");
  }
  expect(described.children[1]).toHaveClass(
    "text-[color:var(--color-content-default-tertiary)]",
  );
  expect(field).toBeInvalid();
  expect(screen.getByText(lineCopy)).toBeInTheDocument();
}

function renderSaveStep() {
  return render(
    <CreateFlowLayoutClient>
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communitySave"
        stateField="communitySaveEmail"
        maxLength={254}
        inputType="email"
        showCharacterCount={false}
      />
    </CreateFlowLayoutClient>,
  );
}

describe("community-save email", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the designed error for an address the browser would reject", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    renderSaveStep();

    const form = await waitFor(() => {
      const node = document.getElementById(CREATE_FLOW_COMMUNITY_SAVE_FORM_ID);
      expect(node).not.toBeNull();
      return node as HTMLFormElement;
    });
    expect(form).toHaveAttribute("novalidate");

    const input = screen.getByRole("textbox", { name: "Email address" });
    fireEvent.change(input, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Send the link" }));

    await screen.findByText(errorCopy);
    expectErrorAboveHint(input, errorCopy);
    expect(screen.getByRole("button", { name: "Send the link" })).toHaveAttribute(
      "formnovalidate",
    );
  });

  it("shows the same error for an address with no dot in the domain", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    renderSaveStep();
    const input = await screen.findByRole("textbox", { name: "Email address" });
    fireEvent.change(input, { target: { value: "maya@example" } });
    fireEvent.click(await screen.findByRole("button", { name: "Send the link" }));
    expect(await screen.findByText(errorCopy)).toBeInTheDocument();
  });

  it("keeps the hint under the error of an empty field", async () => {
    renderSaveStep();
    fireEvent.click(
      await screen.findByRole("button", { name: "Send the link" }),
    );
    await screen.findByText("Add an email address.");
    expectErrorAboveHint(
      screen.getByRole("textbox", { name: "Email address" }),
      "Add an email address.",
    );
  });

  it("asks for another address when the server refuses this one", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("magic-link")
          ? Response.json(
              {
                error: { code: "validation_error", message: "No" },
                details: { field: "email" },
              },
              { status: 400 },
            )
          : Response.json({ user: null }),
      ),
    );
    renderSaveStep();
    const field = await screen.findByRole("textbox", { name: "Email address" });
    fireEvent.change(field, { target: { value: "a.@example.org" } });
    fireEvent.click(
      await screen.findByRole("button", { name: "Send the link" }),
    );
    expect(
      await screen.findByText("Enter an email address like name@example.org."),
    ).toBeInTheDocument();
  });

  it("keeps the hint under the error of a failed send", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("magic-link")
          ? new Response("{}", { status: 503 })
          : Response.json({ user: null }),
      ),
    );
    renderSaveStep();
    const field = await screen.findByRole("textbox", { name: "Email address" });
    fireEvent.change(field, { target: { value: "maya@example.org" } });
    fireEvent.click(
      await screen.findByRole("button", { name: "Send the link" }),
    );
    const failed =
      "We could not send that. Your answers are still here. Try again.";
    const error = await screen.findByText(failed);
    expectErrorAboveHint(field, failed);
    expect(error.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it("shows the thirty day line and one hint before anything is sent", async () => {
    renderSaveStep();
    expect(await screen.findByText(hintCopy)).toBeInTheDocument();
    expect(screen.getByText(lineCopy)).toBeInTheDocument();
  });
});
