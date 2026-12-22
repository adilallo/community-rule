import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { fetchAuthSession } from "../../lib/create/api";
import {
  cleanup,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import { SetupQuestionsScreen } from "../../app/(app)/create/screens/select/SetupQuestionsScreen";
import messages from "../../messages/en/index";

const nav = vi.hoisted(() => ({
  pathname: "/create/setup-questions",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchAuthSession: vi.fn(async () => ({ user: null })),
  };
});

const copy = messages.create.community.setupQuestions;

describe("setup-questions footer", () => {
  beforeEach(() => {
    nav.pathname = "/create/setup-questions";
    nav.push.mockReset();
    nav.replace.mockReset();
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
    window.localStorage.clear();
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Park Commons" }),
    );
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("shows Skip alone until a box is ticked, then Continue", async () => {
    const user = userEvent.setup();
    render(
      <CreateFlowLayoutClient>
        <SetupQuestionsScreen />
      </CreateFlowLayoutClient>,
    );

    expect(await screen.findByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Continue" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("checkbox", { name: copy.questions[0].label }),
    );

    expect(
      screen.getByRole("button", { name: "Continue" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();
  });
});
