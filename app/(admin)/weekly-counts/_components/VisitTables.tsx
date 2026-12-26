import Link from "next/link";
import messages from "../../../../messages/en/index";
import {
  OTHER_SITES,
  type VisitCounts,
} from "../../../../lib/server/visitCounts";

const copy = messages.pages.weeklyCounts.visits;
const KIND_NAMES: Record<string, string> = copy.kinds;

const LINE = "border-b border-[var(--color-border-default-secondary)]";
const HEAD = "medium-label py-2 pr-4";
const CELL = "small-paragraph py-3 pr-4";

/**
 * Names of websites come from strangers' browsers. Keep them plain text: a link
 * could lead the team to a harmful page.
 */
export default function VisitTables({
  counts,
  weekLabel,
}: {
  counts: VisitCounts;
  weekLabel: string;
}) {
  const { earlierWeek, laterWeek, pages, sites } = counts;
  return (
    <section
      id="visits"
      aria-labelledby="visits-heading"
      className="flex flex-col gap-6"
    >
      <h2 id="visits-heading" className="large-heading">
        {copy.title}
      </h2>
      <div className="flex max-w-[720px] flex-col gap-3">
        {copy.notes.map((note) => (
          <p key={note} className="medium-paragraph">
            {note}
          </p>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="medium-label">{copy.week.replace("{date}", weekLabel)}</p>
        {earlierWeek ? (
          <Link
            href={`/weekly-counts?week=${earlierWeek}#visits`}
            className="medium-label underline"
          >
            {copy.earlier}
          </Link>
        ) : null}
        {laterWeek ? (
          <Link
            href={`/weekly-counts?week=${laterWeek}#visits`}
            className="medium-label underline"
          >
            {copy.later}
          </Link>
        ) : null}
      </div>
      {pages.length === 0 ? (
        <p className="medium-paragraph">{copy.noPages}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`${LINE} align-bottom`}>
                <th scope="col" className={HEAD}>
                  {copy.page}
                </th>
                {copy.days.map((day) => (
                  <th key={day} scope="col" className={HEAD}>
                    {day}
                  </th>
                ))}
                <th scope="col" className={HEAD}>
                  {copy.wholeWeek}
                </th>
              </tr>
            </thead>
            <tbody>
              {pages.map(({ page, days, visits }) => (
                <tr key={page} className={LINE}>
                  <th scope="row" className={`${CELL} text-left`}>
                    {KIND_NAMES[page] ?? page}
                  </th>
                  {days.map((day, index) => (
                    <td key={copy.days[index]} className={CELL}>
                      {day}
                    </td>
                  ))}
                  <td className={CELL}>{visits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sites.length === 0 ? (
        <p className="medium-paragraph">{copy.noSites}</p>
      ) : (
        <table className="w-full max-w-[720px] border-collapse text-left">
          <thead>
            <tr className={LINE}>
              <th scope="col" className={HEAD}>
                {copy.site}
              </th>
              <th scope="col" className={HEAD}>
                {copy.wholeWeek}
              </th>
            </tr>
          </thead>
          <tbody>
            {sites.map(({ site, visits }) => (
              <tr key={site} className={LINE}>
                <th scope="row" className={`${CELL} text-left break-all`}>
                  {site === OTHER_SITES ? copy.otherSites : site}
                </th>
                <td className={CELL}>{visits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
