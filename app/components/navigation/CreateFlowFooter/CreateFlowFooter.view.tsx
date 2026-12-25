import ProportionBar from "../../progress/ProportionBar";
import Button from "../../buttons/Button";
import type { CreateFlowFooterViewProps } from "./CreateFlowFooter.types";
import { CREATE_FLOW_FOOTER_SCRIM_CLASS } from "../../../(app)/create/components/createFlowLayoutTokens";

export function CreateFlowFooterView({
  secondButton,
  hasProgressBar = true,
  proportionBarProgress = "1-0",
  onBackClick,
  backDisabled = false,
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
        {hasProgressBar && <ProportionBar progress={proportionBarProgress} />}

        <div className="flex items-center justify-between py-[var(--space-300)] gap-[var(--space-300)]">
          {onBackClick && (
            <Button
              buttonType="ghost"
              palette="default"
              size="medium"
              onClick={onBackClick}
              disabled={backDisabled}
            >
              {backLabel}
            </Button>
          )}

          {secondButton && (
            <div className="ml-auto min-w-0">{secondButton}</div>
          )}
        </div>
      </div>
    </footer>
  );
}
