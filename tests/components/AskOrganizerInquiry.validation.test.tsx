import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import AskOrganizerInquiryModal from "../../app/components/modals/AskOrganizerInquiry";

const NO_EMAIL = "Enter your email address.";
const NO_AT = "That address has no @ in it. Enter one like name@example.org.";
const TOO_SHORT = "Write your question in a sentence or two.";

describe("AskOrganizerInquiryModal checks before sending", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([/email address/i, /your question/i])(
    "turns Send on with any text in %s, and off again without",
    async (name) => {
      const user = userEvent.setup();
      renderWithProviders(
        <AskOrganizerInquiryModal isOpen onClose={vi.fn()} />,
      );
      const send = screen.getByRole("button", { name: /send question/i });
      const field = screen.getByRole("textbox", { name });
      expect(send).toBeDisabled();

      await user.type(field, "r");
      expect(send).toBeEnabled();
      await user.clear(field);
      expect(send).toBeDisabled();
      expect(field).toHaveFocus();
      await user.type(field, "   ");
      expect(send).toBeDisabled();
      expect(screen.queryByText(NO_EMAIL)).not.toBeInTheDocument();
      expect(screen.queryByText(TOO_SHORT)).not.toBeInTheDocument();
    },
  );

  it("marks both fields when the question is short and the address is missing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);

    await user.type(
      screen.getByRole("textbox", { name: /your question/i }),
      "Why",
    );
    await user.click(screen.getByRole("button", { name: /send question/i }));

    expect(await screen.findByText(NO_EMAIL)).toBeInTheDocument();
    expect(screen.getByText(TOO_SHORT)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says what is wrong with an address that has no @", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);

    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "rosa",
    );
    await user.click(screen.getByRole("button", { name: /send question/i }));

    expect(await screen.findByText(NO_AT)).toBeInTheDocument();
    expect(screen.queryByText(NO_EMAIL)).not.toBeInTheDocument();
  });

  it("clears only the field that is being fixed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);

    await user.type(
      screen.getByRole("textbox", { name: /your question/i }),
      "Why",
    );
    await user.click(screen.getByRole("button", { name: /send question/i }));
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "rosa@example.org",
    );

    expect(screen.queryByText(NO_EMAIL)).not.toBeInTheDocument();
    expect(screen.getByText(TOO_SHORT)).toBeInTheDocument();
  });
});
