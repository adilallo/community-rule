import type { RefObject } from "react";

export interface ConsensusValue {
  /** The stored `consensusLevel`. `undefined` when the card has none yet. */
  level: number | undefined;
  /** The sentence the finished Rule prints. */
  words: string;
}

export interface ConsensusLevelPickerProps {
  /** 51 is more than half, 100 everyone, 0 no set share. Without one the picker starts at three quarters. */
  level?: number;
  /** Without any, the box holds the plain sentence for the level. */
  words?: string;
  /** Called only when a person moves the picker, types or uploads. */
  onChange: (value: ConsensusValue) => void;
  /** Lazy consensus: the picker says how many objections stop a proposal. */
  silenceCountsAsYes?: boolean;
  /** How many people the example has. */
  people?: number;
  className?: string;
}

export interface ConsensusArcLabel {
  level: number;
  text: string;
  /** `arc` labels sit outside the arc, `end` labels under its two ends. */
  place: "arc" | "end";
}

export interface ConsensusLevelPickerViewProps {
  name: string;
  level: number;
  levelName: string;
  example: string;
  spoken: string;
  dots: boolean[];
  labels: ConsensusArcLabel[];
  words: string;
  wordsLabel: string;
  line: string;
  lineId: string;
  /** Set during a drag, so nothing under the arc moves. */
  heldHeight: number | null;
  uploadLabel: string;
  uploadLine: string;
  uploadFailed: boolean;
  undoLabel: string;
  canUndo: boolean;
  className: string;
  arcRef: RefObject<SVGSVGElement | null>;
  arcPressRef: RefObject<SVGPathElement | null>;
  handleRef: RefObject<HTMLDivElement | null>;
  wordsRef: RefObject<HTMLTextAreaElement | null>;
  fileRef: RefObject<HTMLInputElement | null>;
  onArcPointerDown: (_event: React.PointerEvent) => void;
  onHandlePointerDown: (_event: React.PointerEvent) => void;
  onPointerMove: (_event: React.PointerEvent) => void;
  onPointerEnd: () => void;
  onKeyDown: (_event: React.KeyboardEvent) => void;
  onPickLabel: (_level: number) => void;
  onWordsChange: (_words: string) => void;
  onChooseFile: () => void;
  onFile: (_file: File | undefined) => void;
  onUndo: () => void;
}
