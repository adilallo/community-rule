import NotFoundSection from "../components/sections/NotFoundSection";

/** This group's `main` clips what is taller than the window. */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <NotFoundSection />
    </div>
  );
}
