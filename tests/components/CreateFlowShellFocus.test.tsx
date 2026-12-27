import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import AppLayout from "../../app/(app)/layout";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { InformationalScreen } from "../../app/(app)/create/screens/informational/InformationalScreen";
import { CommunitySizeSelectScreen } from "../../app/(app)/create/screens/select/CommunitySizeSelectScreen";
import { CommunityStructureSelectScreen } from "../../app/(app)/create/screens/select/CommunityStructureSelectScreen";
import { SetupQuestionsScreen } from "../../app/(app)/create/screens/select/SetupQuestionsScreen";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { cleanup, renderWithProviders, screen } from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  pathname: "/create/informational",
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

// Reads the session on the server.
vi.mock("../../app/components/navigation/ConditionalNavigation", () => ({
  default: () => null,
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

function openStep(step: string, screenNode: ReactNode, title = "Garden coop") {
  nav.pathname = `/create/${step}`;
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify({ title }));
  return renderWithProviders(
    <AppLayout>
      <CreateFlowLayoutClient>{screenNode}</CreateFlowLayoutClient>
    </AppLayout>,
  );
}

const nameScreen = (
  <CreateFlowTextFieldScreen
    messageNamespace="create.community.communityName"
    stateField="title"
    maxLength={48}
    required
    autoFocus
  />
);

beforeEach(() => {
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  resetAnonymousDraftWriteTracking();
});

describe("Create flow landmarks", () => {
  it("has one main that holds the step, with header and footer outside it", async () => {
    openStep("informational", <InformationalScreen />);
    const heading = await screen.findByRole("heading", { level: 1 });
    const mains = screen.getAllByRole("main");
    expect(mains).toHaveLength(1);
    expect(mains[0]).toContainElement(heading);
    expect(within(mains[0]).queryByRole("banner")).toBeNull();
    expect(within(mains[0]).queryByRole("contentinfo")).toBeNull();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(document.querySelectorAll("#main-content")).toHaveLength(1);
    expect(mains[0]).toHaveAttribute("id", "main-content");
  });

  it("does not skip a heading level on the intro", async () => {
    openStep("informational", <InformationalScreen />);
    await screen.findByRole("heading", { level: 1 });
    const levels = screen
      .getAllByRole("heading")
      .map((heading) => Number(heading.tagName.slice(1)));
    levels.forEach((level, index) => {
      expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
    });
  });
});

describe("Focus when a step opens", () => {
  it.each([
    ["community-structure", <CommunityStructureSelectScreen key="s" />],
    ["community-size", <CommunitySizeSelectScreen key="s" />],
    ["setup-questions", <SetupQuestionsScreen key="s" />],
    ["core-values", <CoreValuesSelectScreen key="s" />],
  ])("lands on the heading or the main region of %s", async (step, node) => {
    const view = openStep("informational", <InformationalScreen />);
    await screen.findByRole("heading", { level: 1 });
    nav.pathname = `/create/${step}`;
    view.rerender(
      <AppLayout>
        <CreateFlowLayoutClient>{node}</CreateFlowLayoutClient>
      </AppLayout>,
    );
    await waitFor(() => {
      const heading = screen.getByRole("heading", { level: 1 });
      const main = heading.closest("main, [data-create-flow-main]");
      expect([heading, main]).toContain(document.activeElement);
    });
  });

  it("keeps focusing the field on a step that has one", async () => {
    openStep("community-name", nameScreen);
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
  });
});

describe("Name step", () => {
  it("links and shows the error, and puts focus back in the field", async () => {
    openStep("community-name", nameScreen, "");
    const field = await screen.findByRole("textbox");
    await userEvent.click(screen.getByRole("button", { name: "Confirm name" }));
    const error = await screen.findByText(
      "Add your community’s name to continue.",
      { ignore: "[role=status]" },
    );
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(
      expect.stringContaining(error.textContent ?? "missing"),
    );
    expect(field).toHaveFocus();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("reads the error out when Enter is pressed in the empty field", async () => {
    openStep("community-name", nameScreen, "");
    await userEvent.type(await screen.findByRole("textbox"), "{Enter}");
    expect(
      await screen.findByText("Add your community’s name to continue.", {
        selector: "[role=status]",
      }),
    ).toBeInTheDocument();
  });

  it("goes on when Enter is pressed in the field", async () => {
    openStep("community-name", nameScreen);
    await userEvent.type(await screen.findByRole("textbox"), "{Enter}");
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/create/community-structure"),
    );
  });
});

describe("Description step", () => {
  it("goes on when Enter is pressed in the city field", async () => {
    openStep(
      "community-context",
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityContext"
        stateField="communityContext"
        maxLength={200}
        multiline
        locationField
      />,
    );
    await userEvent.type(
      await screen.findByLabelText("Where is your community based?"),
      "Boulder{Enter}",
    );
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/create/community-size"),
    );
  });
});
