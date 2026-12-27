import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/community-name",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/create/backendSyncEnabled", () => ({
  isBackendSyncEnabled: () => true,
}));

const nameStep = (
  <CreateFlowTextFieldScreen
    messageNamespace="create.community.communityName"
    stateField="title"
    maxLength={48}
    required
  />
);
const descriptionStep = (
  <CreateFlowTextFieldScreen
    messageNamespace="create.community.communityContext"
    stateField="communityContext"
    maxLength={200}
    multiline
    locationField
  />
);
const emailStep = (
  <CreateFlowTextFieldScreen
    messageNamespace="create.community.communitySave"
    stateField="communitySaveEmail"
    maxLength={254}
    inputType="email"
    showCharacterCount={false}
  />
);

const boxes = [
  { label: "Community name", field: "title", step: nameStep, text: "River" },
  {
    label: "Community description",
    field: "communityContext",
    step: descriptionStep,
    text: "We mend bikes.",
  },
  {
    label: "Where is your community based?",
    field: "communityLocation",
    step: descriptionStep,
    text: "Leeds",
  },
  {
    label: "Email address",
    field: "communitySaveEmail",
    step: emailStep,
    text: "ana@example.org",
  },
] as const;

const storedAnswers = {
  title: "Garden coop",
  communityContext: "We tend a shared garden.",
  communityLocation: "York",
  communitySaveEmail: "maya@example.org",
  selectedCoreValueIds: ["ecology"],
};

function Probe() {
  const { state, interactionTouched } = useCreateFlow();
  return (
    <>
      <output data-testid="values">{state.selectedCoreValueIds?.join()}</output>
      <output data-testid="edited">{String(interactionTouched)}</output>
    </>
  );
}

const store = (draft: object) =>
  window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
const readStored = () =>
  JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

/** The page as the server drew it, typed into, then brought to life. */
function openStep(
  { label, step }: { label: string; step: React.ReactElement },
  typed: string,
  { focused = false, user = null as { id: string; email: string } | null } = {},
) {
  const page = (sessionKnown: boolean) => (
    <MessagesProvider messages={messages}>
      <AuthModalProvider>
        <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
          <SignedInDraftHydration
            sessionUser={sessionKnown ? user : undefined}
            sessionResolved={sessionKnown}
          />
          <Probe />
          {step}
        </CreateFlowProvider>
      </AuthModalProvider>
    </MessagesProvider>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page(false));
  const box = screen.getByRole<HTMLInputElement>("textbox", { name: label });
  if (typed) box.value = typed;
  if (focused) box.focus();
  const { rerender } = render(page(false), { container, hydrate: true });
  expect(screen.getByRole("textbox", { name: label })).toBe(box);
  return { box, learnSession: () => rerender(page(true)) };
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  router.replace.mockClear();
});
afterEach(() => resetAnonymousDraftWriteTracking());

describe.each(boxes)("$label, typed before the page was ready", (item) => {
  const { field, text } = item;

  it.each([true, false])("is kept and saved, focused: %s", (focused) => {
    const { box, learnSession } = openStep(item, text, { focused });
    expect(box).toHaveValue(text);
    learnSession();
    expect(box).toHaveValue(text);
    expect(readStored()).toMatchObject({ [field]: text });
  });

  it("wins over the stored draft, whose other answers still load", () => {
    store(storedAnswers);
    const { box, learnSession } = openStep(item, text);
    learnSession();
    expect(box).toHaveValue(text);
    expect(screen.getByTestId("values")).toHaveTextContent("ecology");
    expect(readStored()).toMatchObject({ ...storedAnswers, [field]: text });
  });

  it("fills an empty box from the stored draft, and counts no edit", () => {
    store(storedAnswers);
    const { box, learnSession } = openStep(item, "");
    learnSession();
    expect(box).toHaveValue(storedAnswers[field]);
    expect(screen.getByTestId("edited")).toHaveTextContent("false");
  });

  it("counts no edit when the browser put the stored text back", () => {
    store(storedAnswers);
    const { box, learnSession } = openStep(item, storedAnswers[field]);
    learnSession();
    expect(box).toHaveValue(storedAnswers[field]);
    expect(screen.getByTestId("edited")).toHaveTextContent("false");
  });

  it.each([
    { how: "left alone", more: "" },
    { how: "typed on", more: "s" },
  ])("wins over the account's draft, $how", async ({ more }) => {
    let answer = (_response: Response) => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))),
    );
    const { box, learnSession } = openStep(item, text, {
      focused: true,
      user: { id: "u1", email: "ana@example.org" },
    });
    learnSession();
    if (more) fireEvent.change(box, { target: { value: text + more } });
    await act(async () =>
      answer(
        Response.json({
          draft: { payload: { ...storedAnswers, currentStep: "core-values" } },
        }),
      ),
    );
    expect(box).toHaveValue(text + more);
    expect(screen.getByTestId("values")).toHaveTextContent("ecology");
    expect(router.replace).not.toHaveBeenCalled();
    expect(readStored()).toMatchObject({
      ...storedAnswers,
      [field]: text + more,
    });
  });
});

it("counts the letters typed before the page was ready", () => {
  openStep(boxes[0], "River");
  expect(screen.getByText("5/48")).toBeInTheDocument();
});

it("holds text typed before the page was ready to the length limit", () => {
  const { box } = openStep(boxes[0], "a".repeat(60));
  expect(box).toHaveValue("a".repeat(48));
});

it("trims an address typed before the page was ready, once it is left", () => {
  const { box } = openStep(boxes[3], "Ana@Example.org", { focused: true });
  expect(box).toHaveValue("Ana@Example.org");
  fireEvent.blur(box);
  expect(box).toHaveValue("ana@example.org");
});
