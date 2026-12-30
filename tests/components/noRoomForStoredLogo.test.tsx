import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import {
  uploadCreateFlowFile,
  UploadToServerError,
} from "../../lib/create/uploadToServer";
import messages from "../../messages/en/index";
import { act, renderWithProviders, screen, waitFor } from "../utils/test-utils";
import { draftStorage } from "../../lib/create/draftAccount";

const nav = vi.hoisted(() => ({
  path: "",
  query: "",
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));
const clearStoredLogo = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(nav.query),
}));
vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: async () =>
    new File(["oak"], "oak.png", { type: "image/png" }),
  clearPendingCommunityAvatarFile: clearStoredLogo,
}));
vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));

const DRAFT_KEY = "create-flow-anonymous";
const DRAFT = { title: "Oak Street Garden" };
const NO_ROOM = messages.logoUpload.noRoom;
const { saveAndExit } = messages.create.topNav;

const sent = (path: string, method: string) =>
  vi
    .mocked(fetch)
    .mock.calls.filter(
      ([url, init]) => String(url) === path && init?.method === method,
    )
    .map(([, init]) => JSON.parse(String(init?.body)));

beforeEach(() => {
  vi.clearAllMocks();
  nav.query = "";
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem(DRAFT_KEY, JSON.stringify(DRAFT));
  vi.mocked(uploadCreateFlowFile).mockRejectedValue(
    new UploadToServerError(409, "conflict", "noRoom"),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      if (input.includes("session")) {
        return Response.json({ user: { id: "u1", email: "ana@example.org" } });
      }
      if (input === "/api/rules") {
        return Response.json({ rule: { id: "rule-1", title: DRAFT.title } });
      }
      if (input.includes("/api/drafts/me")) {
        return Response.json({
          draft:
            init?.method === "PUT"
              ? { payload: {}, updatedAt: "2026-01-01T00:00:00.000Z" }
              : null,
        });
      }
      return Response.json({});
    }),
  );
});

async function openLoggedIn(step: string) {
  nav.path = `/create/${step}`;
  const page = () => <CreateFlowLayoutClient>{null}</CreateFlowLayoutClient>;
  const { rerender } = renderWithProviders(page());
  return {
    user: userEvent.setup(),
    goTo: (path: string, query: string) => {
      nav.path = path;
      nav.query = query;
      rerender(page());
      return act(async () => {});
    },
  };
}

/** Login says it first. Closed, so that what follows has to say it itself. */
async function closeMessage(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText(NO_ROOM);
  await user.click(screen.getByRole("button", { name: /close|dismiss/i }));
  expect(screen.queryByText(NO_ROOM)).not.toBeInTheDocument();
}

describe("a logo from an older visit that the account has no room for", () => {
  it("is named after login, once, and stays in the browser", async () => {
    await openLoggedIn("community-name");
    expect(await screen.findByText(NO_ROOM)).toBeInTheDocument();
    expect(
      screen.getByText(messages.create.upload.logoFailedTitle),
    ).toBeInTheDocument();
    expect(uploadCreateFlowFile).toHaveBeenCalledTimes(1);
    expect(clearStoredLogo).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it("does not stop Save and exit: saved, said once, and the next press leaves", async () => {
    const { user } = await openLoggedIn("community-name");
    await closeMessage(user);
    const press = async () =>
      user.click(await screen.findByRole("button", { name: saveAndExit }));
    await press();
    expect(await screen.findByText(NO_ROOM)).toBeInTheDocument();
    await waitFor(() => expect(sent("/api/drafts/me", "PUT")).toHaveLength(1));
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(clearStoredLogo).not.toHaveBeenCalled();
    expect(sent("/api/drafts/me", "PUT")[0]).not.toHaveProperty(
      "payload.communityAvatarUrl",
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: saveAndExit })).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: /close|dismiss/i }));
    await press();
    await waitFor(() =>
      expect(nav.router.push).toHaveBeenCalledWith("/profile"),
    );
  });

  it("does not stop Finish, and is named on the finished page", async () => {
    const { user, goTo } = await openLoggedIn("confirm-stakeholders");
    await closeMessage(user);
    await user.click(
      screen.getByRole("button", {
        name: messages.create.reviewAndComplete.confirmStakeholders
          .finishWithoutInviting,
      }),
    );
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledTimes(1));
    const [path, query] = String(nav.router.push.mock.calls[0][0]).split("?");
    expect(path).toBe("/create/completed");
    expect(sent("/api/rules", "POST")).toHaveLength(1);
    await goTo(path, query);
    expect(screen.getByText(NO_ROOM)).toBeInTheDocument();
  });

  it("does not stop Finish with invitations, and is named beside who was invited", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ ...DRAFT, stakeholderEmails: ["rosa@example.org"] }),
    );
    const { user } = await openLoggedIn("confirm-stakeholders");
    await closeMessage(user);
    await user.click(
      screen.getByRole("button", {
        name: messages.create.reviewAndComplete.confirmStakeholders
          .sendInvitations,
      }),
    );
    await waitFor(() =>
      expect(
        JSON.parse(draftStorage.getItem(DRAFT_KEY) ?? "{}"),
      ).toHaveProperty("editingPublishedRuleId", "rule-1"),
    );
    expect(sent("/api/rules", "POST")[0]).toMatchObject({
      stakeholderEmails: ["rosa@example.org"],
    });
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByText(NO_ROOM)).toBeInTheDocument();
  });
});
