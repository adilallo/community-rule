import Image from "next/image";
import {
  getAssetPath,
  shareIconPath,
  type ShareIconName,
} from "../../../../lib/assetUtils";
import Button from "../../buttons/Button";

export const FAILURE_WORDS =
  "text-x-small-paragraph text-[var(--color-content-default-negative-primary)]";

export function ShareGlyph(props: {
  name: ShareIconName;
  size?: number;
  className?: string;
}) {
  const size = props.size ?? 24;
  return (
    <Image
      src={getAssetPath(shareIconPath(props.name))}
      alt=""
      width={size}
      height={size}
      className={`forced-mark shrink-0 ${props.className ?? ""}`}
      unoptimized
      aria-hidden
    />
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
          className={`col-start-1 row-start-1 text-x-small-paragraph text-[var(--color-content-default-tertiary)] ${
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
      className="shrink-0"
      aria-describedby={props.describedBy}
      leadingIcon={
        <ShareGlyph
          name={props.copied ? "check" : "link"}
          size={20}
          className="brightness-0"
        />
      }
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
