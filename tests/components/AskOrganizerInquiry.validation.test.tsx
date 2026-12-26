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

  it("marks both fields on an empty send and sends nothing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);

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

    await user.click(screen.getByRole("button", { name: /send question/i }));
    await user.type(
      screen.getByRole("textbox", { name: /email address/i }),
      "rosa@example.org",
    );

    expect(screen.queryByText(NO_EMAIL)).not.toBeInTheDocument();
    expect(screen.getByText(TOO_SHORT)).toBeInTheDocument();
  });
});
