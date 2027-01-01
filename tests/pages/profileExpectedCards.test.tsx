import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import type { ProfileCardCount } from "../../lib/server/profileCardCount";
import messages from "../../messages/en/index";

const api = vi.hoisted(() => ({
  deleteAccount: vi.fn(),
  deletePublishedRule: vi.fn(),
  deleteShownDraft: vi.fn(),
  duplicatePublishedRule: vi.fn(),
  fetchAuthSession: vi.fn(),
  fetchMyPublishedRules: vi.fn(),
  fetchPublishedRuleDetail: vi.fn(),
  fetchServerDraftForProfile: vi.fn(),
  logout: vi.fn(),
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims: vi.fn(),
}));

vi.mock("../../lib/create/api", () => api);

const copy = messages.pages.profile;
/** The heading, the two section headings and the options. */
const OTHER_SHAPES = 4;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

const session = { user: { id: "user-1", email: "dani@example.org" } };
/** An account that was invited to no Rule. */
const own = (count: number) => ({ own: count, belongTo: 0 });
const rule = (id: string, role = "owner") => ({
  id,
  title: `Fern Street Garden ${id}`,
  summary: null,
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-05-01T00:00:00.000Z",
  role,
});
const draft = {
  hasDraft: true,
  state: { title: "Elm Street Garden" },
  updatedAt: "2026-05-01T00:00:00.000Z",
};

/** Opens Profile and holds each of the two steps back until it is called. */
function openProfile(
  cardCount: ProfileCardCount | undefined,
  rules: unknown,
  savedDraft: unknown = { hasDraft: false },
) {
  let giveSession = (_answer: unknown) => {};
  let giveLists = (_answer?: unknown) => {};
  const lists = new Promise((resolve) => (giveLists = resolve));
  api.fetchAuthSession.mockReturnValueOnce(
    new Promise((resolve) => (giveSession = resolve)),
  );
  api.fetchMyPublishedRules.mockImplementation(() => lists.then(() => rules));
  api.fetchServerDraftForProfile.mockImplementation(() =>
    lists.then(() => savedDraft),
  );
  render(<ProfilePageClient cardCount={cardCount} />);
  return {
    session: (answer: unknown = session) =>
      act(async () => giveSession(answer)),
    lists: () => act(async () => giveLists()),
  };
}

const shapes = () => screen.queryAllByTestId("profile-shapes");
/** Either heading of the card, for a first visit and for a later one. */
const noRulesCard = () => screen.queryByText(/no rules/i);

describe("The gray shapes of Profile", () => {
  test.each([
    [undefined, 1],
    [own(1), 1],
    [own(3), 3],
    [own(60), 4],
  ])("for %o are %s", async (cardCount, cards) => {
    const answer = openProfile(cardCount, [rule("1")]);
    expect(shapes()).toHaveLength(OTHER_SHAPES + cards);
    await answer.session();
    expect(shapes()).toHaveLength(cards + 1);
    await answer.lists();
    expect(shapes()).toHaveLength(0);
  });

  test("leave out the option that the No Rules card takes over", async () => {
    const answer = openProfile(own(0), []);
    await answer.session();
    expect(noRulesCard()).not.toBeInTheDocument();
    expect(screen.queryByText(copy.optionCreateTemplate)).toBeNull();
    expect(screen.getByText(copy.optionLogout)).toBeInTheDocument();
    await answer.lists();
    expect(noRulesCard()).toBeInTheDocument();
    expect(screen.queryByText(copy.optionCreateTemplate)).toBeNull();
  });

  // Each list counts from the top, and the second one has a heading too.
  test.each([
    [{ own: 0, belongTo: 1 }, 1, 2],
    [{ own: 0, belongTo: 60 }, 1, 5],
    [{ own: 1, belongTo: 2 }, 1, 3],
    [{ own: 3, belongTo: 5 }, 3, 2],
    [{ own: 4, belongTo: 1 }, 4, 0],
    [{ own: 60, belongTo: 60 }, 4, 0],
  ])("for %o are %s, then %s", async (cardCount, first, second) => {
    const answer = openProfile(cardCount, [rule("1", "stakeholder")]);
    await answer.session();
    expect(shapes()).toHaveLength(1 + first + second);
    expect(screen.queryByText(copy.rulesYouBelongToHeading)).toBeNull();
    expect(noRulesCard()).not.toBeInTheDocument();
    await answer.lists();
    expect(shapes()).toHaveLength(0);
    expect(screen.getByText(copy.rulesYouBelongToHeading)).toBeInTheDocument();
  });

  test("give way to a draft the server had not counted", async () => {
    const answer = openProfile(own(0), [], draft);
    await answer.session();
    expect(noRulesCard()).not.toBeInTheDocument();
    await answer.lists();
    expect(
      screen.getByRole("button", { name: draft.state.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.optionCreateTemplate)).toBeInTheDocument();
    expect(noRulesCard()).not.toBeInTheDocument();
    expect(shapes()).toHaveLength(0);
  });

  test("give way to fewer Rules than were counted, or to none", async () => {
    const fewer = openProfile(own(3), [rule("1")]);
    await fewer.session();
    await fewer.lists();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(shapes()).toHaveLength(0);
    cleanup();

    const none = openProfile(own(3), []);
    await none.session();
    expect(noRulesCard()).not.toBeInTheDocument();
    await none.lists();
    expect(noRulesCard()).toBeInTheDocument();
    expect(shapes()).toHaveLength(0);
  });

  test("go when the login has ended meanwhile", async () => {
    const answer = openProfile(own(3), []);
    await answer.session({ user: null });
    expect(screen.getByText(copy.signInCta)).toBeInTheDocument();
    expect(shapes()).toHaveLength(0);
  });

  test("are for one card again after Try again", async () => {
    const user = userEvent.setup();
    const answer = openProfile(own(3), []);
    await answer.session({ user: null, failed: true });
    expect(shapes()).toHaveLength(0);
    api.fetchAuthSession.mockResolvedValueOnce(session);
    await user.click(
      screen.getByRole("button", { name: copy.profileLoadFailedRetry }),
    );
    expect(shapes()).toHaveLength(2);
    expect(noRulesCard()).not.toBeInTheDocument();
    await answer.lists();
    expect(noRulesCard()).toBeInTheDocument();
    expect(shapes()).toHaveLength(0);
  });
});
