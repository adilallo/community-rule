"use client";

import Icon from "../../asset/icon";
import HeaderLockup from "../../type/HeaderLockup";
import { useFadesIn } from "../Create/useFadesIn";

/** The mail mark above a dialog's title (Figma 25219:127061, 26162:193937). */
export function MailHeading({
  title,
  description,
  titleId,
}: {
  title: string;
  description: string;
  titleId: string;
}) {
  const fadesIn = useFadesIn(title);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-invert-brand-primary)]">
        <Icon name="mail_round" size={22} aria-hidden />
      </div>
      <HeaderLockup
        key={title}
        titleId={titleId}
        title={title}
        description={description}
        justification="left"
        size="M"
        className={`pt-0 pb-0 ${fadesIn ? "motion-fade" : ""}`}
      />
    </div>
  );
}
