import { useCallback, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { isPlainClick } from "../../lib/isPlainClick";
import { CREATE_ROUTES } from "../(app)/create/utils/createFlowPaths";

/**
 * Link props for a **Create rule** control. It always opens the first step,
 * which shows a draft when there is one, and works before the page's scripts
 * run.
 *
 * @returns `createRuleLink`, the `href` and `onClick` for a `Button`, and
 * `openCreateRule`, the same for a control that cannot be a link
 *
 * @example
 * ```tsx
 * const { createRuleLink } = useCreateRuleLink();
 * return <Button {...createRuleLink}>{label}</Button>;
 * ```
 */
export function useCreateRuleLink(): {
  createRuleLink: { href: string; onClick: (_event: MouseEvent) => void };
  openCreateRule: () => void;
} {
  const router = useRouter();

  const openCreateRule = useCallback(() => {
    router.push(CREATE_ROUTES.createFirstStep);
  }, [router]);

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      openCreateRule();
    },
    [openCreateRule],
  );

  return { createRuleLink: { href: "/create", onClick }, openCreateRule };
}
