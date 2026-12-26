import Button from "../../../components/buttons/Button";
import ContentLockup from "../../../components/type/ContentLockup";
import messages from "../../../../messages/en/index";
import { PRESS_MAILTO } from "./PressContactLine";

const { closing, contact } = messages.pages.press;

/** Figma: "Section / Ask Organizer" as Press uses it (24810:39764). */
export default function PressClosing() {
  return (
    <section
      aria-labelledby="press-closing-title"
      className="page-container flex flex-col items-center gap-[var(--space-1000)] py-[var(--space-1000)] md:py-[80px]"
    >
      <ContentLockup
        variant="ask"
        headingLevel="h2"
        titleId="press-closing-title"
        title={closing.title}
        subtitle={closing.body.replace("{name}", contact.name).replace("{email}", contact.email)}
      />
      <Button
        href={PRESS_MAILTO}
        size="small"
        className="max-md:whitespace-normal md:button-l"
      >
        {closing.button}
      </Button>
    </section>
  );
}
