import messages from "../../../../messages/en/index";

/**
 * A line to write on, on paper. A screen reader hears the word instead.
 * `className` sets the width.
 */
export function Blank({ className = "w-[9em]" }: { className?: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`inline-block h-[1.1em] max-w-full border-b border-current align-[-0.27em] ${className}`}
      />
      <span className="sr-only">{messages.pages.blogPost.writeIn.blank}</span>
    </>
  );
}
