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
/** The page as a reload draws it, from what the browser kept. */
async function reload(words: string) {
  cleanup();
  resetAnonymousDraftWriteTracking();
  render(page);
  await waitFor(() => expect(field()).toHaveValue(words));
  await act(async () => {});
}
async function type(words: string) {
  await userEvent.clear(field());
  await userEvent.type(field(), words);
}
const noSkip = () =>
  expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();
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

it("draws Skip as an outline and Confirm place filled, on one button", async () => {
  const filled = "bg-[var(--color-surface-invert-primary)]";
  await open();
  const main = button("Skip");
  expect(main).toHaveAttribute("type", "submit");
  expect(main).not.toHaveClass(filled);
  expect(main).toHaveClass("bg-transparent");
  await type("Lee");
  expect(main).not.toHaveClass(filled);
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() => expect(button("Confirm place")).toBe(main));
  expect(main).toHaveClass(filled);
  main.focus();
  fireEvent.change(field(), { target: { value: "Somewhere else" } });
  expect(button("Skip")).toBe(main);
  expect(main).not.toHaveClass(filled);
  expect(main).toHaveFocus();
});

it("skips with Enter", async () => {
  await open();
  await userEvent.type(field(), "{Enter}");
  await wentOn();
  expect(button("Skip")).toHaveClass("bg-transparent");
  expect(stored()).toEqual({ words: undefined, id: undefined });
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

const NOTHING = { words: undefined, id: undefined };

it.each([
  ["a picked place", SAVED],
  ["own words", { title: SAVED.title, communityLocation: "Front Range" }],
])("removes %s only with Confirm place", async (_name, draft) => {
  await open(draft);
  const before = stored();
  await userEvent.clear(field());
  noSkip();
  expect(stored()).toEqual(before);

  await reload(draft.communityLocation);
  expect(stored()).toEqual(before);
  await userEvent.clear(field());
  await press("Confirm place");
  await wentOn();
  await waitFor(() => expect(stored()).toEqual(NOTHING));
  // The next step is still on its way here.
  noSkip();
  expect(button("Confirm place")).toBeEnabled();

  await reload("");
  expect(button("Skip")).toBeEnabled();
  expect(stored()).toEqual(NOTHING);
});

it("removes the place with Enter on the emptied field", async () => {
  await open(SAVED);
  await userEvent.clear(field());
  await userEvent.type(field(), "{Enter}");
  await wentOn();
  await waitFor(() => expect(stored()).toEqual(NOTHING));
});

it("still confirms when other words were typed before the field was emptied", async () => {
  await open(SAVED);
  await type("Lee");
  expect(button("Skip")).toBeEnabled();
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() => expect(stored().id).toBe(LEEDS.id));
  await userEvent.clear(field());
  noSkip();
  await waitFor(() => expect(stored().id).toBe(BOULDER_COLORADO.id));
  await press("Confirm place");
  await wentOn();
  await waitFor(() => expect(stored()).toEqual(NOTHING));
});

it("counts a pick as saved after a reload", async () => {
  await open();
  await type("Lee");
  await userEvent.click(
    await screen.findByRole("button", { name: LEEDS.label }),
  );
  await waitFor(() => expect(stored().id).toBe(LEEDS.id));
  await reload(LEEDS.label);
  await type("Den");
  await userEvent.clear(field());
  noSkip();
  await press("Confirm place");
  await wentOn();
  await waitFor(() => expect(stored()).toEqual(NOTHING));
});

it("skips an empty field when no place is saved", async () => {
  await open();
  expect(button("Skip")).toBeEnabled();
  await type("Den");
  await userEvent.clear(field());
  await press("Skip");
  await wentOn();
  expect(stored()).toEqual(NOTHING);
});

it("removes the place from the community card with Confirm", async () => {
  nav.query = "reviewReturn=review";
  await open(SAVED);
  await userEvent.clear(field());
  noSkip();
  expect(stored().id).toBe(BOULDER_COLORADO.id);
  await press("Confirm");
  await wentOn("/create/review");
  await waitFor(() => expect(stored()).toEqual(NOTHING));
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
  expect(button("Confirm")).not.toHaveClass("bg-transparent");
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
