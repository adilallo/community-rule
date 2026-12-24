import HeaderLockup from "../../app/components/type/HeaderLockup";
import {
  HEADER_LOCKUP_JUSTIFICATION_OPTIONS,
  HEADER_LOCKUP_SIZE_OPTIONS,
} from "../../lib/propNormalization";
import communityName from "../../messages/en/create/community/communityName.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import informational from "../../messages/en/create/community/informational.json";

export default {
  title: "Components/Type/HeaderLockup",
  component: HeaderLockup,
  parameters: {
    layout: "centered",
  },
  argTypes: {
    justification: {
      control: { type: "select" },
      options: [...HEADER_LOCKUP_JUSTIFICATION_OPTIONS],
    },
    size: {
      control: { type: "select" },
      options: [...HEADER_LOCKUP_SIZE_OPTIONS],
    },
  },
};

export const Default = {
  args: {
    title: informational.title,
    description: informational.description,
    justification: "left",
    size: "L",
  },
};

export const SizeM = {
  args: {
    title: communityName.title,
    description: communityName.description,
    justification: "left",
    size: "M",
  },
};

export const SizeS = {
  args: {
    title: communityName.title,
    description: communityName.description,
    justification: "left",
    size: "S",
  },
};

export const Centered = {
  args: {
    title: conflictManagement.page.compactTitle,
    description: `${conflictManagement.page.compactDescriptionBefore}${conflictManagement.page.compactDescriptionLinkLabel}${conflictManagement.page.compactDescriptionAfter}`,
    justification: "centered",
    size: "L",
  },
};

export const WithoutDescription = {
  args: {
    title: "Simple header without description",
    justification: "left",
    size: "L",
  },
};
