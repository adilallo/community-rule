/**
 * A sentence whose list, or a title whose last words, held by non-breaking
 * spaces, moves to the next line in one piece. Those spaces alone would break inside a word once the list is
 * wider than its row, as at 200 percent text, so the list is a box instead.
 */
export function SentenceWithList({ text }: { text: string }) {
  if (!text.includes("\u00a0")) return text;
  const plain = (part: string) =>
    part.replaceAll("\u00a0", " ").replaceAll("\u2060", "");
  const list = text.lastIndexOf(" ") + 1;
  return (
    <>
      {plain(text.slice(0, list))}
      <span className="inline-block">{plain(text.slice(list))}</span>
    </>
  );
}
