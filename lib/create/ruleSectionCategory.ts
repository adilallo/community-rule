/**
 * Canonical `categoryName` strings for method groups in published documents.
 * In a file of its own so Home can read them without loading the library's
 * texts, which `ruleSectionsFromMethodSelections` needs.
 */
export const RULE_SECTION_CATEGORY = {
  values: "Values",
  communication: "Communication",
  membership: "Membership",
  decisionMaking: "Decision-making",
  conflictManagement: "Conflict management",
} as const;
