import { useCallback, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthModal } from "../../contexts/AuthModalContext";
import { useHasLeft } from "../../hooks";
import type {
  MakeCopyRuleFailure,
  MakeCopyRuleResult,
} from "../../../lib/create/copyRequests";
import { fetchAuthSession } from "../../../lib/create/loginRequests";
import { copyReadyPath } from "../create/utils/copyReadyPath";

/**
 * **Make a copy** for a Rule anyone may copy: an example Rule or the team's.
 * Asks for a login first, opens the dialog, then goes to the new copy.
 *
 * @param copyRule - Sends the copy with its new name
 * @param onUnavailable - Called when the login could not be checked
 *
 * @returns `openCopy` for the button, and the props `MakeACopyDialog` needs.
 * The dialog is open while `copyEmail`, the address the copy goes to, is set.
 *
 * @example
 * ```tsx
 * const { openCopy, copyEmail, isCopying, copyFailure, closeCopy, confirmCopy } =
 *   useExampleRuleCopy({ copyRule: copyTeamRule, onUnavailable });
 * ```
 */
export function useExampleRuleCopy({
  copyRule,
  onUnavailable,
}: {
  copyRule: (
    _communityName: string,
    _logoUrl: string | null,
  ) => Promise<MakeCopyRuleResult>;
  onUnavailable: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { openLogin } = useAuthModal();
  const hasLeftRef = useHasLeft();
  const copyBusy = useRef(false);
  const [copyEmail, setCopyEmail] = useState<string | null>(null);
  const [isCopying, setIsCopying] = useState(false);
  const [copyFailure, setCopyFailure] = useState<MakeCopyRuleFailure | null>(
    null,
  );

  const askToLogIn = useCallback(() => {
    openLogin({ nextPath: pathname || "/" });
  }, [openLogin, pathname]);

  const openCopy = useCallback(async () => {
    if (copyBusy.current) return;
    copyBusy.current = true;
    const { user, failed } = await fetchAuthSession();
    copyBusy.current = false;
    if (hasLeftRef.current) return;
    if (user) {
      setCopyFailure(null);
      setCopyEmail(user.email);
    } else if (failed) {
      onUnavailable();
    } else {
      askToLogIn();
    }
  }, [askToLogIn, hasLeftRef, onUnavailable]);

  const closeCopy = useCallback(() => {
    if (!copyBusy.current) setCopyEmail(null);
  }, []);

  const confirmCopy = useCallback(
    async (communityName: string, logoUrl: string | null) => {
      if (copyBusy.current) return;
      copyBusy.current = true;
      setIsCopying(true);
      setCopyFailure(null);
      const result = await copyRule(communityName, logoUrl);
      // A copy that was made waits in Profile.
      if (hasLeftRef.current) return;
      if (result.ok === true) {
        router.push(copyReadyPath(result));
        return;
      }
      copyBusy.current = false;
      setIsCopying(false);
      if (result.status === 401) {
        setCopyEmail(null);
        askToLogIn();
        return;
      }
      setCopyFailure(result);
    },
    [askToLogIn, copyRule, hasLeftRef, router],
  );

  return {
    openCopy,
    copyEmail,
    isCopying,
    copyFailure,
    closeCopy,
    confirmCopy,
  };
}
