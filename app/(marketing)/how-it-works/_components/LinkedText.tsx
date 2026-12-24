import type { ReactNode } from "react";

/** A sentence from the messages with `phrase` inside it replaced by `children`. */
export default function LinkedText({
  text,
  phrase,
  children,
}: {
  text: string;
  phrase: string;
  children: ReactNode;
}) {
  const [before, after] = text.split(phrase);
  return (
    <>
      {before}
      {children}
      {after}
    </>
  );
}
