import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import messages from "../../../messages/en/index";
import { routeMetadata } from "../../../lib/siteMetadata";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { loadVisitCounts } from "../../../lib/server/visitCounts";
import { RULE_COUNT_FOLD_THRESHOLD } from "../../../lib/server/ruleLaunchCounts";
import {
  loadWeeklyCounts,
  weeklyCountsStart,
} from "../../../lib/server/weeklyCounts";
import {
  grantWorkshopInquiryAdmin,
  isWorkshopInquiryAdmin,
  workshopInquiryAdminToken,
} from "../../../lib/server/workshopInquiryAdmin";
import TeamPasswordForm from "../_components/TeamPasswordForm";
import VisitTables from "./_components/VisitTables";

export const metadata: Metadata = routeMetadata("/weekly-counts", {
  title: messages.metadata.weeklyCounts.title,
  robots: { index: false, follow: false },
});

const copy = messages.pages.weeklyCounts;
const TOTALS = ["started", "saveLinks", "finished", "firstInvited"] as const;

async function unlock(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  const ok = await grantWorkshopInquiryAdmin(password);
  redirect(ok ? "/weekly-counts" : "/weekly-counts?denied=1");
}

function dayLabel(at: Date, timeZone: string): string {
  return at.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  });
}

function startNote(start: Date): string {
  const words = start.getTime() > Date.now() ? copy.starts : copy.started;
  return words.replace("{date}", dayLabel(start, "America/Denver")).replace(
    "{time}",
    start.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Denver",
    }),
  );
}

function shown(total: number): string {
  return total > 0 && total < RULE_COUNT_FOLD_THRESHOLD
    ? copy.underFive
    : String(total);
}

export default async function WeeklyCountsPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string; week?: string | string[] }>;
}) {
  if (!workshopInquiryAdminToken()) notFound();

  const params = await searchParams;
  if (!(await isWorkshopInquiryAdmin())) {
    return (
      <TeamPasswordForm
        title={copy.title}
        label={copy.unlockLabel}
        button={copy.unlockButton}
        error={params.denied ? copy.unlockError : undefined}
        action={unlock}
      />
    );
  }

  const week = Array.isArray(params.week) ? params.week[0] : params.week;
  const [weeks, visits] = isDatabaseConfigured()
    ? await Promise.all([loadWeeklyCounts(), loadVisitCounts(week)])
    : [[], null];

  return (
    <section className="page-container section-space flex flex-col gap-6 text-[var(--color-content-default-primary)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="x-large-heading text-[var(--color-content-default-primary)]">
          {copy.title}
        </h1>
        <Link href="/workshop-inquiries" className="medium-label underline">
          {copy.workshopInquiries}
        </Link>
      </div>
      <div className="flex max-w-[720px] flex-col gap-3">
        <p className="medium-paragraph">{startNote(weeklyCountsStart())}</p>
        {copy.notes.map((note) => (
          <p key={note} className="medium-paragraph">
            {note}
          </p>
        ))}
      </div>
      {weeks.length === 0 ? (
        <p className="medium-paragraph">{copy.empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border-default-secondary)] align-bottom">
                <th scope="col" className="medium-label py-2 pr-4">
                  {copy.columns.week}
                </th>
                {TOTALS.map((total) => (
                  <th
                    key={total}
                    scope="col"
                    className="medium-label py-2 pr-4"
                  >
                    {copy.columns[total]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr
                  key={week.weekStart}
                  className="border-b border-[var(--color-border-default-secondary)]"
                >
                  <th
                    scope="row"
                    className="small-paragraph py-3 pr-4 text-left whitespace-nowrap"
                  >
                    {dayLabel(new Date(week.weekStart), "UTC")}
                  </th>
                  {TOTALS.map((total) => (
                    <td
                      key={total}
                      className="small-paragraph py-3 pr-4 whitespace-nowrap"
                    >
                      {shown(week[total])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {visits ? (
        <VisitTables
          counts={visits}
          weekLabel={dayLabel(new Date(visits.weekStart), "UTC")}
        />
      ) : null}
    </section>
  );
}
