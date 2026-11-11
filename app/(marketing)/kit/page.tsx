import { redirect } from "next/navigation";

/** Office-hours pointer used in the 48-hour follow-up email. */
export default function KitPage() {
  redirect("/workshops");
}
