"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

const ShowInPlaceOfWizardContext = createContext<(_page: ReactNode) => void>(
  () => {},
);

/**
 * Lets a page below take the wizard's bars away and stand alone, as after
 * `notFound()`. The wizard is back at the next address.
 */
export function MissingPageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [missing, setMissing] = useState<{
    pathname: string;
    page: ReactNode;
  } | null>(null);
  const show = useCallback(
    (page: ReactNode) => setMissing({ pathname, page }),
    [pathname],
  );
  const isElsewhere = missing !== null && missing.pathname !== pathname;
  if (isElsewhere) setMissing(null);

  return (
    <ShowInPlaceOfWizardContext.Provider value={show}>
      {missing && !isElsewhere ? missing.page : children}
    </ShowInPlaceOfWizardContext.Provider>
  );
}

/**
 * Page not found for an address below a loading file. The answer has started by
 * the time the lookup is done, so `notFound()` would put noindex on the page
 * twice: Next writes one tag into the answer and adds one in the browser. The
 * route's metadata has to say noindex itself.
 */
export function ShowMissingPage({
  page,
  children,
}: {
  page: ReactNode;
  /** Stays until the browser can draw `page`. */
  children: ReactNode;
}) {
  const show = useContext(ShowInPlaceOfWizardContext);
  // Before the browser paints: the bars would flash on the way from a link.
  useLayoutEffect(() => show(page), [show, page]);
  return children;
}
