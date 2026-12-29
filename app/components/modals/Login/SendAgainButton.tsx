"use client";

/** Figma: "Send a new link" in the sent dialogs (25032:48263, 26162:193937). */
export function SendAgainButton({
  label,
  waiting,
  onClick,
}: {
  label: string;
  /** A server would refuse another link now. */
  waiting: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // Not `disabled`: pressing it starts the wait, and focus would be lost.
      aria-disabled={waiting}
      onClick={waiting ? undefined : onClick}
      className={`motion-fade self-start rounded-[var(--radius-100)] text-small-paragraph text-[var(--color-content-default-tertiary)] underline outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${
        waiting
          ? "cursor-default opacity-40"
          : "cursor-pointer hover:opacity-90"
      }`}
    >
      {label}
    </button>
  );
}
