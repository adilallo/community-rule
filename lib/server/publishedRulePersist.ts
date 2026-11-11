import { publishedRuleAnalyticsFromDocument } from "../create/publishedRuleAnalytics";

export function publishedRuleAnalyticsColumns(document: unknown): {
  communityLocation: string | null;
  orgType: string | null;
} {
  return publishedRuleAnalyticsFromDocument(document);
}
