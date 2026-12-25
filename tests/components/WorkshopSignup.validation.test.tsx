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

const { errors, challenges } = messages.pages.workshops.signup;

function field(name: string): HTMLInputElement {
  return document.querySelector(`[name="${name}"]`) as HTMLInputElement;
}

function fill(answers: Record<string, string>) {
  fireEvent.click(screen.getByLabelText(challenges.options[0].label));
  for (const [name, value] of Object.entries(answers)) {
    fireEvent.change(field(name), { target: { value } });
  }
}

const COMPLETE = {
  organizationName: "Test Housing Co-op",
  organizationKind: "housing-coop",
  memberCount: "under-1000",
  contactName: "Test Person",
  email: "person@example.org",
};

describe("Workshop form checks its answers in the browser", () => {
  const send = vi.fn();

  beforeEach(() => {
    send.mockResolvedValue(
      new Response(JSON.stringify({ status: "sent" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", send);
    renderWithProviders(<WorkshopSignup issuedAt={Date.now() - 60_000} />);
  });

  afterEach(() => {
    send.mockReset();
    vi.unstubAllGlobals();
  });

  const submit = () => fireEvent.submit(document.querySelector("form")!);

  it("names every missing answer of an empty form without a request", () => {
    submit();

    for (const line of [
      errors.challenges,
      errors.organizationName,
      errors.organizationKind,
      errors.memberCount,
      errors.contactName,
      errors.email,
    ]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(screen.queryByText(errors.summary)).not.toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("names only a bad address and keeps the other answers", () => {
    fill({ ...COMPLETE, email: "not-an-email" });
    submit();

    expect(screen.getByText(errors.emailInvalid)).toBeInTheDocument();
    expect(screen.queryByText(errors.email)).not.toBeInTheDocument();
    expect(screen.queryByText(errors.contactName)).not.toBeInTheDocument();
    expect(field("organizationName")).toHaveValue("Test Housing Co-op");
    expect(send).not.toHaveBeenCalled();
  });

  it("sends once the missing answers are filled in", async () => {
    submit();
    fill(COMPLETE);
    submit();

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
      ...COMPLETE,
      challenges: [challenges.options[0].id],
      sourcePage: "/workshops",
    });
  });
});
