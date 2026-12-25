import { useState } from "react";
import DeckTools from "../../app/components/controls/DeckTools";
import communication from "../../messages/en/create/customRule/communication.json";
import recommendations from "../../messages/en/create/customRule/recommendations.json";

export default {
  title: "Components/Controls/DeckTools",
  component: DeckTools,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Figma Control / Deck Tools (27622:415884). The row above a long list: its name, a Search that opens its field in the same row, and Write one.",
      },
    },
  },
  args: {
    name: communication.page.deckName,
    copy: recommendations.search,
    open: false,
    query: "",
    count: 10,
    onWriteOne: () => {},
  },
  render: function Render(args) {
    const [open, setOpen] = useState(args.open);
    const [query, setQuery] = useState(args.query);
    return (
      <div className="page-measure p-[var(--space-400)]">
        <DeckTools
          {...args}
          open={open}
          onOpen={() => setOpen(true)}
          onClose={() => {
            setOpen(false);
            setQuery("");
          }}
          query={query}
          onQueryChange={setQuery}
        />
      </div>
    );
  },
  tags: ["autodocs"],
};

export const Default = {};

export const Open = { args: { open: true } };

export const Typed = { args: { open: true, query: "chat" } };

export const NoMatches = {
  args: { open: true, query: "closing up", count: 0 },
};
