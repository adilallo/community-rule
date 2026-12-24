import CommunityRule from "../../app/components/type/CommunityRule";
import membership from "../../messages/en/create/customRule/membership.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";

const openAdmission = membership.methods.find(
  (method) => method.id === "open-admission",
);
const lazyConsensus = decisionApproaches.methods.find(
  (method) => method.id === "lazy-consensus",
);

const sampleSections = [
  {
    categoryName: "Decision-making",
    entries: [
      {
        title: lazyConsensus.label,
        body: `${lazyConsensus.supportText}\n\n${lazyConsensus.sections.corePrinciple}`,
      },
    ],
  },
  {
    categoryName: "Membership",
    entries: [{ title: openAdmission.label, body: openAdmission.supportText }],
  },
];

export default {
  title: "Components/Type/CommunityRule",
  component: CommunityRule,
  parameters: {
    layout: "padded",
  },
  argTypes: {
    sections: {
      control: false,
      description: "Rule sections, each with a categoryName and entries.",
    },
    useCardStyle: {
      control: "boolean",
      description:
        "When true, wraps the rule body in a white card with a left accent bar",
    },
    cardAccentColor: {
      control: "text",
      description:
        "Accent bar color when useCardStyle is true (match page background)",
    },
  },
};

export const Default = {
  args: {
    sections: sampleSections,
    useCardStyle: false,
  },
};

export const WithLabeledBlocks = {
  args: {
    sections: [
      {
        categoryName: "Membership",
        entries: [
          {
            title: openAdmission.label,
            body: "",
            blocks: [
              {
                label: membership.sectionHeadings.eligibility,
                body: openAdmission.sections.eligibility,
              },
              {
                label: membership.sectionHeadings.joiningProcess,
                body: openAdmission.sections.joiningProcess,
              },
            ],
          },
        ],
      },
    ],
    useCardStyle: false,
  },
};

export const CardStyle = {
  args: {
    sections: sampleSections,
    useCardStyle: true,
  },
};
