import type { ReactNode, Ref } from "react";

const NOTE_CLASS =
  "text-small-paragraph text-[color:var(--color-content-default-tertiary)]";

/** A line of help under a text box. */
export function FieldNote({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p id={id} className={NOTE_CLASS}>
      {children}
    </p>
  );
}
FieldNote.displayName = "FieldNote";

/** Stays in the page while it is empty, or a screen reader would miss its first words. */
export function FieldStatus({
  ref,
  children,
}: {
  ref?: Ref<HTMLParagraphElement>;
  children: ReactNode;
}) {
  return (
    <p ref={ref} role="status" className={`${NOTE_CLASS} empty:absolute`}>
      {children}
    </p>
  );
}
FieldStatus.displayName = "FieldStatus";
