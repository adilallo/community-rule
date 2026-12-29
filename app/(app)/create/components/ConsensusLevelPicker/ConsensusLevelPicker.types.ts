import type { RefObject } from "react";

export interface ConsensusLevelPickerProps {
  /** The stored `consensusLevel`: 51 is more than half, 100 everyone, 0 no number set. Without one the picker starts at three quarters. */
  level?: number;
  /** Called only when a person moves the picker or changes the number. */
  onChange: (level: number) => void;
  /** The card's own first level is 0. Needed when a saved number hides that. */
  canBeEmpty?: boolean;
  /** Lazy consensus: the picker says how many objections stop a proposal. */
  silenceCountsAsYes?: boolean;
  /** Beside the number, for an agreement that counts something other than members. */
  unit?: string;
  /** How many people the example has. */
  people?: number;
  className?: string;
}

export interface ConsensusArcLabel {
  level: number;
  text: string;
}

export interface ConsensusLevelPickerViewProps {
  name: string;
  level: number;
  /** Where the handle stands on the arc, also on its way to `level`. */
  position: number;
  /** While a pointer holds the handle nothing fades, so nothing lags. */
  isHeld: boolean;
  title: string;
  line: string;
  /** Every line the picker can show, so the tallest one keeps its room. */
  allLines: string[];
  count: string;
  countLabel: string;
  spoken: string;
  dots: boolean[];
  labels: ConsensusArcLabel[];
  number: string;
  fieldLabel: string;
  fieldTip: string;
  fieldUnit: string;
  fieldLine: string;
  fieldId: string;
  className: string;
  arcRef: RefObject<SVGSVGElement | null>;
  arcPressRef: RefObject<SVGPathElement | null>;
  handleRef: RefObject<HTMLDivElement | null>;
  onPointerDown: (_event: React.PointerEvent) => void;
  onPointerMove: (_event: React.PointerEvent) => void;
  onPointerEnd: () => void;
  onKeyDown: (_event: React.KeyboardEvent) => void;
  onPickLabel: (_level: number) => void;
  onNumberChange: (_number: string) => void;
  onNumberBlur: () => void;
}
