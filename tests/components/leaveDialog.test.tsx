import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import messages from "../../messages/en/index";
import {
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/community-name",
  useSearchParams: () => new URLSearchParams(),
}));

const copy = messages.create.topNav;
const DRAFT = '{"title":"Oak Street Garden"}';

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("create-flow-anonymous", DRAFT);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response('{"user":null}', { status: 200 })),
  );
});

/** A guest: a logged-in person's button saves without asking. */
async function openLeave() {
  const user = userEvent.setup();
  renderWithProviders(
    <CreateFlowLayoutClient>
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityName"
        stateField="title"
        maxLength={48}
      />
    </CreateFlowLayoutClient>,
  );
  const exit = await screen.findByRole("button", { name: copy.exit });
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("Oak Street Garden"));
  await user.click(exit);
  const dialog = await screen.findByRole("dialog", {
    name: copy.leaveConfirmTitle,
  });
  return { user, dialog, exit };
}

describe("Leave dialog", () => {
  it("names both ways out and says the answers stay in this browser", async () => {
    const { dialog } = await openLeave();
    expect(dialog).toHaveTextContent(copy.leaveConfirmDescription);
    for (const name of [copy.leaveConfirmProceed, copy.leaveConfirmSaveProgress]) {
      expect(within(dialog).getByRole("button", { name })).toBeEnabled();
    }
  });

  it("goes nowhere and gives focus back when it is closed with Escape", async () => {
    const { user, exit } = await openLeave();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(exit);
    expect(localStorage.getItem("create-flow-anonymous")).toContain("Oak Street");
  });
});
