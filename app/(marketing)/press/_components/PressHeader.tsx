import messages from "../../../../messages/en/index";
import PressContactLine from "./PressContactLine";

const { header } = messages.pages.press;

/** Figma: "Section / Page Header" on Press (24810:39764). */
export default function PressHeader() {
  return (
    <header className="page-container flex flex-col gap-[var(--space-200)] py-[var(--space-800)] text-[var(--color-content-default-primary)] md:py-[var(--space-1400)]">
      <h1 className="font-bricolage-grotesque text-small-display md:text-large-display">
        {header.title}
      </h1>
      <p className="text-large-paragraph md:text-[length:24px]/[28px]">
        {header.body} <PressContactLine line={header.contact} />
      </p>
    </header>
  );
}
