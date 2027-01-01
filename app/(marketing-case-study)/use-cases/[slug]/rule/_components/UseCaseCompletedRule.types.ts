import type { CommunityRuleSection } from "../../../../../components/type/CommunityRule/CommunityRule.types";
import type { MakeCopyRuleFailure } from "../../../../../../lib/create/copyRequests";
import type { UseCaseDetailSlug } from "../../../../../../lib/useCaseSyntheticPost";
import type { UseCaseCompletedRuleFixture } from "../../../../../../lib/useCaseCompletedRule";
import type { UseCaseCompletedRuleActionBanner } from "./useUseCaseCompletedRuleActions";

export type UseCaseCompletedRuleProps = {
  slug: UseCaseDetailSlug;
  fixture: UseCaseCompletedRuleFixture;
  sections: CommunityRuleSection[];
};

export type UseCaseCompletedRuleViewProps = UseCaseCompletedRuleProps & {
  bannerAriaLabel: string;
  navAriaLabel: string;
  duplicateLabel: string;
  duplicateAriaLabel: string;
  exitLabel: string;
  onShare: () => void;
  onDuplicate: () => void;
  onExit: () => void;
  actionBanner: UseCaseCompletedRuleActionBanner | null;
  onActionBannerClose: () => void;
  /** Null while the Make a copy dialog is closed. */
  copyEmail: string | null;
  isCopying: boolean;
  copyFailure: MakeCopyRuleFailure | null;
  onCopyClose: () => void;
  onCopyConfirm: (_communityName: string, _logoUrl: string | null) => void;
};
