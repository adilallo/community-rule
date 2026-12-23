import { useCallback, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { isPlainClick } from "../../lib/isPlainClick";
import { createRuleEntryPath } from "../(app)/create/utils/createRuleEntry";

/**
 * Link props for a **Create rule** control. The link works before the page's
 * scripts run and starts at the first step; once they have, a plain click
 * resumes the step the browser draft was left on.
 *
 * @returns `href` and `onClick` for a `Button`
 *
 * @example
 * ```tsx
 * const createRuleLink = useCreateRuleLink();
 * return <Button {...createRuleLink}>{label}</Button>;
 * ```
 */
export function useCreateRuleLink(): {
  href: string;
  onClick: (event: MouseEvent) => void;
} {
  const router = useRouter();
  const onClick = useCallback(
    (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      router.push(createRuleEntryPath());
    },
    [router],
  );
  return { href: "/create", onClick };
}
