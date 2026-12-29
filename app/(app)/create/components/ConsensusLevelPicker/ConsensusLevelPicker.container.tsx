"use client";

import { memo, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import {
  CONSENSUS_DEFAULT_LEVEL,
  CONSENSUS_LABELED_STOPS,
  CONSENSUS_STOPS,
  arcPosition,
  nearestStop,
  nextStop,
  objectionsThatStop,
  yesVotesNeeded,
} from "../../../../../lib/create/consensusShare";
import {
  ARC_RADIUS,
  ARC_WIDTH,
  pointOnArc,
  positionFromPoint,
} from "./consensusArc";
import { ConsensusLevelPickerView } from "./ConsensusLevelPicker.view";
import { useArcTravel } from "./useArcTravel";
import type { ConsensusLevelPickerProps } from "./ConsensusLevelPicker.types";

/** More dots than this would touch each other. */
const MAX_DOTS = 24;
const DRAG_STARTS_AFTER = 3;
/** Half of the 44 a finger needs. */
const HANDLE_REACH = 22;

type Drag = { x: number; y: number; moved: boolean };

/**
 * Figma: "Control / Consensus Level Picker" (26791:392326). An arc from more
 * than half to everyone, and one number field. Each moves the other.
 */
const ConsensusLevelPickerContainer = memo<ConsensusLevelPickerProps>(
  ({
    level: storedLevel = CONSENSUS_DEFAULT_LEVEL,
    onChange,
    canBeEmpty,
    silenceCountsAsYes = false,
    unit,
    people = 12,
    className = "",
  }) => {
    const { consensusPicker: copy, partHelp } = useMessages().create.customRule;
    const fieldId = useId();
    const arcRef = useRef<SVGSVGElement>(null);
    const arcPressRef = useRef<SVGPathElement>(null);
    const handleRef = useRef<HTMLDivElement>(null);
    const drag = useRef<Drag | null>(null);
    /** What the person is typing. Out of the field it is the level again. */
    const [typed, setTyped] = useState<string | null>(null);
    /**
     * An emptied field can be the start of another number, so the arc waits
     * until the person leaves it.
     */
    const isEmptied = useRef(false);
    const [isHeld, setHeld] = useState(false);

    // An older card can hold half or less, which is no longer a level.
    const level = storedLevel > 50 ? Math.min(storedLevel, 100) : 0;
    const { shownPosition, travelTo, stopTravel } = useArcTravel(
      arcPosition(level),
    );
    const [startedEmpty] = useState(level === 0);
    const mayBeEmpty = canBeEmpty ?? startedEmpty;

    const titleOf = (value: number) => {
      const { titles } = copy;
      if (value === 0) return titles.none;
      if (value === 51) return titles.moreThanHalf;
      if (value === 67) return titles.twoThirds;
      if (value === 75) return titles.threeQuarters;
      if (value === 100)
        return silenceCountsAsYes ? titles.everyoneSilent : titles.everyone;
      return titles.percent.replace("{n}", String(value));
    };

    const lineOf = (value: number) => {
      const { lines } = copy;
      if (value === 0) return lines.none;
      const against = objectionsThatStop(value, people);
      const line = silenceCountsAsYes
        ? against === 1
          ? lines.silentOne
          : lines.silent
        : against === 1
          ? lines.everyone
          : lines.votes;
      return line
        .replaceAll("{people}", String(people))
        .replace("{needed}", String(yesVotesNeeded(value, people)))
        .replace("{against}", String(against));
    };

    const needed = level === 0 ? 0 : yesVotesNeeded(level, people);
    const title = titleOf(level);
    const count =
      level === 0
        ? String(people)
        : copy.count.some
            .replace("{needed}", String(needed))
            .replace("{people}", String(people));
    const countLabel =
      level === 0
        ? copy.count.voting
        : silenceCountsAsYes
          ? copy.count.yesOrSilent
          : copy.count.yes;

    const forgetTyped = () => {
      isEmptied.current = false;
      setTyped(null);
    };

    const moveTo = (next: number) => {
      forgetTyped();
      stopTravel();
      if (next !== level) onChange(next);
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

    /** The pointer's place in the drawing, and how many screen pixels one of its units is. */
    const placeOf = (event: React.PointerEvent) => {
      const box = arcRef.current?.getBoundingClientRect();
      const scale = box?.width ? box.width / ARC_WIDTH : 1;
      return {
        x: (event.clientX - (box?.left ?? 0)) / scale,
        y: (event.clientY - (box?.top ?? 0)) / scale,
        scale,
      };
    };

    const moveToPoint = (event: React.PointerEvent) => {
      const { x, y } = placeOf(event);
      moveTo(nearestStop(positionFromPoint(x, y)));
    };

    const handlePointerDown = (event: React.PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      // The focus leaves the field here, which must not empty the card first.
      forgetTyped();
      stopTravel();
      setHeld(true);
      handleRef.current?.focus({ preventScroll: true });
      const { x, y, scale } = placeOf(event);
      const handle = pointOnArc(shownPosition, ARC_RADIUS);
      const isOnHandle =
        level > 0 &&
        Math.hypot(x - handle.x, y - handle.y) * scale <= HANDLE_REACH;
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        moved: !isOnHandle,
      };
      // Taking hold of the handle must not round 72 to the nearest stop.
      if (!isOnHandle) moveToPoint(event);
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

    const handleNumber = (value: string) => {
      setTyped(value);
      const text = value.trim();
      const next = Number(text);
      isEmptied.current = text === "" && mayBeEmpty;
      const isLevel = /^\d+$/.test(text) && next > 50 && next <= 100;
      if (!isLevel || next === level) return;
      stopTravel();
      onChange(next);
    };

    const handleNumberBlur = () => {
      if (isEmptied.current && level !== 0) onChange(0);
      forgetTyped();
    };

    const dotCount = people <= MAX_DOTS ? people : 0;

    return (
      <ConsensusLevelPickerView
        name={copy.name}
        level={level}
        position={shownPosition}
        isHeld={isHeld}
        title={title}
        line={lineOf(level)}
        allLines={[0, ...CONSENSUS_STOPS].map(lineOf)}
        count={count}
        countLabel={countLabel}
        spoken={
          level === 0
            ? title
            : copy.spoken
                .replace("{title}", title)
                .replace("{count}", count)
                .replace("{yes}", countLabel)
        }
        dots={Array.from({ length: dotCount }, (_, index) => index < needed)}
        labels={[
          { level: 51, text: copy.arcLabels.moreThanHalf },
          { level: 67, text: copy.arcLabels.twoThirds },
          { level: 75, text: copy.arcLabels.threeQuarters },
          { level: 100, text: copy.arcLabels.everyone },
        ]}
        number={typed ?? (level === 0 ? "" : String(level))}
        fieldLabel={copy.field.label}
        fieldTip={partHelp.decisionApproaches.consensusLevel}
        fieldUnit={
          unit ??
          (silenceCountsAsYes ? copy.field.ofAsked : copy.field.ofVoters)
        }
        fieldLine={mayBeEmpty ? copy.field.rangeOrEmpty : copy.field.range}
        fieldId={fieldId}
        className={className}
        arcRef={arcRef}
        arcPressRef={arcPressRef}
        handleRef={handleRef}
        onPointerDown={handlePointerDown}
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
          setHeld(false);
        }}
        onKeyDown={handleKeyDown}
        onPickLabel={(next) => {
          moveTo(next);
          travelTo(arcPosition(next));
          handleRef.current?.focus({ preventScroll: true });
        }}
        onNumberChange={handleNumber}
        onNumberBlur={handleNumberBlur}
      />
    );
  },
);

ConsensusLevelPickerContainer.displayName = "ConsensusLevelPicker";

export default ConsensusLevelPickerContainer;
