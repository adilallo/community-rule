import { Courier_Prime, Hanken_Grotesk, STIX_Two_Text } from "next/font/google";
import type { ReactNode } from "react";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank, WriteInLines, WriteInTable } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import { DrawnButton, ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

const serif = STIX_Two_Text({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-stix",
});
const sans = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-hanken",
});
const mono = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-courier",
});

export const metadata = zineMetadata("009");

const SANS = "font-[family-name:var(--font-hanken)]";
const MONO = "font-[family-name:var(--font-courier)]";
const H2 =
  "text-center text-[length:calc(73.3*var(--px))] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(190*var(--px))]";
const H3 =
  "text-[length:calc(37.4*var(--px))] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(64*var(--px))]";
const BIG =
  "text-[length:calc(59.3*var(--px))] leading-[0.93] tracking-[-0.045em] lg:text-[length:calc(132*var(--px))]";
const HEAD = "text-[34px] leading-9 tracking-[-0.035em]";
const SUBHEAD = "text-[32px] leading-[34px] tracking-[-0.034em]";
const TOTAL =
  "text-[32px] leading-[1.1] tracking-[-0.04em] lg:text-[length:calc(54*var(--px))]";
const LEAD = `text-[22px] leading-[27px] tracking-[-0.018em] lg:text-[27px] lg:leading-[33px] ${SANS}`;
const MEDIUM = `text-[18px] leading-6 font-medium tracking-[-0.011em] ${SANS}`;
const SMALL = `text-[16px] leading-[21px] ${MONO}`;
const FIELD = `flex items-end gap-3 text-[16px] leading-8 ${MONO}`;
const RULE = "border-t-2 border-[#141414]";
const TWO = "lg:col-span-9 lg:col-start-4 lg:grid lg:grid-cols-2 lg:gap-x-6";
const BAND = "bg-[#141414] text-[#fbf5e6]";
const BUTTON = `h-[46px]! w-fit bg-[#141414] px-5 text-[18px] font-bold text-[#fbf5e6] ${MONO}`;
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const FEES = [
  ["INSURANCE BETWEEN JOBS", "1,240.00"],
  ["MOVING, 2 MONTHS OF RENT", "3,600.00"],
  ["TRAINING DEBT", "5,500.00"],
  ["ONE MISSED PAYCHECK", "2,180.00"],
  ["CHILD CARE, JOB SEARCH", "480.00"],
  ["TOOLS FOR THE NEXT JOB", "640.00"],
];

const LOWERED = [
  ["INSURANCE BETWEEN JOBS", "0.00", "a co-op job with a health plan"],
  ["MOVING, 2 MONTHS OF RENT", "1,800.00", "a mutual aid fund for one month"],
  ["TRAINING DEBT", "0.00", "a lawsuit, as in Colorado"],
  ["ONE MISSED PAYCHECK", "1,180.00", "a strike fund and a full fridge"],
  ["CHILD CARE, JOB SEARCH", "0.00", "neighbors who trade child care"],
  ["TOOLS FOR THE NEXT JOB", "0.00", "a tool library the group runs"],
];

const LOWERED_ALT =
  "The same fees for a worker with a group. Beside each is what is left to pay and under it, written by hand in blue, is what lowers it. The total without a group, $13,640, is struck out in blue. The total with a group, $2,980, is circled. Untick a line to see the full fee.";

const CONTENTS = [
  {
    href: "#the-price",
    title: "The price",
    line: "What would it cost you to quit your job this month?",
    art: "lock",
    beside: true,
  },
  {
    href: "#already-out",
    title: "Already out",
    line: "One meets a need outside the market. The other puts its workers in charge of the business.",
    art: "allen",
    beside: true,
  },
  {
    href: "#peering",
    title: "Peering",
    line: "Nobody bills. Both sides log what they give.",
    art: "meet",
    beside: false,
  },
  {
    href: "#open-books",
    title: "Open books",
    line: "No column on the sheet says who owes whom.",
    art: "register",
    beside: false,
  },
  {
    href: "#plug-in",
    title: "Plug in",
    line: "The co-ops open their own bank",
    art: "cable",
    beside: true,
  },
  {
    href: "#early-days",
    title: "Early days",
    line: "Default will not fall this year.",
    art: "grass",
    beside: true,
  },
  {
    href: "#the-wall",
    title: "The wall",
    line: "Nobody has to use their own numbers.",
    art: "pencil",
    beside: false,
  },
];

const HELD_BACK = [
  ["Competitors", "Bought up"],
  ["Regulators", "Run by the companies they watch"],
  [
    "Tools that let you leave with your people",
    "Blocked by copyright law and contracts",
  ],
  ["Tech workers who say no", "Broken by layoffs"],
];

const PLANS = [
  "Keep as little information about your neighbors as the work allows.",
  "Know who holds the records and the bank account.",
  "Know what the group does if police arrest whoever holds the records or the account, or a landlord sues the group.",
  "Give the bank account and every other key two holders.",
];

const FROM_THE_CO_OP = [
  "Lend space in the co-op’s building",
  "Give a key for nights the co-op is closed, if the lease and insurer allow it",
  "Help the group get a tax ID, its own account and an accountant’s advice, or a fiscal sponsor",
  "Open the books to both sides",
  "Pay a coordinator for a few hours a week on the co-op’s payroll. The group sets the work, reviews it every three months and can ask for someone else",
];

const FROM_THE_GROUP = [
  "Send the co-op its first customers, never its request list",
  "Send the co-op its next members",
];

const COSTS = [
  ["Cap the pay ratio.", "A pay cap can lose you a hire."],
  [
    "Rotate the roles that hold power.",
    "Rotation puts a beginner in the job every term.",
  ],
  [
    "Pay a leaving member over a few years.",
    "The member waits for the money and the co-op carries the debt.",
  ],
  [
    "Keep a reserve no member can divide.",
    "Nobody cashes out the growth, and the co-op usually pays tax on it.",
  ],
];

const CALLS = [
  {
    purpose: "Lend to co-ops when banks will not",
    names: [
      ["Seed Commons", "seedcommons.org"],
      ["Shared Capital Cooperative", "sharedcapital.coop"],
    ],
  },
  {
    purpose: "Put you in touch with other co-ops",
    names: [
      ["U.S. Federation of Worker Cooperatives", "usworker.coop"],
      ["Democracy at Work Institute", "institute.coop"],
    ],
  },
  {
    purpose: "Help a company pass to its workers",
    names: [
      ["Rocky Mountain Employee Ownership Center", "rmeoc.org"],
      ["Colorado Employee Ownership Office", "oedit.colorado.gov"],
    ],
  },
  {
    purpose: "Explain the legal forms",
    names: [["Co-opLaw.org", "co-oplaw.org"]],
  },
];

function Item({
  number,
  id,
  className = "mt-[55px] lg:mt-[79px]",
  children,
}: {
  number: string;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ZineGrid className={className}>
      <div className={`pt-3 lg:col-span-full ${RULE}`}>
        <p className={`text-center text-[16px] leading-5 ${SANS}`}>{number}</p>
        <h2 id={id} className={H2}>
          {children}
        </h2>
      </div>
    </ZineGrid>
  );
}

/** Which way each small drawing sits in the shorter boxes of the phone. */
const SMALL_ART: Record<string, string> = {
  lock: "max-lg:w-[81px]! max-lg:[&>img]:aspect-[3/4] max-lg:[&>img]:object-cover",
  allen:
    "max-lg:w-[84px]! max-lg:[&>img]:aspect-[7/9] max-lg:[&>img]:object-cover",
  cable:
    "max-lg:w-[81px]! max-lg:[&>img]:aspect-[3/4] max-lg:[&>img]:object-cover",
  grass: "max-lg:w-[63px]!",
  meet: "max-lg:[&>img]:h-28 max-lg:[&>img]:object-contain",
  register: "max-lg:[&>img]:h-28 max-lg:[&>img]:object-cover",
  pencil: "max-lg:[&>img]:h-28 max-lg:[&>img]:object-contain",
};

/** A line of a receipt, printed with one character from edge to edge. */
function Printed({ character }: { character: "=" | "-" | "." }) {
  return (
    <span
      aria-hidden="true"
      className="block min-w-0 flex-1 overflow-hidden whitespace-nowrap"
    >
      {character.repeat(90)}
    </span>
  );
}

function PrintedRow({ character }: { character: "=" | "-" }) {
  return (
    <tr aria-hidden="true">
      <td colSpan={2} className="leading-[1.1]">
        <Printed character={character} />
      </td>
    </tr>
  );
}

function Paper({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative bg-[#fbf5e6] text-[length:calc(15*var(--px))] leading-[1.35] before:absolute before:inset-x-0 before:-top-px before:h-[13px] before:bg-[conic-gradient(from_-31.6deg_at_50%_100%,#4f92c7_63.2deg,transparent_0)] before:bg-[length:16.15px_13px] after:absolute after:inset-x-0 after:-bottom-px after:h-[13px] after:bg-[conic-gradient(from_148.4deg_at_50%_0,#4f92c7_63.2deg,transparent_0)] after:bg-[length:16.15px_13px] [&_table]:w-full [&_table]:table-fixed [&_td]:p-0 [&_th]:p-0 [&_th]:text-left [&_th]:font-normal ${MONO} ${className}`}
    >
      {children}
    </div>
  );
}

function Terms({ items, start }: { items: string[]; start: number }) {
  return (
    <ol start={start} className="mt-[9px]">
      {items.map((item, index) => (
        <li key={item} className={`flex gap-5 pt-2 pb-[9px] ${RULE}`}>
          <span
            aria-hidden="true"
            className={`w-2.5 shrink-0 text-[17px] leading-[27px] ${SANS}`}
          >
            {start + index}
          </span>
          {item}
        </li>
      ))}
    </ol>
  );
}

function Field({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <p className={`${FIELD} ${className}`}>
      <span className="shrink-0">{label}</span>
      <Blank className="min-h-8 min-w-0 flex-1 border-b-2" />
    </p>
  );
}

export default function ThePriceOfLeaving() {
  return (
    <ZinePage
      number="009"
      className={`text-[18px] leading-[25px] font-[family-name:var(--font-stix)] text-[#141414] lg:text-[19px] lg:leading-[27px] ${serif.variable} ${sans.variable} ${mono.variable}`}
    >
      <div className="isolate mx-auto max-w-[1280px] lg:grid lg:grid-cols-[minmax(0,758fr)_minmax(0,522fr)]">
        <div className="relative bg-[#4f92c7] px-[calc(10*var(--px))] pt-6 pb-6 before:absolute before:inset-y-0 before:right-0 before:-z-10 before:w-screen before:bg-[#4f92c7] lg:py-12 lg:pr-8 lg:pl-[calc(64*var(--px))]">
          <Paper className="px-[calc(14*var(--px))] pt-8 pb-[31px] lg:px-[calc(36*var(--px))] lg:pt-[calc(44*var(--px))] lg:pb-[calc(118*var(--px))] lg:text-[length:calc(21.2*var(--px))]">
            <p className="text-center font-bold tracking-[0.6em]">DEFAULT</p>
            <p className="text-center">what runs when nobody chooses</p>
            <div className="leading-[1.1]">
              <Printed character="=" />
            </div>
            <h1 className="mt-[0.16em] text-[length:calc(56.8*var(--px))] leading-[0.92] font-bold whitespace-nowrap uppercase lg:text-[length:calc(98*var(--px))] lg:leading-[0.9]">
              The Price <br />
              of Leaving
            </h1>
            <p className="mt-1.5 text-[1.2em] font-bold lg:mt-2.5 lg:text-[1em]">
              Capitalism holds people by making it cost too much to leave.
            </p>
            <table className="mt-[14.5px] lg:mt-[18px]">
              <colgroup>
                <col />
                <col className="w-[5.6em] lg:w-[7.1em]" />
              </colgroup>
              <thead>
                <PrintedRow character="-" />
                <tr>
                  <th scope="col" className="whitespace-nowrap">
                    <span className="flex gap-[0.6em]">
                      EXIT FEES WITHOUT A GROUP
                      <span className="-mr-[2.2em] flex min-w-0 flex-1 lg:-mr-[2.5em]">
                        <Printed character="." />
                      </span>
                    </span>
                  </th>
                  <th scope="col" className="text-right!">
                    EXAMPLE
                  </th>
                </tr>
              </thead>
              <tbody>
                <PrintedRow character="-" />
                {FEES.map(([fee, amount]) => (
                  <tr key={fee}>
                    <th
                      scope="row"
                      className="pt-[9px]! pb-[15px]! whitespace-nowrap lg:pt-[4.6px]! lg:pb-[4.8px]!"
                    >
                      <span className="flex gap-[0.6em]">
                        {fee}
                        <span className="flex min-w-0 flex-1">
                          <Printed character="." />
                        </span>
                      </span>
                    </th>
                    <td className="text-right text-[1.067em] lg:text-[1em]">
                      {amount}
                    </td>
                  </tr>
                ))}
                <PrintedRow character="-" />
                <tr>
                  <th id="total" scope="row" colSpan={2}>
                    TOTAL WITHOUT A GROUP
                  </th>
                </tr>
                <tr>
                  <td
                    colSpan={2}
                    headers="total"
                    className="pt-2! text-[length:calc(81*var(--px))] leading-[0.86] font-bold text-[#4f92c7] lg:pt-3.5! lg:text-[length:calc(139.8*var(--px))]"
                  >
                    $13,640
                  </td>
                </tr>
                <PrintedRow character="-" />
                <tr>
                  <th
                    scope="row"
                    className="pt-[9px]! pb-[15px]! whitespace-nowrap lg:pt-[4.6px]! lg:pb-[4.8px]!"
                  >
                    <span className="flex gap-[0.6em]">
                      SAVINGS ON HAND
                      <span className="flex min-w-0 flex-1">
                        <Printed character="." />
                      </span>
                    </span>
                  </th>
                  <td className="text-right text-[1.067em] lg:text-[1em]">
                    0.00
                  </td>
                </tr>
                <PrintedRow character="=" />
              </tbody>
            </table>
            <p className="mt-1.5 lg:mt-2">
              Fees run highest for whoever has the least.
            </p>
          </Paper>
        </div>

        <div className="flex flex-col px-5 lg:pt-[39px] lg:pr-[calc(64*var(--px))] lg:pb-12 lg:pl-8">
          <nav aria-label="Contents">
            <ul className="grid grid-cols-2 gap-x-3.5 max-lg:[&>li:nth-child(n+5)]:min-h-[266px] lg:gap-x-6">
              {CONTENTS.map(({ href, title, line, art, beside }) => (
                <li
                  key={href}
                  className={`relative min-h-[258px] pt-1.5 lg:min-h-[246px] lg:pt-2 ${RULE}`}
                >
                  <a
                    href={href}
                    className="text-[28px] leading-[31px] tracking-[-0.045em] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 lg:text-[35px] lg:leading-[38px]"
                  >
                    {title}
                  </a>
                  <div
                    className={`mt-1.5 flex flex-col gap-2.5 ${beside ? "lg:flex-row" : ""}`}
                  >
                    <p
                      className={`text-[14px] leading-[17px] lg:text-[15px] lg:leading-[19px] ${beside ? "lg:w-[103px] lg:shrink-0" : ""} ${MONO}`}
                    >
                      {line}
                    </p>
                    <ZineArt
                      name={`009-small-${art}`}
                      alt=""
                      size={beside ? [88, 150] : [201, 112]}
                      className={`${beside ? "lg:max-w-[88px]" : ""} ${SMALL_ART[art]}`}
                      first
                    />
                  </div>
                </li>
              ))}
              <li className={`min-h-[258px] pt-2 lg:min-h-0 ${RULE}`}>
                <ZineArt
                  name="009-clock"
                  alt="A workplace time clock in a wooden case. A big wheel of numbered holes goes round the clock face, one hole for each worker."
                  size={[201, 189]}
                  first
                />
              </li>
            </ul>
          </nav>
          <p className={`mt-auto ${SMALL}`}>
            By prefigure.coop
            <br />
            CommunityRule Anthology 009
          </p>
          <div className="flex flex-wrap gap-2.5 max-lg:order-first max-lg:-mx-5 max-lg:mb-[27px] max-lg:bg-[#4f92c7] max-lg:px-5 max-lg:pb-5 max-lg:[&>span]:px-3.5 lg:mt-[52px] lg:gap-3">
            <DrawnButton className={BUTTON}>Add a line</DrawnButton>
            <DrawnButton className={BUTTON}>Clear</DrawnButton>
            <DrawnButton className={BUTTON}>Print</DrawnButton>
          </div>
        </div>
      </div>

      <Item number="Item 01" id="the-price" className="mt-[87px] lg:mt-[79px]">
        The price
      </Item>
      <ZineArt
        name="009-turn"
        alt="Eight old photographs of the same man in a straw hat. He walks along a boardwalk with a cane and a satchel, turns round and leaves."
        size={[1280, 412.4]}
        phone={[390, 126]}
        className="mt-3 lg:mt-[30px]"
      />
      <ZineGrid className="mt-6 lg:mt-[46px]">
        <p
          className={`text-[length:calc(49.1*var(--px))] leading-none tracking-[-0.05em] lg:col-span-full lg:text-[length:calc(92*var(--px))] ${SANS}`}
        >
          What would it <br className="lg:hidden" /> cost you to <br />
          quit your job <br className="lg:hidden" />
          this month?
        </p>
        <div className={`mt-[29px] lg:mt-[55px] ${TWO}`}>
          <p>
            Some employers print the answer. BreAnn Scally quit grooming dogs at
            PetSmart and a collection agency billed her $5,500 for training. Her
            contract forgave that debt only if she stayed two years. She sued
            PetSmart in July 2022.
          </p>
          <p className="max-lg:indent-7">
            Most exit fees never arrive as a bill. A job keeps you with its
            health insurance, and an apartment keeps you because moving can cost
            two months of rent. Your people are on the app, so you stay on it
            too. The fees run highest for whoever has the least, since a worker
            with no savings cannot miss a paycheck to look for a better job.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-[61px] lg:mt-[55px]">
        <div className={`relative pt-3 lg:col-span-full lg:pt-[18px] ${RULE}`}>
          <p
            className={`text-[length:calc(74.1*var(--px))] leading-none tracking-[-0.06em] lg:text-[length:calc(216*var(--px))] ${SANS}`}
          >
            <del className="relative block w-fit no-underline">
              $5,500.00
              <svg
                aria-hidden="true"
                viewBox="0 0 851.8 39.4"
                className="absolute top-[0.392em] left-[-0.039em] w-[3.943em] fill-[#4f92c7]"
              >
                <path d="M0 31.6C-.1 27.2 3.4 23.5 7.8 23.3L843.5 0c4.4-.1 8 3.4 8.2 7.8.1 4.4-3.4 8.1-7.8 8.2L8.2 39.3C3.8 39.5.1 36 0 31.6Z" />
              </svg>
            </del>{" "}
            <ins className="block text-right text-[#4f92c7] no-underline">
              $0.00
            </ins>
          </p>
          <p className={`mt-2 lg:absolute lg:bottom-[22px] lg:mt-0 ${SMALL}`}>
            What Colorado won in 2025.
          </p>
        </div>
        <div className={`mt-[26px] lg:mt-9 ${TWO}`}>
          <p>
            We borrow a word from Cory Doctorow’s novel Walkaway, where the
            people who leave the old economy call it default, as in a default
            setting, the one that runs when nobody chooses.
          </p>
          <p className="max-lg:indent-7">
            The fees here are mostly for leaving a job or a home. Leaving a
            group comes up briefly in{" "}
            <ZineLink number="005">005 The Smallest Room</ZineLink> and leaving
            an app in{" "}
            <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink>
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-14 lg:mt-[71px]">
        <div className="border-[#141414] lg:col-span-7 lg:border-t-2 lg:pt-3.5">
          <h3 className={LEAD}>
            Four things that once held tech companies back, from Doctorow’s
            Enshittification
          </h3>
          <p className={`mt-5 ${SMALL}`}>
            What held them back
            <br />
            What happened to it
          </p>
          <dl className="mt-[7px]">
            {HELD_BACK.map(([thing, fate]) => (
              <div
                key={thing}
                className={`pt-2 pb-[29px] lg:pb-[13px] ${RULE}`}
              >
                <dt className="text-[34px] leading-none tracking-[-0.04em] lg:text-[42px]">
                  {thing}
                </dt>
                <dd className={`mt-1 ${SMALL}`}>{fate}</dd>
              </div>
            ))}
          </dl>
          <p className={`pt-3 max-lg:-mt-4 ${MEDIUM} ${RULE}`}>
            A group can help rebuild the last two by choosing tools that let it
            leave and backing workers who say no.
          </p>
        </div>
        <div className="border-[#141414] max-lg:order-first max-lg:mb-[11px] max-lg:border-t-2 max-lg:pt-3.5 lg:col-span-4 lg:col-start-9 lg:mt-4 lg:-ml-9 lg:w-[423px]">
          <ZineArt
            name="009-lock"
            alt=""
            size={[423, 562]}
            className="mx-auto max-lg:max-w-[210px]"
          />
        </div>
      </ZineGrid>

      <div className={`mt-[54px] lg:mt-[85px] ${BAND}`}>
        <ZineGrid className="pt-6 pb-12 lg:items-start lg:pt-[43px] lg:pb-[46px]">
          <ZineArt
            name="009-cage"
            alt="A birdcage built like a church, with bars for walls and two clocks in the tower."
            size={[543, 698]}
            className="max-lg:-ml-1.5 max-lg:w-[calc(100%+10px)]! lg:col-span-6"
          />
          <div className="mt-6 lg:col-span-6 lg:col-start-7 lg:mt-[129px] lg:pl-3">
            <h3 className="text-[length:calc(40.6*var(--px))] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(74*var(--px))]">
              Default is a wall of <br />
              exit fees and each <br />
              fee is one brick.
            </h3>
            <p className="mt-[26px] lg:mt-9">
              Most of those fees are numbers someone set. They can come down. In
              November 2025, after Colorado’s attorney general sued, PetSmart
              agreed to stop collecting training debts like Scally’s from
              workers in Colorado. A full community fridge makes losing a job
              cost less. A strike fund covers part of the pay lost on strike,
              which is what lets a worker argue with the boss and still pay the
              rent. A tenant with the money to move can risk organizing where
              they are.
            </p>
          </div>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-12 lg:mt-20">
        <p className={`lg:col-span-full ${BIG}`}>
          A group can <br className="lg:hidden" />
          lower <br className="max-lg:hidden" />
          the price <br className="lg:hidden" />
          of leaving.
        </p>
      </ZineGrid>

      <Item number="Item 02" id="already-out">
        Already out
      </Item>
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          A mutual aid group and a worker co-op are already ways out of default.
          One meets a need outside the market. The other puts its workers in
          charge of the business.
        </p>
      </ZineGrid>
      <ZineGrid className="mt-8 lg:mt-8">
        <div className="flex items-end gap-2 max-lg:[&>*]:min-w-0 max-lg:[&>*]:flex-4 lg:col-span-full lg:gap-6 lg:pr-[68px] lg:pl-[69px]">
          <ZineArt
            name="009-allen"
            alt="Portrait of Richard Allen, an old print."
            size={[351, 451]}
          />
          <ZineArt
            name="009-box"
            alt="A small studded trunk, the money box of Bishop Richard Allen."
            size={[263, 183]}
            className="max-w-[263px] max-lg:mb-2 max-lg:flex-3!"
          />
          <ZineArt
            name="009-jones"
            alt="Silhouette of Absalom Jones from a jug, lettered Rev. Absalom Jones of the African Church Philada."
            size={[351, 402]}
          />
        </div>
        <div className={`mt-[26px] lg:mt-9 ${TWO}`}>
          <p>
            Richard Allen and Absalom Jones started the Free African Society in
            Philadelphia in 1787. Each member paid a shilling a month, and the
            society helped sick and needy members and their widows. Disabled
            organizers today build what Leah Lakshmi Piepzna-Samarasinha calls
            care webs, where friends share the work of care instead of waiting
            on an agency.
          </p>
          <p className="max-lg:indent-7">
            Charity leaves a hierarchy in place, Dean Spade argues in Mutual
            Aid. Donors decide who deserves what and the people who ask fill out
            forms to prove it. For Spade, mutual aid is neighbors meeting each
            other’s needs and saying out loud why the need exists.
          </p>
        </div>
      </ZineGrid>
      <ZineArt
        name="009-elephants"
        alt="An old print of elephants in a clearing. They push logs into a pit so that one of them can climb out."
        size={[1280, 934.6]}
        phone={[390, 285]}
        className="mt-9 lg:mt-12"
      />
      <ZineGrid className="mt-9">
        <p className="lg:col-span-9 lg:col-start-4 lg:max-w-[718px]">
          The government can fight what works and then expand its own program.
          The Black Panther Party served free breakfast to tens of thousands of
          children from 1969 into the early 1970s. J. Edgar Hoover wrote to FBI
          field offices in 1969. He called the breakfast program “potentially
          the greatest threat to efforts by authorities to neutralize the BPP
          and destroy what it stands for.” FBI agents went door to door in some
          cities and told parents the Panthers would teach their children
          racism. In 1975 Congress made the School Breakfast Program permanent.
          It had been a trial program since 1966. By then the Panthers had shown
          in public how many children went to school hungry.
        </p>
      </ZineGrid>
      <div className={`mt-14 py-10 lg:mt-20 ${BAND}`}>
        <ZineGrid>
          <h3 className={`lg:col-span-full ${H3}`}>
            Plan for the <br className="lg:hidden" />
            government to fight <br className="lg:hidden" />
            your <br className="max-lg:hidden" />
            program and <br className="lg:hidden" />
            later to expand its own.
          </h3>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-9 lg:mt-8">
        <p
          className={`text-[22px] leading-7 font-medium tracking-[-0.009em] lg:col-span-full ${SANS}`}
        >
          If the government fights you.
        </p>
        <ul className="mt-4 grid gap-x-6 gap-y-11 lg:col-span-full lg:grid-cols-2">
          {PLANS.map((plan) => (
            <li key={plan} className="relative flex flex-col pl-11">
              <span
                aria-hidden="true"
                className="absolute left-0 size-7 border-2 border-[#141414]"
              />
              <p className="mb-[18px] text-[21px] leading-[26px] lg:text-[24px] lg:leading-[29px]">
                {plan}
              </p>
              <div
                className={`mt-auto grid grid-cols-[1fr_auto] gap-x-6 text-[16px] leading-5 lg2:grid-cols-[283px_1fr] ${MONO}`}
              >
                <p>
                  Role
                  <Blank className="block! min-h-11 w-full border-b-2" />
                </p>
                <p>
                  Last checked
                  <span className="flex h-11 items-end text-[12px] lg:text-[16px]">
                    <Blank kind="date" />
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className={`mt-11 lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          If the government expands its own program, keep telling people why the
          need exists.
        </p>
      </ZineGrid>

      <Item number="Item 03" id="peering">
        Peering
      </Item>
      <ZineArt
        name="009-women"
        alt="Rows of old photographs of two women in long dresses. They walk toward each other, meet and turn."
        size={[1280, 857]}
        phone={[390, 261]}
        className="mt-3 lg:mt-[30px]"
      />
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          A worker co-op and a mutual aid group each have what the other lacks,
          so each can carry part of the other’s load and neither sends a bill.
          Network engineers call that peering, after two networks that carry
          each other’s traffic for free.
        </p>
        <div className={`mt-[26px] lg:mt-9 [&_p+p]:indent-7 ${TWO}`}>
          <div>
            <p>
              A mutual aid group has its neighbors’ trust and little else. In
              many states the law does not treat it as separate from its
              members, so whoever signs a lease usually owes the rent
              personally. Colorado and some other states let it hold property in
              its own name. Check your state’s law. A bank account takes
              paperwork nobody has time for.
            </p>
            <p>
              A new co-op has the account, the lease and paid hours but no track
              record yet. It needs customers who will trust it and new members
              who already know how to work without a boss.
            </p>
          </div>
          <div className="max-lg:indent-7">
            <p>
              Firestorm Books is a worker-owned co-op in Asheville, North
              Carolina. After Hurricane Helene in 2024 its workers opened the
              store to a daily mutual aid meeting for about two weeks.
            </p>
            <p>
              We are prefigure.coop, a worker-owned print and design studio. We
              print for Boulder Food Not Bombs, sometimes thousands of copies,
              and send no bill. So far nothing comes back, which makes it a gift
              and not yet peering. The invoice below shows how the giving could
              run both ways.
            </p>
          </div>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-[71px]">
        <div className={`pt-3.5 lg:col-span-full ${RULE}`}>
          <div className="gap-6 lg:flex lg:justify-between">
            <h3 className="text-[length:calc(42.9*var(--px))] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(88*var(--px))]">
              Peering agreement
            </h3>
            <p className={`mt-4 lg:mt-2.5 lg:text-right ${SMALL}`}>
              Invoice Nº 009-03
              <br />
              Written while both sides are still friendly.
            </p>
          </div>
          <div className="mt-3.5 grid gap-x-6 lg:mt-9 lg:grid-cols-2 lg:items-start">
            <div className="pt-4">
              <h4 className={HEAD}>From the co-op</h4>
              <Terms items={FROM_THE_CO_OP} start={1} />
            </div>
            <div className="mt-[22px] bg-[#4f92c7] pt-4 pb-3 max-lg:-mx-5 max-lg:px-5 lg:mt-0 lg:px-5">
              <h4 className={HEAD}>From the group</h4>
              <Terms items={FROM_THE_GROUP} start={6} />
            </div>
          </div>
          <p
            className={`mt-[18px] pt-3 lg:mt-[26px] lg:flex lg:justify-between lg:border-b-2 lg:pb-4 ${TOTAL} ${RULE}`}
          >
            Total due from both sides. <br className="lg:hidden" />
            <span>No charge.</span>
          </p>
        </div>
        <p className="mt-[43px] lg:col-span-9 lg:col-start-4 lg:mt-[35px] lg:max-w-[718px]">
          Costs carried and not billed. The co-op carries the lease, the risk
          its insurance covers and the coordinator’s wages, which it pays as the
          employer even though the group sets the work. Write down who the
          coordinator goes to with a problem and when the coordinator can apply
          to join the co-op. The group gives up some freedom to improvise and
          follows the co-op’s rules for its keys.
        </p>
        <div className="mt-9 grid gap-x-6 gap-y-11 lg:col-span-full lg:mt-11 lg:grid-cols-2">
          {["Signed for the co-op", "Signed for the group"].map((side) => (
            <div key={side}>
              <Field label={side} />
              <Field label="Date" className="mt-5 lg:mt-9" />
            </div>
          ))}
        </div>
        <DrawnButton className={`mt-6 ${BUTTON}`}>Print</DrawnButton>
        <p className="mt-[55px] -ml-[3px] text-[length:calc(89.7*var(--px))] leading-[0.8] tracking-[-0.045em] whitespace-nowrap lg:col-span-full lg:mt-20 lg:-ml-2 lg:text-[length:calc(294.4*var(--px))]">
          No charge
        </p>
        <p className={`mt-[26px] lg:col-span-full lg:mt-[67px] ${SMALL}`}>
          Nobody bills. Both sides log what they give.
        </p>
      </ZineGrid>
      <ZineArt
        name="009-meet"
        alt="Two women in long dresses meet and hold hands in front of a white wall."
        size={[1280, 733]}
        phone={[390, 223]}
        className="mt-5"
      />

      <Item number="Item 04" id="open-books">
        Open books
      </Item>
      <ZineGrid className="mt-3 lg:mt-[30px] lg:items-center">
        <ZineArt
          name="009-register"
          alt="An early model of a cash register with a paper tag in its drawer."
          size={[470, 305]}
          className="max-lg:mx-auto max-lg:max-w-[273px] lg:col-span-5"
        />
        <p
          className={`mt-2 lg:col-span-7 lg:col-start-6 lg:mt-0 lg:pl-1 ${LEAD}`}
        >
          Record here every dollar and every hour the group gives, and keep the
          sheet where any member can read it without asking anyone. Decisions go
          in the log from{" "}
          <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. No
          column on the sheet says who owes whom.
        </p>
        <div
          className={`mt-10 text-[14px] leading-[18px] max-lg:-mx-2 lg:col-span-full lg:text-[17px] lg:leading-9 ${SANS} [&_table]:w-full [&_table]:table-fixed [&_tbody_tr]:h-[46px] max-lg:[&_tbody_tr:nth-child(n+7)]:hidden lg:[&_tbody_tr]:h-11 [&_tbody_tr:nth-child(odd)]:bg-[#4f92c7] [&_th]:text-left [&_th]:font-normal max-lg:[&_th]:pb-[7px] max-lg:[&_th:first-child]:pl-2 lg:[&_th]:pl-3 [&_th:first-child]:w-[22.7%] lg:[&_th:first-child]:w-[15.3%] [&_th:nth-child(3)]:w-[22.6%] lg:[&_th:nth-child(3)]:w-[15.3%] [&_th:nth-child(4)]:w-[17.6%] lg:[&_th:nth-child(4)]:w-[12%]`}
        >
          <WriteInTable
            columns={["Date", "Job or where it went", "Dollars", "Hours"]}
            rows={8}
          />
        </div>
        <div className="mt-6 flex gap-3 lg:col-span-full">
          <DrawnButton className={BUTTON}>Add a line</DrawnButton>
          <DrawnButton className={BUTTON}>Print</DrawnButton>
        </div>
        <div className={`mt-[63px] [&_p+p]:indent-7 ${TWO}`}>
          <div>
            <p>
              When people keep private counts of who gave what, help starts to
              go to whoever seems to deserve it. A mutual aid network then turns
              into a charity with a waiting list.
            </p>
            <p>
              A worker co-op already counts each member’s hours or pay, because
              its bylaws split any surplus among the members by hours or by pay.
              The giving sheet above is different. Log its hours by job and put
              no names on it. The member who keeps the sheet knows who holds
              each job. When one person holds several heavy jobs, that member
              asks them in private whether someone else should take one. The
              group then sees where the work piles up without ranking anyone for
              what they can give.
            </p>
          </div>
          <div className="max-lg:indent-7">
            <p>
              Write down how a hire becomes a member, or the co-op drifts the
              way Olympia Veneer did. Its story is below.
            </p>
            <p>
              A co-op can be sold back into default. Olympia Veneer wrote into
              its 1921 bylaws that every worker was to be an owner. From 1922 it
              also hired workers who were not owners and had no vote on a sale.
              In 1955 the last sixty-nine owners sold the company, by then
              called Associated Plywood, to U.S. Plywood.
            </p>
          </div>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-[63px]">
        <ZineArt
          name="009-lumber"
          alt="Two men cutting down a tree in the snow, an old print."
          size={[460, 605]}
          className="lg:col-span-5 lg:max-w-[460px]"
        />
        <div className={`mt-[27px] pt-2.5 lg:col-span-4 lg:mt-0 ${RULE}`}>
          <h3 className={HEAD}>Olympia Veneer Co.</h3>
          <dl className="mt-3 flex flex-col gap-3">
            {[
              ["1921", "Every worker to be an owner"],
              ["1922", "Hires workers who are not"],
              [
                "1955",
                "Last 69 owners of Associated Plywood sell to U.S. Plywood",
              ],
            ].map(([year, event]) => (
              <div key={year} className="flex">
                <dt
                  className={`w-[60px] shrink-0 text-[18px] leading-[21px] ${SANS}`}
                >
                  {year}
                </dt>
                <dd className={SMALL}>{event}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 -ml-[5px] text-[length:calc(117*var(--px))] leading-[0.9] tracking-[-0.045em] lg:-ml-2 lg:text-[length:calc(196*var(--px))]">
            Sold
          </p>
        </div>
        <div className={`mt-[27px] pt-2.5 lg:col-span-3 lg:mt-0 ${RULE}`}>
          <h3 className={HEAD}>Equal Exchange</h3>
          <p className={`mt-3 ${SMALL}`}>
            On a sale of the co-op what is left goes to another fair trade
            organization
          </p>
          <p className={`mt-5 ${MEDIUM}`}>
            Nobody gets rich selling it
            <br />
            Nobody tries
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-[72px] lg:items-start">
        <div className="lg:col-span-7 lg:row-start-1 lg:max-w-[644px] [&_p+p]:indent-7">
          <p>
            Equal Exchange’s bylaws say that if the co-op is sold, what is left
            goes to another fair trade organization. A rule like that is a
            Ulysses pact, which you write while you are calm to bind yourself
            when you are not.
          </p>
          <p>
            Write yours now. Let a member quit on any day. Set in the bylaws how
            the co-op pays a leaving member their capital account over a few
            years. That is the money they put in plus their share of the profit
            the co-op kept, less any losses. Put part of every surplus into a
            reserve no member can divide.
          </p>
          <p>
            A co-op writes into its bylaws how members’ money is paid out and
            what happens on a sale. What else goes there is set out at the end
            of <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. The
            pay cap and rotation can sit in its Rule, as long as the bylaws
            allow them. A mutual aid group’s Rule covers who holds the keys and
            the money, and for how long.
          </p>
        </div>
        <ZineArt
          name="009-ship"
          alt="A quick ink drawing of the ship of Ulysses. He is tied to the mast while a Siren swims by."
          size={[460, 612]}
          className="max-lg:order-first max-lg:mb-7 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:ml-2"
        />
      </ZineGrid>
      <ZineGrid className="mt-[55px] lg:mt-[47px]">
        {" "}
        <table className="lg:col-span-full [&_td]:block [&_td]:p-0 [&_th]:block [&_th]:p-0 [&_th]:text-left [&_th]:font-normal [&_tr]:grid [&_tr]:gap-x-4 lg:[&_tr]:grid-cols-2 lg:[&_tr]:gap-x-6">
          <thead>
            <tr className="grid-cols-2 text-[26px] leading-[30px] tracking-[-0.035em] lg:text-[34px] lg:leading-10 [&_th]:border-t-2 [&_th]:pt-2.5 [&_th]:pb-3.5">
              <th scope="col">What you write</th>
              <th scope="col">What it costs</th>
            </tr>
          </thead>
          <tbody>
            {COSTS.map(([rule, cost]) => (
              <tr key={rule}>
                <th
                  scope="row"
                  className={`border-t-2 pt-[7px]! text-[19px] leading-[26px] font-medium! lg:pt-3! lg:pb-4! ${SANS}`}
                >
                  {rule}
                </th>
                <td className="pt-2! pb-2! lg:border-t-2 lg:pt-3! lg:pb-[15px]!">
                  {cost}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ZineGrid>

      <Item number="Item 05" id="plug-in">
        Plug in
      </Item>
      <ZineGrid className="mt-3 lg:mt-[30px]">
        <ZineArt
          name="009-coil"
          alt="An old electric coil with two posts on top and a wire that runs from one to the other."
          size={[900, 662]}
          className="lg:col-span-full lg:mx-auto lg:max-w-[900px]"
        />
        <p className={`mt-9 lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          Leaving gets cheaper when co-ops, loan funds and mutual aid groups
          lend to each other, buy from each other and send each other people.
        </p>
        <p className="mt-[26px] lg:col-span-9 lg:col-start-4 lg:mt-9 lg:max-w-[718px]">
          New Era Windows exists because its workers twice refused to let their
          plant close, and the second time a loan fund for co-ops backed them.
          When Republic Windows and Doors shut its Chicago factory on a few
          days’ notice in December 2008, the workers occupied it for six days
          and won their back pay. Serious Energy bought the plant in 2009. In
          2012 it said the plant would close. This time the workers bought the
          machines with money from that fund, The Working World. “We decided to
          make a co-op because we were tired of our life being in someone else’s
          hands,” said Melvin “Ricky” Macklin, one of the worker-owners.
        </p>
      </ZineGrid>
      <ZineGrid className="relative mt-[55px] lg:mt-[71px]">
        <div className={`pt-3 lg:col-span-full ${RULE}`}>
          <p
            className={`-ml-[5px] text-[length:calc(167.7*var(--px))] leading-[0.84] tracking-[-0.065em] lg:-ml-3 lg:text-[length:calc(400*var(--px))] ${SANS}`}
          >
            1959
          </p>
        </div>
        <div className="mt-5 lg:col-span-9 lg:mt-12">
          <p className={MEDIUM}>Mondragon, Basque Country.</p>
          <h3 className={`mt-2 ${H3}`}>
            The co-ops open <br className="lg:hidden" />
            their own bank
          </h3>
          <p className="mt-5 lg:max-w-[620px]">
            The Mondragon co-ops opened their own bank in 1959 so it could lend
            to the co-ops that came after them. The United States has lenders
            and networks like that too.
          </p>
        </div>
        <ZineArt
          name="009-cable"
          alt="A cut piece of telephone cable that shows its layers, from the copper core out."
          size={[282, 376]}
          className="mt-3.5 max-lg:mx-auto max-lg:max-w-[161px] lg:absolute lg:right-10 lg:bottom-0 lg:w-[282px]! lg2:right-16"
        />
      </ZineGrid>
      <ZineGrid className="mt-14">
        <h3 className="text-[length:calc(37.4*var(--px))] leading-none tracking-[-0.045em] lg:col-span-full lg:text-[length:calc(64*var(--px))]">
          Call.
        </h3>
        <div className="mt-[17px] grid gap-x-6 gap-y-[27px] lg:col-span-full lg:grid-cols-2">
          {CALLS.map(({ purpose, names }) => (
            <div key={purpose} className={`pt-2.5 ${RULE}`}>
              <h4 className={`text-[18px] leading-[26px] font-medium ${SANS}`}>
                {purpose}
              </h4>
              <ul className="mt-[18px] flex flex-col gap-3 lg:mt-1.5 lg:gap-0">
                {names.map(([name, site]) => (
                  <li key={site} className="lg:flex lg:gap-2">
                    {name}
                    <span className="flex min-w-0 flex-1 max-lg:hidden">
                      <Printed character="." />
                    </span>
                    <a
                      href={`https://${site}`}
                      className={`block w-fit text-[16px] leading-7 ${MONO} ${LINK}`}
                    >
                      {site}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </ZineGrid>
      <div className="mt-14 overflow-hidden bg-[#141414] lg:mt-20">
        <ZineArt
          name="009-star"
          alt="A round pattern like a cobweb, white on black, from a magic lantern slide."
          size={[1180, 1049.5]}
          className="mx-auto max-w-[1180px] max-lg:-ml-[25%] max-lg:w-[150%]! max-lg:max-w-none"
        />
      </div>

      <ZineGrid className="mt-14 lg:mt-20">
        <h3 className={`lg:col-span-full ${BIG}`}>
          Does it lower <br className="lg:hidden" />
          the <br className="max-lg:hidden" />
          price of <br className="lg:hidden" />
          leaving for <br />
          our people <br className="lg:hidden" />
          or raise it?
        </h3>
        <Field label="Offer" className="mt-9 lg:col-span-8 lg:mt-11" />
        <Field
          label="Date"
          className="mt-5 lg:col-span-4 lg:col-start-9 lg:mt-11 lg:-ml-2"
        />
        <ul className="mt-9 grid grid-cols-[minmax(0,195fr)_minmax(0,155fr)] text-[length:calc(46.8*var(--px))] leading-[1.1] tracking-[-0.045em] lg:col-span-full lg:grid-cols-2 lg:gap-x-6 lg:text-[length:calc(92*var(--px))]">
          {["Lower", "Raise"].map((answer) => (
            <li
              key={answer}
              className="flex items-center gap-[calc(16*var(--px))] lg:gap-5"
            >
              <span
                aria-hidden="true"
                className="size-[calc(48*var(--px))] shrink-0 border border-[#141414] lg:size-24"
              />
              {answer}
            </li>
          ))}
        </ul>
        <div className={`mt-[26px] lg:mt-9 ${TWO}`}>
          <p>
            Foundations offer grants and the state offers legal structures such
            as the nonprofit and the co-op. Put each offer to this test. Before
            taking a grant, count the hours of reports it will cost and ask for
            money the group can spend as it chooses. When a funder will only pay
            a nonprofit, a fiscal sponsor can hold the money for you and charge
            a fee.{" "}
            <ZineLink number="003">
              003 Integrating New Members Without Dilution
            </ZineLink>{" "}
            explains what a sponsor controls and why neighbors’ names stay out
            of every report to a funder.
          </p>
          <p className="max-lg:indent-7">
            Test what you already rely on too. Firestorm’s rooftop solar still
            depended on the grid. When the grid failed after Hurricane Helene
            the panels went dark, so the co-op set out to add batteries.
          </p>
        </div>
      </ZineGrid>

      <div className={`mt-10 lg:mt-20 ${BAND}`}>
        <div className="relative mx-auto flex max-w-[1280px] flex-col lg:min-h-[1180px]">
          <ZineArt
            name="009-grass"
            alt="A stem of grass with its seed heads, white on black."
            size={[660, 1132.8]}
            className="max-lg:order-1 max-lg:-mt-[69px] max-lg:px-5 lg:absolute lg:top-0 lg:right-10 lg:w-[660px]! lg2:right-16"
          />
          <ZineGrid className="relative pt-9">
            <p className={`text-[16px] leading-5 lg:col-span-full ${SANS}`}>
              Item 06
            </p>
            <h2
              id="early-days"
              className="mt-3 text-[length:calc(101.4*var(--px))] leading-[0.86] tracking-[-0.045em] lg:col-span-full lg:text-[length:calc(190*var(--px))]"
            >
              Early <br className="lg:hidden" />
              days
            </h2>
          </ZineGrid>
          <ZineGrid className="relative order-2 pt-2 pb-9 lg:mt-auto lg:pb-12">
            <p className={`lg:col-span-4 lg:-mr-6 ${LEAD}`}>
              Default will not fall this year. <br className="max-lg2:hidden" />
              Lower one fee anyway. Alasdair <br className="max-lg2:hidden" />
              Gray reworked a line by Dennis <br className="max-lg2:hidden" />
              Lee into “Work as if you live in the{" "}
              <br className="max-lg2:hidden" />
              early days of a better nation.”
            </p>
          </ZineGrid>
        </div>
      </div>

      <Item number="Item 07" id="the-wall">
        The wall
      </Item>
      <ZineArt
        name="009-pencil"
        alt="A man in a straw hat sits at a table and holds a pencil, an old photograph."
        size={[1280, 557.7]}
        phone={[390, 254.9]}
        className="mt-3 lg:mt-[30px]"
      />
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          At your next meeting, tape up a big sheet of paper and draw a brick
          wall. A group with no meetings can draw the wall in the group chat,
          one brick per message.
        </p>
        <p className="mt-[26px] lg:col-span-9 lg:col-start-4 lg:mt-9 lg:max-w-[718px]">
          Write one exit fee in each brick, something that keeps your people in
          a bad job, a bad apartment or a bad app. Put a dollar figure on it
          where you can. Losing care counts too, such as rides to the clinic.
          Nobody has to use their own numbers. Beside each brick write what your
          group already does about that fee. Then pick a fee with nothing beside
          it and decide what the group will do about it over the next three
          months and who will do it.
        </p>
      </ZineGrid>
      <ZineGrid className="mt-12 lg:mt-[60px]">
        <h3 className={`lg:col-span-full ${H3}`}>
          The price of <br className="lg:hidden" />
          leaving, itemized
        </h3>
        <Field label="For" className="mt-7 lg:col-span-8" />
        <Field
          label="Date"
          className="mt-5 lg:col-span-4 lg:col-start-9 lg:mt-7 lg:-ml-2"
        />
        <h4 className={`mt-6 lg:col-span-full lg:mt-8 ${SUBHEAD}`}>
          One exit fee per brick
        </h4>
        <div
          className={`mt-[7px] pt-6 text-[16px] leading-7 lg:col-span-full ${MONO} ${RULE} [&_table]:block [&_tbody]:block [&_td]:relative [&_td]:h-[57px] [&_td]:border-b-2 lg:[&_td]:h-[59px] [&_td:first-child]:col-span-2 lg:[&_td:first-child]:col-span-1 [&_td:nth-child(2)]:before:absolute [&_td:nth-child(2)]:before:bottom-0 [&_td:nth-child(2)]:before:content-['$'] [&_th]:text-left [&_th]:font-normal [&_th:first-child]:col-span-2 lg:[&_th:first-child]:col-span-1 [&_thead]:block [&_tr]:grid [&_tr]:grid-cols-[134px_1fr] [&_tr]:gap-x-4 lg:[&_tr]:grid-cols-[460px_184px_1fr] lg:[&_tr]:gap-x-6`}
        >
          <WriteInTable
            columns={["Exit fee", "Dollars", "What we already do"]}
            rows={6}
          />
        </div>
        <div className="mt-9 flex flex-col gap-6 lg:col-span-6 lg:max-w-[564px]">
          <Field label="The fee we pick" />
          <Field label="What we will do" />
          <div className="grid grid-cols-[minmax(0,159fr)_minmax(0,171fr)] gap-x-5 lg:grid-cols-[270px_1fr] lg:gap-x-6">
            <Field label="By" />
            <Field label="Who" />
          </div>
          <Field label="Where the books are" />
          <Field label="Who can read them today" />
        </div>
        <div className="mt-8 lg:col-span-6 lg:mt-8">
          <h4 className={`pb-[7px] ${SUBHEAD}`}>
            Hours given last month, for the open books
          </h4>
          <ul className={`grid gap-x-6 gap-y-6 pt-5 lg:grid-cols-2 ${RULE}`}>
            {Array.from({ length: 8 }, (_, line) => (
              <li
                key={line}
                className="grid grid-cols-[minmax(0,199fr)_minmax(0,135fr)] gap-x-4 lg:grid-cols-[151px_1fr]"
              >
                <Field label="Job" />
                <Field label="Hours" />
              </li>
            ))}
          </ul>
        </div>
        <DrawnButton className={`mt-6 ${BUTTON}`}>Print</DrawnButton>
      </ZineGrid>

      <ZineGrid className="mt-[59px] lg:mt-[88px]">
        <p className={`lg:col-span-full ${BIG}`}>
          Take out one <br className="lg:hidden" /> brick{" "}
          <br className="max-lg:hidden" /> every <br className="lg:hidden" />{" "}
          three months <br /> and leaving <br className="lg:hidden" /> costs
          less <br className="max-lg:hidden" /> for <br className="lg:hidden" />{" "}
          the next <br className="lg:hidden" /> person.
        </p>
        <div className="mt-6 lg:col-span-6 lg:mt-[33px]">
          <p>
            <span className={`text-[19px] leading-[27px] font-medium ${SANS}`}>
              Our pact.
            </span>{" "}
            Write down the lines from Open books your group will keep, whether
            each goes in the bylaws or the Rule and the date you will read them
            again.
          </p>
          <div className="mt-6 [&_[aria-hidden]]:h-12 [&_[aria-hidden]]:border-b-2">
            <WriteInLines count={5} />
          </div>
          <DrawnButton className={`mt-6 max-lg:hidden ${BUTTON}`}>
            Print
          </DrawnButton>
        </div>
        <div className="mt-8 lg:col-span-6 lg:mt-[33px]">
          <h3 className={SUBHEAD}>Groups within a bus ride.</h3>
          <div
            className={`mt-2 text-[16px] leading-7 max-lg:-mr-2.5 ${MONO} [&_table]:w-full [&_table]:table-fixed [&_td]:h-14 [&_td]:border-b-2 [&_td]:border-[#141414] max-lg:[&_td]:border-r-[10px] max-lg:[&_td]:border-r-transparent lg:[&_td:not(:last-child)]:border-r-[10px] lg:[&_td:not(:last-child)]:border-r-transparent [&_th]:pr-2.5 [&_th]:text-left [&_th]:align-top [&_th]:font-normal lg:[&_th]:pr-6`}
          >
            <WriteInTable
              columns={["Group", "We can offer", "We will ask for"]}
              rows={4}
            />
          </div>
          <DrawnButton className={`mt-6 lg:hidden ${BUTTON}`}>
            Print
          </DrawnButton>
        </div>
      </ZineGrid>

      <div className="mt-[55px] bg-[#4f92c7] pt-6 pb-10 lg:mt-20 lg:pt-12 lg:pb-14">
        <Paper className="mx-[calc(10*var(--px))] max-w-[760px] px-[calc(14*var(--px))] pt-8 pb-[59px] sm:mx-auto lg:px-12 lg:pt-11 lg:pb-[82px] lg:text-[23.9px]">
          <div className="leading-[1.1]">
            <Printed character="=" />
          </div>
          <h3 className="mt-2.5 text-[25.5px] leading-[1.1] font-bold lg:mt-3 lg:text-[40.6px]">
            WHAT LOWERS
            <br />
            THE PRICE OF LEAVING
          </h3>
          <table className="mt-3">
            <caption className="sr-only">{LOWERED_ALT}</caption>
            <colgroup>
              <col />
              <col className="w-[5.6em]" />
            </colgroup>
            <thead>
              <PrintedRow character="-" />
              <tr>
                <th scope="col" className="whitespace-nowrap">
                  <span className="flex gap-[0.6em]">
                    EXIT FEES WITH A GROUP
                    <span className="-mr-[0.8em] flex min-w-0 flex-1">
                      <Printed character="." />
                    </span>
                  </span>
                </th>
                <th scope="col" className="text-right!">
                  EXAMPLE
                </th>
              </tr>
            </thead>
            <tbody>
              <PrintedRow character="-" />
              <tr>
                <td colSpan={2}>Untick what your group does not have yet.</td>
              </tr>
              <PrintedRow character="-" />
              {LOWERED.map(([fee, amount, help]) => (
                <tr key={fee} className="align-top">
                  <th
                    scope="row"
                    className="pt-[3px]! pb-[11px]! lg:pt-0! lg:pb-1.5!"
                  >
                    <span className="flex items-center gap-[calc(13*var(--px))] text-[length:calc(14*var(--px))] leading-[25px] whitespace-nowrap lg:gap-[18px] lg:text-[1em] lg:leading-[37px]">
                      <span
                        aria-hidden="true"
                        className="size-7 shrink-0 border-2 border-[#141414] bg-[#141414] bg-clip-content p-1"
                      />
                      {fee}
                    </span>
                    <span className="-mr-[calc(84*var(--px))] block text-right text-[length:calc(18*var(--px))] leading-[1.3] font-bold text-[#4f92c7] italic lg:-mr-[133.8px] lg:text-[27.5px] lg:leading-[35.7px]">
                      {help}
                    </span>
                  </th>
                  <td className="text-right text-[length:calc(18*var(--px))] leading-[25px] font-bold text-[#4f92c7] italic lg:text-[27.5px] lg:leading-[37px]">
                    {amount}
                  </td>
                </tr>
              ))}
              <PrintedRow character="-" />
              <tr>
                <th scope="row" className="whitespace-nowrap">
                  <span className="flex gap-[0.6em]">
                    TOTAL WITHOUT A GROUP
                    <span className="-mr-[0.8em] flex min-w-0 flex-1">
                      <Printed character="." />
                    </span>
                  </span>
                </th>
                <td className="relative text-right before:absolute before:top-[0.45em] before:-right-1.5 before:h-1 before:w-[calc(100cqw-36px)] before:bg-[#4f92c7] lg:before:right-[-0.25em] lg:before:w-[676px]">
                  <del className="no-underline">$13,640</del>
                </td>
              </tr>
              <tr className="align-top">
                <th
                  scope="row"
                  className="pt-[9px]! font-bold! whitespace-nowrap lg:pt-[50px]!"
                >
                  TOTAL WITH A GROUP
                </th>
                <td className="pt-[38px]! lg:pt-[30px]!">
                  <span className="flex justify-end pr-6 text-[41.3px] leading-[1.1] font-bold text-[#4f92c7] italic lg:pr-11 lg:text-[72px]">
                    <span className="relative shrink-0">
                      $2,980
                      <svg
                        aria-hidden="true"
                        viewBox="-4 -4 322 116"
                        className="absolute top-[-0.22em] left-[-0.45em] w-[4.47em] fill-none stroke-[#4f92c7] stroke-[6.2]"
                        strokeLinecap="round"
                      >
                        <path d="M293.3 18.7C237.8.4 141.6-2.9 74.5 2.1 13.2 7.1-1.4 28.8.1 57.2c1.5 35 74.4 51.7 170.7 50.1C267 105.6 315.1 85.6 313.7 52.2 312.2 22.2 258.3 5.4 185.3 3.8" />
                      </svg>
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </Paper>
      </div>

      <ZineGrid className="mt-14 lg:mt-20 lg:items-start">
        <ZineArt
          name="009-walkbig"
          alt="The man with the satchel and the cane, much larger, walks off."
          size={[590, 897.5]}
          className="max-lg:-ml-5 max-lg:w-[calc(100%+2.5rem)]! lg:col-span-6 lg:-ml-10 lg:w-[calc(590*var(--px))]! lg2:-ml-16"
        />
        <div className="mt-6 lg:col-span-6 lg:col-start-7 lg:mt-[216px] lg:-ml-[26px]">
          <p className="text-[length:calc(41.3*var(--px))] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(68*var(--px))]">
            Retype this zine with your group’s name beside ours, then hand it to
            the group down the road and ask what they have too much of.
          </p>
          <p className={`mt-8 ${LEAD}`}>
            Write your Rule at{" "}
            <a href="https://communityrule.info" className={LINK}>
              communityrule.info
            </a>
            .
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-[47px] text-[18px] leading-[25px]">
        <div
          className={`grid gap-x-6 gap-y-8 pt-8 lg:col-span-full lg:grid-cols-3 [&_li:not(:last-child)]:mb-0 ${RULE}`}
        >
          <div>
            <h3 className={SUBHEAD}>Read.</h3>
            <ul className="mt-2">
              <li>Cory Doctorow, Walkaway. 2017.</li>
              <li>Cory Doctorow, Enshittification. 2025.</li>
              <li>Leah Lakshmi Piepzna-Samarasinha, Care Work. 2018.</li>
              <li>Dean Spade, Mutual Aid. 2020.</li>
            </ul>
            <div className="mt-8">
              <AlsoInAnthology
                number="009"
                headingClassName={SUBHEAD}
                listClassName="mt-2"
              />
            </div>
          </div>
          <div>
            <h3 className={SUBHEAD}>Sources.</h3>
            <ul className="mt-2">
              <li>Towards Justice, Scally v. PetSmart filing, 28 July 2022.</li>
              <li>
                Colorado attorney general, the PetSmart training debt suit and
                settlement, 29 July and 13 November 2025.
              </li>
              <li>
                History.com and USDA Food and Nutrition Service, the Panther
                breakfasts, the Hoover memo and the School Breakfast Program.
              </li>
              <li>APA, Plywood in Retrospect, Olympia Veneer.</li>
              <li>Equal Exchange, bylaws on a sale of the co-op.</li>
              <li>The Nation, New Era Windows, 9 May 2013.</li>
              <li>
                Solar Power World, Firestorm Books microgrid and its meetings
                after Helene, 11 June 2026.
              </li>
              <li>
                The receipt on the cover is an example. Only its training line
                comes from a real bill.
              </li>
              <li>Laws checked in December 2026. This is not legal advice.</li>
            </ul>
          </div>
          <div>
            <h3 className={SUBHEAD}>Colophon.</h3>
            <div className="mt-2">
              <p>CommunityRule Anthology 009</p>
              <p>The Price of Leaving</p>
              <p>By prefigure.coop. 2027</p>
              <p>Set in STIX Two Text, Hanken Grotesk and Courier Prime.</p>
              <p>
                Pictures from the Smithsonian’s open access collections. The
                walkers are by Eadweard Muybridge, about 1885.
              </p>
              <p>
                Free for anyone to copy, retype and translate. Licensed under CC
                BY-SA 4.0.
              </p>
            </div>
          </div>
        </div>
      </ZineGrid>
    </ZinePage>
  );
}
