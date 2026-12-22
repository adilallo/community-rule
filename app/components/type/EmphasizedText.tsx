import type { ReactNode } from "react";

/**
 * Italic foreign-word mark. Pass `lang` so screen readers use the right
 * pronunciation (WCAG 3.1.2).
 */
export function EmphasizedText({
  children,
  lang,
}: {
  children: ReactNode;
  lang?: string;
}) {
  return (
    <em className="italic" {...(lang ? { lang } : {})}>
      {children}
    </em>
  );
}
