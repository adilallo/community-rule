import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import { DecisionApproachesScreen } from "../../app/(app)/create/screens/right-rail/DecisionApproachesScreen";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({ pathname: "" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

function open(step: string, screenNode: ReactNode, draft: CreateFlowState) {
  nav.pathname = `/create/${step}`;
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  render(<CreateFlowLayoutClient>{screenNode}</CreateFlowLayoutClient>);
}

const line = () => document.getElementById("create-flow-footer-message");

/** Both sentences are in the page. The window's width shows one of them. */
async function expectLine(phone: string, wide: string) {
  await waitFor(() =>
    expect(
      [...line()!.querySelectorAll('[class$="md:hidden"]')].map((words) => [
        words.className,
        words.textContent,
      ]),
    ).toEqual([
      ["md:hidden", phone],
      ["max-md:hidden", wide],
    ]),
  );
}

describe("the line beside Confirm", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("is empty before the first pick, then names what no agreement covers", async () => {
    const user = userEvent.setup();
    open("communication-methods", <CommunicationMethodsScreen />, {
      title: "Oak Park Commons",
    });
    await waitFor(() => expect(line()).toBeInTheDocument());
    expect(line()).toBeEmptyDOMElement();
    expect(line()).toHaveAttribute("role", "status");
    const confirm = screen.getByRole("button", { name: /^Confirm/ });
    expect(confirm).toBeDisabled();
    expect(confirm).not.toHaveAttribute("aria-describedby");

    await user.click(await screen.findByRole("button", { name: /^See all/ }));
    await user.click(
      document.querySelector<HTMLElement>('[data-card-id="signal"]')!,
    );
    await user.click(screen.getByRole("button", { name: "Add to Rule" }));

    await expectLine(
      "No agreement yet for meetings, records or passwords.",
      "No agreement yet for meetings, records or passwords.",
    );
    expect(confirm).toBeEnabled();
    expect(confirm).toHaveAttribute("aria-describedby", line()!.id);
  });

  it("asks about the community's own agreement", async () => {
    open("communication-methods", <CommunicationMethodsScreen />, {
      title: "Oak Park Commons",
      selectedCommunicationMethodIds: ["own"],
      customMethodCardMetaById: { own: { label: "Radio", supportText: "" } },
    });
    await waitFor(() => expect(line()).toBeInTheDocument());
    await expectLine(
      "Check that yours covers your group chat and 3 more.",
      "Check that your own agreement covers your group chat, meetings, records and passwords.",
    );
  });

  it("names one and counts the rest on a phone", async () => {
    open("decision-approaches", <DecisionApproachesScreen />, {
      title: "Oak Park Commons",
      selectedDecisionApproachIds: ["own"],
      customMethodCardMetaById: {
        own: { label: "Coin toss", supportText: "" },
      },
    });
    await waitFor(() => expect(line()).toBeInTheDocument());
    await expectLine(
      "Check that yours covers everyday decisions and 6 more.",
      "Check that your own agreement covers everyday decisions, big decisions, changing this Rule, emergencies, shared money, spending and roles.",
    );
  });

  it("counts the scopes a picked agreement has ticked", async () => {
    open("decision-approaches", <DecisionApproachesScreen />, {
      title: "Oak Park Commons",
      selectedDecisionApproachIds: ["lazy-consensus"],
      decisionApproachDetailsById: {
        "lazy-consensus": {
          ...decisionApproachPresetFor("lazy-consensus"),
          selectedApplicableScope: ["Changing this Rule", "Spending over $500"],
        },
      },
    });
    await waitFor(() => expect(line()).toBeInTheDocument());
    await expectLine(
      "No agreement yet for everyday decisions and 3 more.",
      "No agreement yet for everyday decisions, emergencies, shared money or roles.",
    );
  });

  it("names the question without an agreement on final review", async () => {
    open("final-review", <FinalReviewScreen />, {
      title: "Oak Park Commons",
      selectedCommunicationMethodIds: ["signal"],
      selectedDecisionApproachIds: ["majority-rule"],
      selectedConflictManagementIds: ["conflict-ladder"],
    });
    const next = await screen.findByRole("button", { name: "Continue" });
    await waitFor(() => expect(line()).toBeInTheDocument());
    await expectLine(
      "No agreement yet for membership.",
      "No agreement yet for membership.",
    );
    expect(next).toBeDisabled();
    expect(next).toHaveAttribute("aria-describedby", line()!.id);
  });
});
