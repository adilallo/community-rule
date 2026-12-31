import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import ConditionalNavigation from "../components/navigation/ConditionalNavigation";
import NotFoundSection from "../components/sections/NotFoundSection";

/**
 * Page not found with its own header and `<main>`, where no layout above draws
 * them.
 */
export default function NotFoundPage() {
  return (
    <>
      <ConditionalNavigation isAlwaysShown />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="flex flex-1 flex-col outline-none"
        aria-labelledby="not-found-heading"
      >
        <NotFoundSection />
      </main>
    </>
  );
}
