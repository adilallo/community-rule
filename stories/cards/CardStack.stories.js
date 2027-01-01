import { expect, userEvent, waitFor, within } from "storybook/test";
import CardStack from "../../app/components/cards/CardStack";
import communication from "../../messages/en/create/customRule/communication.json";
import recommendations from "../../messages/en/create/customRule/recommendations.json";

const SAMPLE_CARDS = [
  {
    id: "group-chat",
    label: "Group chat",
    supportText: "Members talk day to day in one shared chat.",
    recommended: true,
  },
  {
    id: "in-person-meetings",
    label: "In-person meetings",
    supportText:
      "Members meet face to face on a set day, with an agenda anyone can add to and notes kept for people who could not come.",
    recommended: true,
  },
  {
    id: "shared-drive",
    label: "Shared drive",
    supportText: "Notes and files live where every member can find them.",
    recommended: true,
  },
  {
    id: "email-list",
    label: "Email list",
    supportText: "News goes to every member by email.",
    recommended: true,
  },
  {
    id: "video-calls",
    label: "Video calls",
    supportText: "Members who live far apart meet on a call.",
  },
  {
    id: "newsletter",
    label: "Newsletter",
    supportText: "A monthly letter to members and friends.",
  },
];

export default {
  title: "Components/Cards/CardStack",
  component: CardStack,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A deck of Selection cards, one height per deck. Compact shows the suggested cards; See all adds the rest and a search. It ends on a tile for the community's own card.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="page-container section-space">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    expanded: { control: { type: "boolean" } },
    hasMore: { control: { type: "boolean" } },
    onWriteOwnCard: { action: "write own card" },
  },
  args: {
    cards: SAMPLE_CARDS,
    hasMore: true,
    toggleLabel: communication.page.seeAllLink,
    ownCard: recommendations.ownCard,
    deckName: communication.page.deckName,
    searchCopy: recommendations.search,
  },
  tags: ["autodocs"],
};

export const Default = {};

export const Expanded = { args: { expanded: true } };

export const WithSelection = { args: { selectedIds: ["in-person-meetings"] } };

export const NoToggle = { args: { hasMore: false } };

export const Loading = {
  args: { loadingLabel: recommendations.loading },
};

export const NoMatch = {
  args: { expanded: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await userEvent.type(canvas.getByRole("searchbox"), "Potluck");
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        recommendations.search.none.replace("{name}", "Potluck"),
      ),
    );
    await expect(
      canvas.getByRole("button", { name: recommendations.ownCard.label }),
    ).toBeVisible();
  },
};

export const SingleStack = {
  args: { layout: "singleStack" },
  parameters: {
    docs: {
      description: {
        story: "Rows for the right half of Decisions, until See all.",
      },
    },
  },
};
