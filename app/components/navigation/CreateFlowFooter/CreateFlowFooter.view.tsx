import ProportionBar from "../../progress/ProportionBar";
import Button from "../../buttons/Button";
import type { CreateFlowFooterViewProps } from "./CreateFlowFooter.types";
import { CREATE_FLOW_FOOTER_SCRIM_CLASS } from "../../../(app)/create/components/createFlowLayoutTokens";

export function CreateFlowFooterView({
  secondButton,
  hasProgressBar = true,
  proportionBarProgress = "1-0",
  onBackClick,
  className = "",
  footerAriaLabel,
  backLabel,
}: CreateFlowFooterViewProps) {
  return (
    <footer
      className={`relative bg-black w-full pb-[env(safe-area-inset-bottom,0px)] ${className}`}
      role="contentinfo"
      aria-label={footerAriaLabel}
    >
      <div className={CREATE_FLOW_FOOTER_SCRIM_CLASS} aria-hidden />
      <div className="page-container">
        {hasProgressBar && (
          <div className="pt-[var(--space-300)]">
            <ProportionBar progress={proportionBarProgress} />
          </div>
        )}

        <div className="flex items-center justify-between py-[var(--space-300)] gap-[var(--space-300)]">
          <Button
            buttonType="ghost"
            palette="default"
            size="small"
            className="md:button-m"
            onClick={onBackClick}
            disabled={!onBackClick}
          >
            {backLabel}
          </Button>

          {secondButton && <div className="min-w-0">{secondButton}</div>}
        </div>
      </div>
    </footer>
  );
}
