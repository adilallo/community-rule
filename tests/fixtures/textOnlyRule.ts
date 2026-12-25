type TextOnlyEntry = {
  title: string;
  body?: string;
  blocks?: { label: string; body: string }[];
};

/**
 * A finished Rule of an invented community, stored only as text. Library cards
 * list their scopes on one line, two cards have parts with names of their own.
 */
export const textOnlyRule: {
  sections: { categoryName: string; entries: TextOnlyEntry[] }[];
} = {
  sections: [
    {
      categoryName: "Values",
      entries: [
        {
          title: "Honesty",
          body: "We write down a lost tool as lost.\n\nWe are slipping if the list looks better than the shelf.",
        },
      ],
    },
    {
      categoryName: "Communication",
      entries: [
        {
          title: "Opening the shed",
          blocks: [
            {
              label: "Before we open",
              body: "Two members stay the whole time.\n\nIf one cannot come, the shed stays shut.",
            },
            {
              label: "At closing",
              body: "Count the saws and lock the van.",
            },
          ],
        },
        {
          title: "Signal",
          blocks: [
            {
              label: "Core principle and scope",
              body: "Members talk between open days in one Signal group.",
            },
          ],
        },
      ],
    },
    {
      categoryName: "Membership",
      entries: [
        {
          title: "Open admission",
          blocks: [
            {
              label: "Eligibility & philosophy",
              body: "Any neighbor who borrows a tool can join.",
            },
          ],
        },
      ],
    },
    {
      categoryName: "Decision-making",
      entries: [
        {
          title: "Decision speeds",
          blocks: [
            {
              label: "Core principle",
              body: "Find the line that fits and follow it.",
            },
            {
              label: "Applies to",
              body: "Which card to use, Everyday decisions, Emergencies, Roles and working groups",
            },
          ],
        },
        {
          title: "One person decides",
          blocks: [
            {
              label: "Core principle",
              body: "Until spring the shed keeper makes the decisions that affect everyone.",
            },
            {
              label: "Step-by-step instructions",
              body: "The shed keeper asks the people it affects, decides and writes down why.",
            },
            {
              label: "Objections and deadlocks",
              body: "Any member may ask for a decision to be looked at again.",
            },
            {
              label: "Applies to",
              body: "Decisions that affect everyone, Big decisions, Changing this Rule",
            },
            {
              label: "On an open day",
              body: "The shed keeper decides.\n\nThey write it down afterwards.",
            },
          ],
        },
      ],
    },
    {
      categoryName: "Conflict management",
      entries: [
        {
          title: "Conflict ladder",
          body: "Talk to each other first. After that, ask two other members.",
        },
      ],
    },
  ],
};
