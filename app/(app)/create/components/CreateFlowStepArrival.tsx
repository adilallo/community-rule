"use client";

import { Component, type RefObject } from "react";
import { playMotion } from "../../../../lib/motion";
import { createFlowStepPath } from "../utils/createFlowPaths";
import type { CreateFlowReviewReturnTarget } from "../utils/flowSteps";
import {
  controlOf,
  fadeInNewWords,
  isStepComingBack,
  readStepPlace,
  setComingBack,
  showStepPlace,
  type StepPlace,
} from "../utils/stepPlace";

interface CreateFlowStepArrivalProps {
  mainRef: RefObject<HTMLElement | null>;
  pathname: string;
  /** Set while the step was opened to change one answer. */
  reviewReturnTarget: CreateFlowReviewReturnTarget | null;
}

/**
 * How a step comes in: it fades, and only it does. After Back it is where it
 * was. After an edit the page it was opened from is there at once, at the same
 * place, and only the changed words fade. A first load does not fade.
 *
 * A class, because only a class can read a step just before React takes it off
 * the page. Draw it after `main`: Next moves the scroll position first.
 */
export class CreateFlowStepArrival extends Component<CreateFlowStepArrivalProps> {
  private places = new Map<string, StepPlace>();
  private pressed: HTMLElement | null = null;
  private stopHolding = () => {};

  private onUse = (event: Event) => {
    this.pressed = controlOf(event.target) ?? this.pressed;
  };

  /** Closing a dialog goes back too, without opening another step. */
  private onPopState = () => {
    if (window.location.pathname !== this.props.pathname) setComingBack(true);
  };

  componentDidMount() {
    const main = this.props.mainRef.current;
    main?.addEventListener("focusin", this.onUse);
    // Safari does not focus a button that is clicked.
    main?.addEventListener("click", this.onUse);
    // Before Next hears of it, which can draw the step at once.
    window.addEventListener("popstate", this.onPopState, true);
  }

  componentWillUnmount() {
    const main = this.props.mainRef.current;
    main?.removeEventListener("focusin", this.onUse);
    main?.removeEventListener("click", this.onUse);
    window.removeEventListener("popstate", this.onPopState, true);
    this.stopHolding();
    setComingBack(false);
  }

  getSnapshotBeforeUpdate(before: CreateFlowStepArrivalProps) {
    const main = this.props.mainRef.current;
    if (main && before.pathname !== this.props.pathname) {
      this.places.set(before.pathname, readStepPlace(main, this.pressed));
    }
    return null;
  }

  componentDidUpdate(before: CreateFlowStepArrivalProps) {
    const { mainRef, pathname } = this.props;
    const main = mainRef.current;
    if (!main || before.pathname === pathname) return;

    const wentBack = isStepComingBack();
    const isEditDone =
      before.reviewReturnTarget !== null &&
      createFlowStepPath(before.reviewReturnTarget) === pathname;
    setComingBack(false);
    this.pressed = null;
    this.stopHolding();
    this.stopHolding = () => {};

    const place =
      wentBack || isEditDone ? this.places.get(pathname) : undefined;
    if (place) this.stopHolding = showStepPlace(main, place);
    else main.scrollTop = 0;

    if (!isEditDone) playMotion(main, "motion-step");
    // The browser's Back puts the answers from before back a moment later.
    else if (place && !wentBack) fadeInNewWords(main, place);
  }

  render() {
    return null;
  }
}
