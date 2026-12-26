import messages from "../../../../messages/en/index";

const { contact } = messages.pages.press;

export const PRESS_MAILTO = `mailto:${contact.email}`;

/** A line with the one press address as a link. */
export default function PressContactLine({ line }: { line: string }) {
  const [before, after] = line.split("{email}");
  return (
    <>
      {before}
      <a
        href={PRESS_MAILTO}
        className="wrap-anywhere rounded-[var(--radius-100)] underline underline-offset-2 outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
      >
        {contact.email}
      </a>
      {after}
    </>
  );
}
