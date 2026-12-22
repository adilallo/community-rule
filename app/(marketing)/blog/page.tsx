import { redirect } from "next/navigation";

/** Listing moved to Learn; individual posts stay at `/blog/[slug]`. */
export default function BlogPage(): never {
  redirect("/learn");
}
