import type { KeyboardEvent } from "react";

/** For a one-line field: Enter does `press`, unless it picks a word in a keyboard's own list. */
export function onEnterKey(press: () => void) {
  return (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    press();
  };
}
