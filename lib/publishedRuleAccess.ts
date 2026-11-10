import type { Prisma } from "@prisma/client";
import { RULE_VISIBILITY } from "./ruleVisibility";

export {
  RULE_VISIBILITY,
  isListedPublishedRule,
  canReadPublishedRule,
  isPrivilegedAdminRead,
} from "./ruleVisibility";
export type { RuleVisibility, PublishedRuleReadAccess } from "./ruleVisibility";

/** Prisma `where` for the public catalog and sitemap. */
export const LISTED_PUBLISHED_RULE_WHERE: Prisma.PublishedRuleWhereInput = {
  visibility: RULE_VISIBILITY.public_and_featured,
};
