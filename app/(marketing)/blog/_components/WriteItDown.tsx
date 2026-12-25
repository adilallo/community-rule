import CreateRuleButton from "../../../components/buttons/CreateRuleButton";
import messages from "../../../../messages/en/index";

const { heading, line, button, href } = messages.pages.blogPost.writeItDown;

/**
 * Figma: "Closing / Write it down" (22043:24010; phone 26205:201762).
 */
export default function WriteItDown({
  palette = "default",
  className = "pb-[var(--space-800)] md:pb-[var(--space-1800)]",
}: {
  palette?: "default" | "inverse";
  /** The space below. */
  className?: string;
}) {
  return (
    <section
      aria-labelledby="write-it-down"
      className={`page-container relative z-10 text-[var(--color-content-invert-primary)] ${className}`}
    >
      <div className="page-measure flex flex-col items-start gap-[var(--space-400)] rounded-[var(--radius-500)] border border-[var(--color-border-default-primary)] p-[var(--space-600)] md:p-[var(--space-800)]">
        <h2
          id="write-it-down"
          className="font-bricolage-grotesque text-x-small-heading md:text-large-heading"
        >
          {heading}
        </h2>
        <p className="text-medium-paragraph md:text-x-large-paragraph">
          {line}
        </p>
        <CreateRuleButton href={href} size="large" palette={palette}>
          {button}
        </CreateRuleButton>
      </div>
    </section>
  );
}
