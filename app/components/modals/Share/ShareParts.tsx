import type { ReactNode, RefObject } from "react";
import Image from "next/image";
import {
  getAssetPath,
  shareIconPath,
  type ShareIconName,
} from "../../../../lib/assetUtils";
import Button from "../../buttons/Button";

export const FAILURE_WORDS =
  "text-small-paragraph text-[var(--color-content-default-negative-primary)]";

const SHAPE = "block shrink-0 bg-[var(--color-border-default-tertiary)]";
export const LOADING_FADE = "animate-pulse motion-reduce:animate-none";

/** Stands where words will come, in a line as tall as theirs. */
export function LoadingWords({
  line = "h-6",
  width,
}: {
  line?: string;
  width: string;
}) {
  return (
    <span aria-hidden className={`flex items-center ${line}`}>
      <span
        className={`h-3 max-w-full rounded-[var(--radius-200)] ${width} ${SHAPE}`}
      />
    </span>
  );
}

/** Stands where a label and the row below it will come. */
export function LoadingRow(props: { label: string; words: string }) {
  return (
    <div
      aria-hidden
      className={`flex w-full flex-col items-start gap-3 ${LOADING_FADE}`}
    >
      <LoadingWords line="h-5" width={props.label} />
      <div className="flex min-h-8 items-center gap-3">
        <span className={`size-8 rounded-full ${SHAPE}`} />
        <LoadingWords width={props.words} />
      </div>
    </div>
  );
}

/** Who can read the Rule now, with the one button that changes it. */
export function WhoCanReadRow({
  icon,
  words,
  wordsRef,
  children,
}: {
  icon: ShareIconName;
  words: string;
  /** Takes focus when the button that was pressed leaves the page. */
  wordsRef: RefObject<HTMLParagraphElement | null>;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-8 w-full items-center gap-4 pl-1">
      <Image
        src={getAssetPath(shareIconPath(icon))}
        alt=""
        width={24}
        height={24}
        className="forced-mark shrink-0"
        unoptimized
        aria-hidden
      />
      <p
        ref={wordsRef}
        tabIndex={-1}
        className="min-w-0 flex-1 text-medium-paragraph text-[var(--color-content-default-primary)] outline-none"
      >
        {words}
      </p>
      {children}
    </div>
  );
}

/** Failure words take the hint's place, so the dialog keeps its height. */
export function HintOrFailure(props: {
  id: string;
  hint: string | null;
  failure: string | null;
}) {
  return (
    <div className="grid w-full">
      {props.hint ? (
        <p
          className={`col-start-1 row-start-1 text-small-paragraph text-[var(--color-content-default-tertiary)] ${
            props.failure ? "invisible" : ""
          }`}
        >
          {props.hint}
        </p>
      ) : null}
      <div role="alert" className="col-start-1 row-start-1">
        {props.failure ? (
          <p id={props.id} className={FAILURE_WORDS}>
            {props.failure}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function CopyLinkButton(props: {
  copyLabel: string;
  copiedLabel: string;
  copied: boolean;
  describedBy?: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      buttonType="filled"
      palette="default"
      size="large"
      className="min-w-[132px] shrink-0"
      aria-describedby={props.describedBy}
      onClick={props.onClick}
    >
      {/* Both labels stay, so the button is as wide as the longer one. */}
      <span className="grid justify-items-center">
        <span
          className={`col-start-1 row-start-1 ${props.copied ? "invisible" : ""}`}
          aria-hidden={props.copied || undefined}
        >
          {props.copyLabel}
        </span>
        <span
          className={`col-start-1 row-start-1 ${props.copied ? "" : "invisible"}`}
          aria-hidden={!props.copied || undefined}
        >
          {props.copiedLabel}
        </span>
      </span>
    </Button>
  );
}
