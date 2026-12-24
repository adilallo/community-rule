"use client";

import { memo, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import {
  CONSENSUS_DEFAULT_LEVEL,
  CONSENSUS_LABELED_STOPS,
  defaultConsensusWords,
  nearestStop,
  nextStop,
  objectionsThatStop,
  readShare,
  wordsWithShare,
  yesVotesNeeded,
} from "../../../../../lib/create/consensusShare";
import {
  CREATE_FLOW_CARD_PART_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../../lib/create/createFlowFieldLimits";
import { positionFromPoint } from "./consensusArc";
import { ConsensusLevelPickerView } from "./ConsensusLevelPicker.view";
import type {
  ConsensusLevelPickerProps,
  ConsensusValue,
} from "./ConsensusLevelPicker.types";

const MAX_FILE_BYTES = 200 * 1024;
/** More dots than this would touch each other. */
const MAX_DOTS = 24;
const DRAG_STARTS_AFTER = 3;

type Drag = { x: number; y: number; moved: boolean };
type Upload = { line: string; failed: boolean; before: ConsensusValue | null };

const clamp = (words: string) =>
  clampCreateFlowField(words, CREATE_FLOW_CARD_PART_MAX_CHARS);

/**
 * Figma: "Consensus Level" (26791:392326). An arc from more than half to
 * everyone, and a box with the sentence the finished Rule prints. Moving one
 * changes the share in the other.
 */
const ConsensusLevelPickerContainer = memo<ConsensusLevelPickerProps>(
  ({
    level: storedLevel,
    words: storedWords,
    onChange,
    silenceCountsAsYes = false,
    people = 12,
    className = "",
  }) => {
    const { consensusPicker: copy, decisionApproaches } =
      useMessages().create.customRule;
    const lineId = useId();
    const arcRef = useRef<SVGSVGElement>(null);
    const arcPressRef = useRef<SVGPathElement>(null);
    const handleRef = useRef<HTMLDivElement>(null);
    const wordsRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const drag = useRef<Drag | null>(null);
    /** The words a person last wrote, behind the ones the picker made of them. */
    const written = useRef<{ words: string; shown: string } | null>(null);
    const [held, setHeld] = useState<{ height: number; line: string } | null>(
      null,
    );
    const [upload, setUpload] = useState<Upload | null>(null);

    // Lazy consensus is stored as 0, but one objection stops a proposal.
    const isSilentYes = silenceCountsAsYes && !storedLevel;
    const level = isSilentYes ? 100 : (storedLevel ?? CONSENSUS_DEFAULT_LEVEL);
    const words =
      storedWords ??
      (isSilentYes
        ? decisionApproaches.consensusLevelDisplay.lazyConsensus
        : defaultConsensusWords(level));

    const reading = readShare(words);
    const line =
      reading.kind === "none"
        ? copy.noShareFound
        : reading.kind === "tooLow"
          ? copy.shareTooLow
          : "";

    const nameOf = (value: number) => {
      const { levelNames } = copy;
      if (value === 0) return levelNames.none;
      if (value === 51) return levelNames.moreThanHalf;
      if (value === 67) return levelNames.twoThirds;
      if (value === 75) return levelNames.threeQuarters;
      if (value === 100) return levelNames.everyone;
      return levelNames.percent.replace("{n}", String(value));
    };

    const needed = level === 0 ? 0 : yesVotesNeeded(level, people);
    const objections = objectionsThatStop(level, people);
    const example =
      level === 0
        ? ""
        : silenceCountsAsYes
          ? objections === 1
            ? copy.objectionsOne
            : copy.objectionsMany.replace("{count}", String(objections))
          : copy.yesVotes
              .replace("{needed}", String(needed))
              .replace("{people}", String(people));
    const levelName = nameOf(level);

    const moveTo = (next: number) => {
      if (next === level) return;
      const base =
        written.current?.shown === words ? written.current.words : words;
      const shown = clamp(wordsWithShare(base, next));
      written.current = { words: base, shown };
      onChange({ level: next, words: shown });
    };

    const write = (next: string) => {
      const read = readShare(next);
      const nextLevel =
        read.kind === "share"
          ? read.level
          : read.kind === "noSetShare"
            ? 0
            : storedLevel;
      onChange({ level: nextLevel, words: next });
    };

    // A drag that starts on the arc must not scroll the page. Safari does not
    // honor `touch-action` on a shape, and React's own touch handlers are
    // passive.
    useEffect(() => {
      const targets = [arcPressRef.current, handleRef.current];
      const stop = (event: Event) => event.preventDefault();
      targets.forEach((target) =>
        target?.addEventListener("touchstart", stop, { passive: false }),
      );
      return () =>
        targets.forEach((target) =>
          target?.removeEventListener("touchstart", stop),
        );
    }, []);

    const moveToPoint = (event: React.PointerEvent) => {
      const box = arcRef.current?.getBoundingClientRect();
      if (!box) return;
      moveTo(
        nearestStop(
          positionFromPoint(event.clientX - box.left, event.clientY - box.top),
        ),
      );
    };

    const startDrag = (event: React.PointerEvent, moved: boolean) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      handleRef.current?.focus({ preventScroll: true });
      drag.current = { x: event.clientX, y: event.clientY, moved };
      setHeld({ height: wordsRef.current?.offsetHeight ?? 0, line });
      if (moved) moveToPoint(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const targets: Record<string, number> = {
        ArrowRight: nextStop(level, 1),
        ArrowUp: nextStop(level, 1),
        ArrowLeft: nextStop(level, -1),
        ArrowDown: nextStop(level, -1),
        PageUp: nextStop(level, 1, CONSENSUS_LABELED_STOPS),
        PageDown: nextStop(level, -1, CONSENSUS_LABELED_STOPS),
        Home: 51,
        End: 100,
      };
      if (!(event.key in targets)) return;
      event.preventDefault();
      moveTo(targets[event.key]);
    };

    const handleFile = async (file: File | undefined) => {
      if (!file) return;
      const fail = (text: string) =>
        setUpload((current) => ({
          line: text,
          failed: true,
          before: current?.before ?? null,
        }));
      if (!/\.(?:txt|md|markdown)$/i.test(file.name))
        return fail(copy.upload.wrongType);
      if (file.size > MAX_FILE_BYTES) return fail(copy.upload.tooLarge);

      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true })
          .decode(await file.arrayBuffer())
          .replace(/\r\n?/g, "\n")
          .trim();
      } catch {
        return fail(copy.upload.unreadable);
      }
      if (text.includes("\0")) return fail(copy.upload.unreadable);
      if (!text) return fail(copy.upload.empty);

      const kept = clamp(text);
      write(kept);
      setUpload({
        line: (kept === text ? copy.upload.done : copy.upload.shortened)
          .replace("{max}", CREATE_FLOW_CARD_PART_MAX_CHARS.toLocaleString())
          .replace("{file}", () => file.name),
        failed: false,
        before: { level: storedLevel, words },
      });
    };

    const dotCount = people <= MAX_DOTS ? people : 0;

    return (
      <ConsensusLevelPickerView
        name={copy.name}
        level={level}
        levelName={levelName}
        example={example}
        spoken={
          example
            ? copy.spoken
                .replace("{level}", levelName)
                .replace("{example}", example)
            : levelName
        }
        dots={Array.from({ length: dotCount }, (_, index) => index < needed)}
        labels={[
          { level: 51, text: copy.levelNames.moreThanHalf, place: "end" },
          { level: 67, text: copy.arcLabels.twoThirds, place: "arc" },
          { level: 75, text: copy.arcLabels.threeQuarters, place: "arc" },
          { level: 100, text: copy.levelNames.everyone, place: "end" },
        ]}
        words={words}
        wordsLabel={copy.wordsLabel}
        line={held ? held.line : line}
        lineId={lineId}
        heldHeight={held?.height ?? null}
        uploadLabel={copy.upload.button}
        uploadLine={upload?.line || copy.upload.hint}
        uploadFailed={upload?.failed ?? false}
        undoLabel={copy.upload.undo}
        canUndo={Boolean(upload?.before)}
        className={className}
        arcRef={arcRef}
        arcPressRef={arcPressRef}
        handleRef={handleRef}
        wordsRef={wordsRef}
        fileRef={fileRef}
        onArcPointerDown={(event) => startDrag(event, true)}
        onHandlePointerDown={(event) => startDrag(event, false)}
        onPointerMove={(event) => {
          const { current } = drag;
          if (!current) return;
          current.moved ||=
            Math.hypot(event.clientX - current.x, event.clientY - current.y) >
            DRAG_STARTS_AFTER;
          if (current.moved) moveToPoint(event);
        }}
        onPointerEnd={() => {
          drag.current = null;
          setHeld(null);
        }}
        onKeyDown={handleKeyDown}
        onPickLabel={(next) => {
          moveTo(next);
          handleRef.current?.focus({ preventScroll: true });
        }}
        onWordsChange={(next) => {
          write(clamp(next));
          // The message about a file is out of date. Undo is not.
          setUpload((current) =>
            current?.before ? { ...current, line: "", failed: false } : null,
          );
        }}
        onChooseFile={() => fileRef.current?.click()}
        onFile={(file) => void handleFile(file)}
        onUndo={() => {
          if (!upload?.before) return;
          onChange(upload.before);
          setUpload({ line: copy.upload.undone, failed: false, before: null });
          wordsRef.current?.focus();
        }}
      />
    );
  },
);

ConsensusLevelPickerContainer.displayName = "ConsensusLevelPicker";

export default ConsensusLevelPickerContainer;
