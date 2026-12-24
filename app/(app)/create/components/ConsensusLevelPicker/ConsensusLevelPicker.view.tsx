"use client";

import HelpTip from "../../../../components/controls/HelpTip";
import { arcPosition } from "../../../../../lib/create/consensusShare";
import { ARC_RADIUS, ARC_WIDTH, pointOnArc } from "./consensusArc";
import type { ConsensusLevelPickerViewProps } from "./ConsensusLevelPicker.types";

const DOT_RING = 136.6;
const LARGEST_DOT = 12.5;
const DOTTED_GAP = 8.19;

const left = pointOnArc(0, ARC_RADIUS);
const right = pointOnArc(1, ARC_RADIUS);
const top = pointOnArc(0.5, ARC_RADIUS);

type Point = { x: number; y: number };
const arcPath = (from: Point, to: Point) =>
  `M ${from.x} ${from.y} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${to.x} ${to.y}`;

/**
 * Where each label's middle sits in the drawing. 2/3 and 3/4 are closer than
 * 44 wherever the arc is, so each gives up its press area past the midpoint.
 */
const HALF_GAP = "calc(var(--arc) * 0.0548)";
const LABEL_PLACE: Record<number, React.CSSProperties> = {
  51: { left: "50%", top: "-16.16%" },
  67: {
    left: "82.2%",
    top: "4.83%",
    clipPath: `inset(0 calc(22px - ${HALF_GAP}) 0 0)`,
  },
  75: {
    left: "93.2%",
    top: "21.45%",
    clipPath: `inset(0 0 0 calc(22px - ${HALF_GAP}))`,
  },
  // Stays inside the column, which on a phone ends just past the arc.
  100: {
    left: "calc(100% + min(0px, (100cqw - var(--arc)) / 2 - 29px))",
    top: "calc(100% + 28px)",
  },
};

export function ConsensusLevelPickerView({
  name,
  level,
  title,
  line,
  allLines,
  count,
  countLabel,
  spoken,
  dots,
  labels,
  number,
  fieldLabel,
  fieldTip,
  fieldUnit,
  fieldLine,
  fieldId,
  className,
  arcRef,
  arcPressRef,
  handleRef,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onKeyDown,
  onPickLabel,
  onNumberChange,
  onNumberBlur,
}: ConsensusLevelPickerViewProps) {
  const position = arcPosition(level);
  const handle = pointOnArc(position, ARC_RADIUS);
  const hasLevel = level > 0;
  const lastYes = dots.lastIndexOf(true);
  const dotSize = Math.min(
    LARGEST_DOT,
    (0.35 * Math.PI * DOT_RING) / dots.length,
  );
  const pointerProps = {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onLostPointerCapture: onPointerEnd,
  };

  return (
    <div
      className={`flex w-full min-w-0 flex-col ${className}`}
      data-figma-node="26791:392326"
    >
      {/* On the narrowest phones the longest title takes a second line at the
          full size, and the arc would move. */}
      <p className="font-bricolage-grotesque text-small-heading max-[380px]:text-x-small-heading text-[color:var(--color-content-default-brand-primary)]">
        {title}
      </p>
      {/* The other lines hold the room of the tallest, so the arc stays put
          under a finger when a line needs one row more. */}
      <div className="mt-[var(--space-100)] grid text-small-paragraph text-[color:var(--color-content-default-primary)]">
        <p className="[grid-area:1/1]">{line}</p>
        {allLines.map((other, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="invisible [grid-area:1/1]"
          >
            {other}
          </span>
        ))}
      </div>

      <div className="mt-14 mb-12 w-full [container-type:inline-size]">
        <div className="relative mx-auto aspect-[2/1] w-[var(--arc)] select-none [--arc:min(86cqw,344px)]">
          <svg
            ref={arcRef}
            aria-hidden="true"
            viewBox={`0 0 ${ARC_WIDTH} ${ARC_RADIUS}`}
            fill="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <path
              d={arcPath(left, top)}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={`0 ${DOTTED_GAP}`}
              className="stroke-[var(--color-border-default-tertiary)]"
            />
            <path
              d={arcPath(top, right)}
              strokeWidth={5}
              strokeLinecap="round"
              className="stroke-[var(--color-gray-500)]"
            />
            {hasLevel ? (
              <path
                d={arcPath(top, handle)}
                strokeWidth={5}
                strokeLinecap="round"
                className="stroke-[var(--color-content-default-brand-primary)]"
              />
            ) : null}
            {dots.map((isYes, index) => {
              const at = (index + 0.5) / dots.length;
              const dot = pointOnArc(at, DOT_RING);
              const nearness = Math.max(0, 1 - Math.abs(at - position) * 6);
              return (
                <circle
                  key={index}
                  cx={dot.x}
                  cy={dot.y}
                  r={dotSize * (hasLevel ? 1 + 0.22 * nearness : 1)}
                  strokeWidth={index === lastYes ? 2 : 0}
                  className={
                    isYes
                      ? "fill-[var(--color-content-default-brand-primary)] stroke-[var(--color-content-default-primary)]"
                      : "fill-[var(--color-gray-500)]"
                  }
                />
              );
            })}
            {hasLevel ? (
              <circle
                cx={handle.x}
                cy={handle.y}
                r={14}
                className="fill-[var(--color-surface-default-primary)]"
              />
            ) : null}
            <circle
              cx={handle.x}
              cy={handle.y}
              r={hasLevel ? 10 : 11.5}
              strokeWidth={hasLevel ? 0 : 2}
              className={`stroke-[var(--color-content-default-primary)] ${
                hasLevel
                  ? "fill-[var(--color-content-default-primary)]"
                  : "fill-[var(--color-surface-default-primary)]"
              }`}
            />
            <path
              ref={arcPressRef}
              d={arcPath(left, right)}
              strokeWidth={44}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              stroke="transparent"
              pointerEvents="stroke"
              className="cursor-pointer touch-none"
              data-testid="consensus-arc"
              {...pointerProps}
            />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 text-center whitespace-nowrap"
          >
            <span className="absolute inset-x-0 bottom-0 font-bricolage-grotesque text-[length:calc(var(--arc)*0.093)] leading-none font-bold text-[color:var(--color-content-default-primary)]">
              {count}
            </span>
            <span className="absolute inset-x-0 top-0 text-x-small-label text-[color:var(--color-content-default-tertiary)]">
              {countLabel}
            </span>
          </div>
          {labels.map((label) => (
            <button
              key={label.level}
              type="button"
              // The slider does the same for a keyboard and a screen reader.
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => onPickLabel(label.level)}
              className={`absolute flex h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center text-x-small-label whitespace-nowrap outline-none hover:text-[color:var(--color-content-default-primary)] ${
                label.level === level
                  ? "font-bold text-[color:var(--color-content-default-primary)]"
                  : "text-[color:var(--color-content-default-tertiary)]"
              }`}
              style={LABEL_PLACE[label.level]}
            >
              {label.text}
            </button>
          ))}
          <div
            ref={handleRef}
            role="slider"
            tabIndex={0}
            aria-label={name}
            aria-valuemin={hasLevel ? 51 : 0}
            aria-valuemax={100}
            aria-valuenow={level}
            aria-valuetext={spoken}
            onKeyDown={onKeyDown}
            {...pointerProps}
            className="absolute aspect-square w-[8.14%] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full outline-none focus-visible:shadow-[var(--shadow-focus-default)] active:cursor-grabbing"
            style={{
              left: `${(handle.x / ARC_WIDTH) * 100}%`,
              top: `${(handle.y / ARC_RADIUS) * 100}%`,
            }}
          />
        </div>
      </div>

      <HelpTip
        name={fieldLabel}
        tip={fieldTip}
        className="text-small-paragraph text-[color:var(--color-content-default-primary)]"
      >
        <label id={`${fieldId}-label`} htmlFor={fieldId}>
          {fieldLabel}
        </label>
      </HelpTip>
      <div className="mt-[var(--space-250)] flex min-w-0 items-baseline gap-[var(--space-300)]">
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          value={number}
          aria-labelledby={`${fieldId}-label ${fieldId}-unit`}
          aria-describedby={`${fieldId}-line`}
          onChange={(event) => onNumberChange(event.target.value)}
          onBlur={onNumberBlur}
          className="field h-11 w-18 shrink-0 px-[var(--space-300)]"
        />
        <span
          id={`${fieldId}-unit`}
          className="min-w-0 text-medium-paragraph text-[color:var(--color-content-default-primary)]"
        >
          {fieldUnit}
        </span>
      </div>
      <p
        id={`${fieldId}-line`}
        className="mt-[var(--space-200)] text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]"
      >
        {fieldLine}
      </p>
    </div>
  );
}

ConsensusLevelPickerView.displayName = "ConsensusLevelPickerView";
