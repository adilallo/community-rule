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

/** Who can read the Rule now, with the one button that changes it. */
export function WhoCanReadRow(props: {
  icon: ShareIconName;
  words: string;
  /** Takes focus when the button that was pressed leaves the page. */
  wordsRef: RefObject<HTMLParagraphElement | null>;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-8 w-full items-center gap-4 pl-1">
      <Image
        src={getAssetPath(shareIconPath(props.icon))}
        alt=""
        width={24}
        height={24}
        className="forced-mark shrink-0"
        unoptimized
        aria-hidden
      />
      <p
        ref={props.wordsRef}
        tabIndex={-1}
        className="min-w-0 flex-1 text-medium-paragraph text-[var(--color-content-default-primary)] outline-none"
      >
        {props.words}
      </p>
      {props.children}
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
