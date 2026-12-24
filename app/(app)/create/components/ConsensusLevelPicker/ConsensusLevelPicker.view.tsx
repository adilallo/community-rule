"use client";

import Button from "../../../../components/buttons/Button";
import TextArea from "../../../../components/controls/TextArea";
import { arcPosition } from "../../../../../lib/create/consensusShare";
import { ARC_RADIUS, pointOnArc } from "./consensusArc";
import type { ConsensusLevelPickerViewProps } from "./ConsensusLevelPicker.types";

const DOT_RADIUS = 72;
const LABEL_RADIUS = 122;
const start = pointOnArc(0, ARC_RADIUS);
const end = pointOnArc(1, ARC_RADIUS);
const ARC_PATH = `M ${start.x} ${start.y} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${end.x} ${end.y}`;

export function ConsensusLevelPickerView({
  name,
  level,
  levelName,
  example,
  spoken,
  dots,
  labels,
  words,
  wordsLabel,
  line,
  lineId,
  heldHeight,
  uploadLabel,
  uploadLine,
  uploadFailed,
  undoLabel,
  canUndo,
  className,
  arcRef,
  arcPressRef,
  handleRef,
  wordsRef,
  fileRef,
  onArcPointerDown,
  onHandlePointerDown,
  onPointerMove,
  onPointerEnd,
  onKeyDown,
  onPickLabel,
  onWordsChange,
  onChooseFile,
  onFile,
  onUndo,
}: ConsensusLevelPickerViewProps) {
  const position = arcPosition(level);
  const handle = pointOnArc(position, ARC_RADIUS);

  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-300)] ${className}`}
      data-figma-node="26791:392326"
    >
      <div className="relative mx-auto h-[208px] w-[280px] shrink-0 select-none">
        <svg
          ref={arcRef}
          aria-hidden="true"
          width={280}
          height={208}
          viewBox="0 0 280 208"
          fill="none"
          className="absolute inset-0"
        >
          <path
            d={ARC_PATH}
            strokeWidth={12}
            strokeLinecap="round"
            className="stroke-[var(--color-border-default-control)]"
          />
          {level > 0 ? (
            <path
              d={ARC_PATH}
              pathLength={100}
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray={`${position * 100} 200`}
              className="stroke-[var(--color-content-default-brand-primary)]"
            />
          ) : null}
          {dots.map((filled, index) => {
            const dot = pointOnArc((index + 0.5) / dots.length, DOT_RADIUS);
            return (
              <circle
                key={index}
                cx={dot.x}
                cy={dot.y}
                r={3.5}
                className={
                  filled
                    ? "fill-[var(--color-content-default-primary)] stroke-[var(--color-content-default-primary)]"
                    : "stroke-[var(--color-border-default-control)]"
                }
              />
            );
          })}
          <path
            ref={arcPressRef}
            d={ARC_PATH}
            strokeWidth={44}
            stroke="transparent"
            pointerEvents="stroke"
            className="cursor-pointer touch-none"
            data-testid="consensus-arc"
            onPointerDown={onArcPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onLostPointerCapture={onPointerEnd}
          />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[72px] top-[104px] flex h-[44px] flex-col items-center justify-center text-center"
        >
          <span className="text-small-paragraph font-medium text-[color:var(--color-content-default-primary)]">
            {levelName}
          </span>
          {example ? (
            <span className="text-x-small-paragraph whitespace-nowrap text-[color:var(--color-content-default-secondary)]">
              {example}
            </span>
          ) : null}
        </div>
        {labels.map((label) => {
          const at = pointOnArc(arcPosition(label.level), LABEL_RADIUS);
          const isEnd = label.place === "end";
          const endLeft = label.level === 100 ? 192 : 0;
          return (
            <button
              key={label.level}
              type="button"
              // The slider does the same for a keyboard and a screen reader.
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => onPickLabel(label.level)}
              className={`absolute flex h-11 cursor-pointer items-center justify-center text-x-small-label whitespace-nowrap outline-none hover:text-[color:var(--color-content-default-brand-primary)] ${
                isEnd ? "w-[88px]" : "w-11"
              } ${
                label.level === level
                  ? "text-[color:var(--color-content-default-primary)]"
                  : "text-[color:var(--color-content-default-tertiary)]"
              }`}
              style={
                isEnd
                  ? { left: endLeft, top: 164 }
                  : { left: at.x - 22, top: at.y - 22 }
              }
            >
              {label.text}
            </button>
          );
        })}
        <div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-label={name}
          aria-valuemin={level === 0 ? 0 : 51}
          aria-valuemax={100}
          aria-valuenow={level}
          aria-valuetext={spoken}
          onKeyDown={onKeyDown}
          onPointerDown={onHandlePointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          className={`absolute size-7 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-solid outline-none before:absolute before:-inset-2.5 before:rounded-full focus-visible:shadow-[var(--shadow-focus-default)] active:cursor-grabbing ${
            level === 0
              ? "border-2 border-[var(--color-border-default-control)] bg-[var(--color-surface-default-primary)]"
              : "border-4 border-[var(--color-surface-default-primary)] bg-[var(--color-content-default-brand-primary)]"
          }`}
          style={{ left: handle.x, top: handle.y }}
        />
      </div>

      <div className="flex w-full min-w-0 flex-col gap-[var(--space-200)]">
        <TextArea
          ref={wordsRef}
          label={wordsLabel}
          hasFormHeader={false}
          value={words}
          aria-describedby={lineId}
          onChange={(event) => onWordsChange(event.target.value)}
          style={
            heldHeight === null
              ? undefined
              : { minHeight: heldHeight, maxHeight: heldHeight }
          }
        />
        <p
          id={lineId}
          role="status"
          className="text-x-small-paragraph text-[color:var(--color-content-default-tertiary)] empty:hidden"
        >
          {line}
        </p>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-x-[var(--space-300)] gap-y-[var(--space-200)]">
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".txt,.md,.markdown,text/plain,text/markdown"
            data-testid="consensus-file"
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              // Choosing the same file again must count as a new choice.
              event.target.value = "";
            }}
          />
          <Button buttonType="outline" size="small" onClick={onChooseFile}>
            {uploadLabel}
          </Button>
          {canUndo ? (
            <Button buttonType="ghost" size="small" onClick={onUndo}>
              {undoLabel}
            </Button>
          ) : null}
          <p
            role="status"
            className={`min-w-0 break-words text-x-small-paragraph ${
              uploadFailed
                ? "text-[color:var(--color-content-default-negative-primary)]"
                : "text-[color:var(--color-content-default-tertiary)]"
            }`}
          >
            {uploadLine}
          </p>
        </div>
      </div>
    </div>
  );
}

ConsensusLevelPickerView.displayName = "ConsensusLevelPickerView";
