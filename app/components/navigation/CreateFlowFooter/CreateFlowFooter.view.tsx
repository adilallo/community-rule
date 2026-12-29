import ProportionBar from "../../progress/ProportionBar";
import Button from "../../buttons/Button";
import { SentenceWithList } from "../../type/SentenceWithList";
import type {
  CreateFlowFooterViewProps,
  FooterLine,
} from "./CreateFlowFooter.types";
import {
  CREATE_FLOW_FOOTER_SCRIM_CLASS,
  CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS,
} from "../../../(app)/create/components/createFlowLayoutTokens";

function LineWords({ message, shortMessage = message }: FooterLine) {
  if (shortMessage === message) return message;
  return (
    <>
      <span className="md:hidden">
        <SentenceWithList text={shortMessage ?? ""} />
      </span>
      <span className="max-md:hidden">{message}</span>
    </>
  );
}

export function CreateFlowFooterView({
  secondButton,
  line,
  leavingLine,
  messageId,
  hasProgressBar = true,
  proportionBarProgress = "1-0",
  onBackClick,
  backDisabled = false,
  isBackReadable = false,
  smallBackOnPhones = false,
  className = "",
  footerAriaLabel,
  backLabel,
}: CreateFlowFooterViewProps) {
  const hasLine = line.message !== undefined;
  return (
    <footer
      className={`relative bg-black w-full pb-[env(safe-area-inset-bottom,0px)] ${className}`}
      role="contentinfo"
      aria-label={footerAriaLabel}
    >
      <div className={CREATE_FLOW_FOOTER_SCRIM_CLASS} aria-hidden />
      {/*
       * 29.1em is the width inside the margins on a 390px phone, at the line's
       * 12px. Below that, and with much larger text, the line has its own row
       * above both buttons. Two lines are taller than a button, so on a phone
       * their height is kept while there is no line yet. Otherwise the first
       * pick moves the footer. At 390px the longest list needs the smaller
       * gaps to fit in two lines; Back's own padding still keeps it clear.
       * From 640px the whole sentence can take three lines, 22px taller than
       * a button. The negative margin lets them use the bar's own padding.
       */}
      <div className="page-container @container text-x-small-paragraph">
        {hasProgressBar && <ProportionBar progress={proportionBarProgress} />}

        <div
          className={`flex items-center justify-between py-[var(--space-300)] gap-[var(--space-300)] ${
            hasLine
              ? "max-md:gap-x-0 @max-[29.1em]:flex-wrap @max-[29.1em]:gap-y-[var(--space-200)]"
              : ""
          }`}
        >
          {onBackClick && (
            <Button
              buttonType="ghost"
              palette="default"
              size={smallBackOnPhones ? "small" : "medium"}
              className={
                smallBackOnPhones ? CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS : ""
              }
              onClick={
                backDisabled ? (event) => event.preventDefault() : onBackClick
              }
              disabled={backDisabled && !isBackReadable}
              aria-disabled={backDisabled || undefined}
            >
              {backLabel}
            </Button>
          )}

          <div
            className={`flex min-w-0 flex-1 flex-wrap items-center justify-end gap-x-[var(--space-300)] gap-y-[var(--space-200)] ${
              hasLine
                ? "max-md:min-h-[2lh] max-md:gap-x-[var(--space-200)] @max-[29.1em]:contents"
                : ""
            }`}
          >
            {hasLine && (
              <p
                id={messageId}
                role="status"
                className="relative min-w-0 flex-1 basis-[min-content] text-right text-x-small-paragraph wrap-break-word text-[color:var(--color-content-default-tertiary)] empty:basis-0 @max-[29.1em]:order-first @max-[29.1em]:flex @max-[29.1em]:min-h-[2lh] @max-[29.1em]:min-w-full @max-[29.1em]:flex-col @max-[29.1em]:justify-end md:-my-[11px] md:basis-[7.5rem] md:text-small-paragraph"
              >
                {/* Keeps the place it had: the line grows around its middle, in a row of its own from its bottom. */}
                {leavingLine?.message ? (
                  <span
                    key={leavingLine.key}
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-0 motion-change @max-[29.1em]:top-auto @max-[29.1em]:bottom-0 @max-[29.1em]:translate-y-0"
                  >
                    <LineWords {...leavingLine} />
                  </span>
                ) : null}
                {line.message ? (
                  <span
                    key={line.key}
                    className={line.fadesIn ? "motion-fade" : undefined}
                  >
                    <LineWords {...line} />
                  </span>
                ) : null}
              </p>
            )}
            {secondButton && (
              <div
                className={`min-w-0 ${
                  hasLine
                    ? "@max-[29.1em]:flex @max-[29.1em]:flex-1 @max-[29.1em]:justify-end"
                    : ""
                }`}
              >
                {secondButton}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
