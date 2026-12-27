import { afterEach, beforeEach, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { act, fireEvent, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CommunityPlaceStep } from "../../app/(app)/create/components/CommunityPlaceStep";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { forgetCommunityCardVisit } from "../../app/(app)/create/utils/communityCardVisit";
import messages from "../../messages/en/index";
import {
  BOULDER_COLORADO,
  LEEDS,
  searchMadeUpPlaces,
} from "../fixtures/places";
import { cleanup, render, screen } from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  pathname: "/create/community-place",
  query: "",
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

const session = vi.hoisted(() => ({
  read: async (): Promise<{ user: null }> => ({ user: null }),
}));
vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: () => session.read(),
}));

const SAVED = {
  title: "Fern Street Garden",
  communityLocation: BOULDER_COLORADO.label,
  communityPlace: BOULDER_COLORADO,
};

const page = (
  <MessagesProvider messages={messages}>
    <AuthModalProvider>
      <CreateFlowLayoutClient>
        <CommunityPlaceStep />
      </CreateFlowLayoutClient>
    </AuthModalProvider>
  </MessagesProvider>
);
const store = (draft: object) =>
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
const stored = () => {
  const { communityLocation, communityPlace } = JSON.parse(
    localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
  );
  return { words: communityLocation, id: communityPlace?.id };
};
const field = () =>
  screen.getByRole<HTMLInputElement>("textbox", {
    name: messages.create.community.communityPlace.title,
  });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => userEvent.click(button(name));

async function open(draft: object = { title: SAVED.title }) {
  store(draft);
  render(page);
  const { communityLocation = "" } = draft as Partial<typeof SAVED>;
  await waitFor(() => expect(field()).toHaveValue(communityLocation));
  await act(async () => {});
}
async function type(words: string) {
  await userEvent.clear(field());
  await userEvent.type(field(), words);
}
const wentOn = (to = "/create/community-size") =>
  waitFor(() => expect(nav.router.push).toHaveBeenCalledWith(to));

beforeEach(() => {
  nav.query = "";
  nav.router.push.mockReset();
  session.read = async () => ({ user: null });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: { body?: string }) =>
      Response.json({
        places: await searchMadeUpPlaces(JSON.parse(init?.body ?? "{}").text),
      }),
    ),
  );
});
afterEach(() => {
  cleanup();
  forgetCommunityCardVisit();
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.unstubAllGlobals();
});

it("saves a pick at once and names it on the main button", async () => {
  await open();
  await type("Lee");
  expect(button("Skip")).toBeEnabled();
  expect(stored().words).toBeUndefined();
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() =>
    expect(stored()).toEqual({ words: LEEDS.label, id: LEEDS.id }),
  );
  await press("Confirm place");
  await wentOn();
  expect(stored()).toEqual({ words: LEEDS.label, id: LEEDS.id });
});

it("takes the pick back out when the person types on", async () => {
  await open(SAVED);
  await type("Lee");
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() => expect(stored().id).toBe(LEEDS.id));
  await userEvent.type(field(), "x");
  await waitFor(() => expect(stored().id).toBe(BOULDER_COLORADO.id));
});

it("goes on with Enter after a pick", async () => {
  await open(SAVED);
  await userEvent.type(field(), "{Enter}");
  await wentOn();
  expect(stored().id).toBe(BOULDER_COLORADO.id);
});

it("keeps the place from before when new words are skipped", async () => {
  await open(SAVED);
  await type("Somewhere else");
  await press("Skip");
  await wentOn();
  expect(stored()).toEqual({
    words: BOULDER_COLORADO.label,
    id: BOULDER_COLORADO.id,
  });
});

it("saves nothing when words are skipped and there was no place", async () => {
  await open();
  await type("Front Range");
  await press("Skip");
  await wentOn();
  expect(stored()).toEqual({ words: undefined, id: undefined });
});

it("removes the place once the field is emptied and confirmed", async () => {
  await open(SAVED);
  await userEvent.clear(field());
  expect(stored().id).toBe(BOULDER_COLORADO.id);
  await press("Skip");
  await wentOn();
  await waitFor(() =>
    expect(stored()).toEqual({ words: undefined, id: undefined }),
  );
});

it("changes nothing in an older draft's words when it is only looked at", async () => {
  await open({ title: SAVED.title, communityLocation: "Front Range" });
  await press("Confirm place");
  await wentOn();
  expect(stored()).toEqual({ words: "Front Range", id: undefined });
});

it("says Confirm from the community card and keeps the words as written", async () => {
  nav.query = "reviewReturn=review";
  await open(SAVED);
  await type("Front Range");
  expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();
  await press("Confirm");
  await wentOn("/create/review");
  await waitFor(() =>
    expect(stored()).toEqual({ words: "Front Range", id: undefined }),
  );
});

it("puts the place back when the person returns to the card without confirming", async () => {
  nav.query = "reviewReturn=review";
  await open(SAVED);
  await type("Lee");
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() => expect(stored().id).toBe(LEEDS.id));
  await press("Back");
  await wentOn("/create/review");
  await waitFor(() => expect(stored().id).toBe(BOULDER_COLORADO.id));
});

it("keeps words typed before the stored draft is read", async () => {
  let answer = () => {};
  const known = new Promise<void>((resolve) => (answer = resolve));
  session.read = async () => {
    await known;
    return { user: null };
  };
  store(SAVED);
  render(page);
  fireEvent.change(field(), { target: { value: "Lee" } });
  await act(async () => answer());
  await waitFor(() => expect(button("Skip")).toBeEnabled());
  expect(field()).toHaveValue("Lee");
  expect(stored().id).toBe(BOULDER_COLORADO.id);
});

it("keeps words typed before the page's scripts arrive", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const drawnByServer = field();
  drawnByServer.value = "Lee";
  render(page, { container, hydrate: true });
  expect(field()).toBe(drawnByServer);
  expect(field()).toHaveValue("Lee");
  expect(
    await screen.findByRole("button", { name: LEEDS.label }),
  ).toBeVisible();
  container.remove();
});
