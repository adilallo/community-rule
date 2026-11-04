import { redirect } from "next/navigation";

/** The use-cases index lives on Learn. Pilot pages stay at /use-cases/[slug]. */
export default function UseCasesPage(): never {
  redirect("/learn");
}
