import ProportionBar from "../../progress/ProportionBar";
import Button from "../../buttons/Button";
import type { CreateFlowFooterProps } from "./CreateFlowFooter.types";
import { CREATE_FLOW_FOOTER_SCRIM_CLASS } from "../../../(app)/create/components/createFlowLayoutTokens";

export function CreateFlowFooterView({
  secondButton,
  message,
  shortMessage = message,
  messageId,
  hasProgressBar = true,
  proportionBarProgress = "1-0",
  onBackClick,
  className = "",
  footerAriaLabel,
}: CreateFlowFooterProps) {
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
            Back
          </Button>

          {/* The basis puts the line on its own row at 200 percent text. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-x-[var(--space-300)] gap-y-[var(--space-200)]">
            {message !== undefined && (
              <p
                id={messageId}
                role="status"
                className="min-w-0 flex-1 basis-[7.5rem] text-right text-x-small-paragraph text-[color:var(--color-content-default-tertiary)] empty:basis-0 md:text-small-paragraph"
              >
                {shortMessage === message ? (
                  message
                ) : (
                  <>
                    <span className="md:hidden">{shortMessage}</span>
                    <span className="max-md:hidden">{message}</span>
                  </>
                )}
              </p>
            )}
            {secondButton && <div className="min-w-0">{secondButton}</div>}
          </div>
        </div>
      </div>
    </footer>
  );
}
