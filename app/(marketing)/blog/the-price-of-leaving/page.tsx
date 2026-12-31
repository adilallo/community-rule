import type { ReactNode } from "react";
import { courierPrime } from "../../../fonts/courier-prime/courierPrime";
import { hankenGrotesk } from "../../../fonts/hanken-grotesk/hankenGrotesk";
import { stixTwoTextRegular } from "../../../fonts/stix-two-text/stixTwoTextRegular";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import KeptBox from "../_components/KeptBox";
import PrintPart from "../_components/PrintPart";
import { TypedBox } from "../_components/TypedField";
import TypedTable from "../_components/TypedTable";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import { FeeReceipt, FeeReceiptButtons } from "./_components/FeeReceipt";
import Ledger from "./_components/Ledger";
import LowerOrRaise from "./_components/LowerOrRaise";
import { LoweredReceipt } from "./_components/LoweredReceipt";
import { GroupsTable, PactLines } from "./_components/Pact";
import { Printed } from "./_components/Printed";

export const metadata = zineMetadata("009");

const SANS = "font-[family-name:var(--font-hanken)]";
const MONO = "font-[family-name:var(--font-courier)]";
const H2 =
  "text-center text-balance text-[length:min(18.8cqw,84px)] leading-[0.98] tracking-[-0.045em] md:text-[length:min(15.5cqw,190px)] lg:text-[length:calc(190*var(--px))] max-md:large-text:text-[9.4cqw] md:large-text:text-[8cqw] lg:large-text:text-[length:calc(110*var(--px))]";
const H3 =
  "text-balance text-[length:min(9.6cqw,64px)] leading-[0.98] tracking-[-0.045em] lg:text-[length:calc(64*var(--px))] max-md:large-text:text-[length:min(7.5cqw,40px)]";
const BIG =
  "text-balance text-[length:min(15.2cqw,132px)] leading-[0.93] tracking-[-0.045em] md:text-[length:min(12cqw,132px)] lg:text-[length:calc(132*var(--px))] max-lg:large-text:text-[length:min(10cqw,80px)] max-lg:large-text:leading-none lg:large-text:text-[length:calc(80*var(--px))]";
const HEAD = "text-[34px] leading-9 tracking-[-0.035em] large-text:text-[26px]";
const SUBHEAD =
  "text-[32px] leading-[34px] tracking-[-0.034em] large-text:text-[24px] max-md:large-text:text-[20px]";
const TOTAL =
  "text-[32px] leading-[1.1] tracking-[-0.04em] md:text-[length:min(8.4cqw,54px)] lg:text-[length:calc(54*var(--px))]";
const LEAD = `text-[22px] leading-[27px] tracking-[-0.018em] text-pretty md:text-[27px] md:leading-[33px] max-md:large-text:text-[20px] ${SANS}`;
const MEDIUM = `text-[18px] leading-6 font-medium tracking-[-0.011em] ${SANS}`;
const SMALL = `text-[16px] leading-[21px] ${MONO}`;
const WRITING = "px-0.5 pt-2.5 pb-2 leading-6";
const RULE = "border-t border-[#141414]";
const TWO =
  "mt-[26px] md:mt-9 md:grid md:grid-cols-2 md:gap-x-6 lg:col-span-9 lg:col-start-4";
/** A picture right under the title of its part. */
const PICTURE = "mt-[min(3cqw,13px)] md:mt-[2.48cqw] lg:mt-[30px]";
const BAND = "bg-[#141414] text-[#fbf5e6]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";
const BUTTON = `h-[46px] bg-[#141414] px-5 pt-0.5 text-[18px] leading-[44px] font-bold text-[#fbf5e6] -outline-offset-4! hover:bg-[#2f6396] large-text:h-auto large-text:py-2 large-text:leading-[1.3] ${MONO}`;

const PART = "zine-009";

const LOWERED_ALT =
  "The same fees for a worker with a group. Beside each is what is left to pay and under it, written by hand in blue, is what lowers it. The total without a group, {without}, is struck out in blue. The total with a group, {with}, is circled. Untick a line to see the full fee.";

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
    line: "A mutual aid group meets a need outside the market. A worker co-op puts its workers in charge of the business.",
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
  children,
}: {
  number: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <ZineGrid className="mt-14 md:mt-16 lg:mt-20">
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
  lock: "max-md:w-[81px]! max-md:[&>img]:aspect-[3/4] max-md:[&>img]:object-cover",
  allen:
    "max-[375px]:-mb-[5px] max-md:w-[84px]! max-md:[&>img]:aspect-[7/9] max-md:[&>img]:object-cover",
  cable:
    "max-md:w-[81px]! max-md:[&>img]:aspect-[3/4] max-md:[&>img]:object-cover",
  grass: "max-md:w-[63px]!",
  meet: "max-md:[&>img]:h-28 max-md:[&>img]:object-contain",
  register: "max-md:[&>img]:h-28 max-md:[&>img]:object-cover",
  pencil:
    "max-md:[&>img]:h-28 max-md:[&>img]:object-contain md:max-lg:max-w-[257px]! md:max-lg:[&>img]:aspect-[257/112] md:max-lg:[&>img]:object-cover",
};

function Paper({
  id,
  className,
  children,
}: {
  id: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={`relative bg-[#fbf5e6] text-[length:max(15px,calc((100cqw-48px)/27.8))] leading-[1.35] before:absolute before:inset-x-0 before:-top-px before:h-[13px] before:bg-[conic-gradient(from_-31.6deg_at_50%_100%,#4f92c7_63.2deg,transparent_0)] before:bg-[length:16.15px_13px] after:absolute after:inset-x-0 after:-bottom-px after:h-[13px] after:bg-[conic-gradient(from_148.4deg_at_50%_0,#4f92c7_63.2deg,transparent_0)] after:bg-[length:16.15px_13px] [&_table]:w-full [&_table]:table-fixed [&_td]:p-0 [&_th]:p-0 [&_th]:text-left [&_th]:font-normal max-md:large-text:text-[13px] md:max-lg:large-text:text-[17px] ${MONO} ${className}`}
    >
      {children}
    </div>
  );
}

function Terms({ items, start }: { items: string[]; start: number }) {
  return (
    <ol start={start} className="mt-2.5">
      {items.map((item, index) => (
        <li key={item} className={`flex gap-5 pt-2 pb-2.5 ${RULE}`}>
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

/** A label with a line to write on beside it. */
function Field({
  name,
  label,
  className = "",
}: {
  name: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`flex gap-3 text-[16px] large-text:block ${MONO} ${className}`}
    >
      <label htmlFor={name} className="shrink-0 pt-3 leading-8">
        {label}
      </label>
      <TypedBox
        part={PART}
        name={name}
        id={name}
        className="min-h-11 flex-1 border-b-2"
        textClassName={WRITING}
      />
    </div>
  );
}

/** A label with a line to write on under it. */
function StackedField({ name, label }: { name: string; label: string }) {
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <TypedBox
        part={PART}
        name={name}
        id={name}
        className="min-h-11 border-b-2"
        textClassName={WRITING}
      />
    </div>
  );
}

export default function ThePriceOfLeaving() {
  return (
    <ZinePage
      number="009"
      className={`text-[18px] leading-[25px] font-[family-name:var(--font-stix)] text-[#141414] max-lg:text-pretty md:text-[19px] md:leading-[27px] large-text:wrap-break-word large-text:[--spacing:4px] ${stixTwoTextRegular.variable} ${hankenGrotesk.variable} ${courierPrime.variable}`}
    >
      <div className="isolate mx-auto max-w-[1280px] lg:grid lg:grid-cols-[minmax(0,758fr)_minmax(0,522fr)] lg:large-text:block">
        <div className="relative bg-[#4f92c7] px-2.5 pt-6 pb-6 before:absolute before:inset-y-0 before:right-0 before:-z-10 before:w-screen before:bg-[#4f92c7] md:px-8 md:pt-12 md:pb-8 lg:py-12 lg:pr-8 lg:pl-[calc(64*var(--px))]">
          <Paper
            id="fee-receipt"
            className="px-3.5 pt-8 pb-8 md:px-9 md:py-11 md:text-[length:calc((100cqw-136px)/27.8)] lg:px-[calc(36*var(--px))] lg:pt-[calc(44*var(--px))] lg:pb-[calc(118*var(--px))] lg:text-[length:calc(21.2*var(--px))]"
          >
            <p className="text-center font-bold tracking-[0.6em]">DEFAULT</p>
            <p className="text-center">what runs when nobody chooses</p>
            <div className="leading-[1.1]">
              <Printed character="=" />
            </div>
            <h1 className="mt-[0.16em] mb-[0.1em] text-[length:calc((100cqw-48px)/6.02)] leading-[0.92] font-bold whitespace-nowrap uppercase md:text-[length:calc((100cqw-136px)/6.02)] md:leading-[0.9] lg:mb-0 lg:text-[length:calc(98*var(--px))] max-md:large-text:text-[length:calc((100cqw-48px)/12.1)] md:max-lg:large-text:text-[length:calc((100cqw-136px)/12.1)] lg:large-text:text-[length:calc(88*var(--px))]">
              The Price <br />
              of Leaving
            </h1>
            <p className="text-[length:max(18px,1em)] font-bold lg:mt-2.5 lg:text-[1em]">
              Capitalism holds people by making it cost too much to leave.
            </p>
            <FeeReceipt />
            <p className="mt-1.5 md:mt-[9px] lg:mt-2">
              Fees run highest for whoever has the least.
            </p>
          </Paper>
        </div>

        <div className="flex flex-col px-5 pb-8 md:px-8 md:pt-8 md:pb-10 lg:pt-10 lg:pr-[calc(64*var(--px))] lg:pb-12 lg:large-text:pl-[calc(64*var(--px))]">
          <FeeReceiptButtons
            target="fee-receipt"
            className="flex flex-wrap gap-2.5 max-md:-mx-5 max-md:bg-[#4f92c7] max-md:px-5 max-md:pb-2.5 min-[375px]:max-md:pb-5 md:order-last md:mt-14 md:gap-3 lg:mt-13"
            buttonClassName={`max-md:px-3.5 ${BUTTON}`}
            addLabel="Add a line"
            clearLabel="Clear"
          >
            Print
          </FeeReceiptButtons>
          <nav aria-label="Contents" className="max-md:mt-7">
            <ul className="grid grid-cols-2 gap-x-3.5 gap-y-5 max-lg:text-wrap min-[375px]:max-md:[&>li:nth-child(n+5)]:min-h-[246px] max-[375px]:[&>li]:min-h-[276px] max-[375px]:[&>li:is(:nth-child(5),:nth-child(6))]:min-h-[284px] md:gap-x-6 md:max-lg:[&>li:is(:nth-child(5),:nth-child(6))]:min-h-[234px] lg:max-lg2:grid-cols-1 max-md:large-text:grid-cols-1 max-md:large-text:[&>li]:min-h-0!">
              {CONTENTS.map(({ href, title, line, art, beside }) => (
                <li
                  key={href}
                  className={`relative min-h-[238px] pt-1.5 md:min-h-[226px] md:pt-2 lg:max-lg2:min-h-0 ${RULE}`}
                >
                  <a
                    href={href}
                    className="text-[26px] leading-[31px] tracking-[-0.045em] min-[375px]:text-[28px] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 md:text-[35px] md:leading-[38px]"
                  >
                    {title}
                  </a>
                  <div
                    className={`mt-1.5 flex flex-col gap-2.5 ${beside ? "md:flex-row" : "md:max-lg:gap-2 lg:max-lg2:flex-row"}`}
                  >
                    <p
                      className={`text-[14px] leading-[17px] md:text-[15px] md:leading-[19px] ${beside ? "md:min-w-0 md:flex-1" : "lg:max-lg2:flex-1"} ${MONO}`}
                    >
                      {line}
                    </p>
                    <ZineArt
                      name={`009-small-${art}`}
                      alt=""
                      size={beside ? [88, 150] : [201, 112]}
                      className={`${beside ? "md:max-w-[88px] lg:max-lg2:max-w-14" : "md:max-w-[201px] lg:max-lg2:max-w-24"} ${SMALL_ART[art]}`}
                      first
                    />
                  </div>
                </li>
              ))}
              <li className={`min-h-[238px] pt-2 md:min-h-0 ${RULE}`}>
                <ZineArt
                  name="009-clock"
                  alt="A workplace time clock in a wooden case. A big wheel of numbered holes goes round the clock face, one hole for each worker."
                  size={[201, 189]}
                  className="md:max-lg:max-w-[210px]"
                  first
                />
              </li>
            </ul>
          </nav>
          <p className={`mt-7 md:mt-8 lg:mt-auto ${SMALL}`}>
            By prefigure.coop
            <br />
            CommunityRule Anthology 009
          </p>
        </div>
      </div>

      <Item number="Item 01" id="the-price">
        The price
      </Item>
      <ZineArt
        name="009-turn"
        alt="Eight old photographs of the same man in a straw hat. He walks along a boardwalk with a cane and a satchel, turns round and leaves."
        size={[1280, 412.4]}
        phone={[390, 126]}
        className={PICTURE}
      />
      <ZineGrid className="mt-[6.3cqw] md:mt-[3.8cqw] lg:mt-[46px]">
        <p
          className={`text-[length:12.6cqw] leading-none tracking-[-0.05em] text-balance md:text-[length:min(7.6cqw,92px)] lg:col-span-full lg:text-[length:calc(92*var(--px))] ${SANS}`}
        >
          What would it cost you to <br className="max-lg:hidden" />
          quit your job this month?
        </p>
        <div className={`${TWO} mt-[7.56cqw]! md:mt-9! lg:mt-[55px]!`}>
          <p>
            Some employers put the answer in writing. BreAnn Scally quit
            grooming dogs at a PetSmart in California and a collection agency
            billed her $5,500 for training and tools. Her contract forgave the
            whole debt only if she stayed two years. She sued PetSmart in July
            2022.
          </p>
          <p className="max-md:indent-7">
            Most exit fees never arrive as a bill. A job keeps you with its
            health insurance, and an apartment keeps you because moving can cost
            two months of rent. Your people are on the app, so you stay on it
            too. The fees run highest for whoever has the least, since a worker
            with no savings cannot miss a paycheck to look for a better job.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-14">
        <div className={`relative pt-[18px] lg:col-span-full ${RULE}`}>
          <p
            className={`text-[length:19cqw] leading-none tracking-[-0.06em] md:text-[length:min(17cqw,216px)] lg:text-[length:calc(216*var(--px))] max-lg:large-text:text-[10cqw] lg:large-text:text-[length:calc(120*var(--px))] ${SANS}`}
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
            <ins className="block text-right text-[#4f92c7] no-underline max-[375px]:mr-[0.07em] md:max-lg:mr-[0.065em]">
              $0.00
            </ins>
          </p>
          <p
            className={`mt-2 md:absolute md:bottom-[22px] md:mt-0 large-text:static large-text:mt-2 ${SMALL}`}
          >
            What Colorado won in 2025.
          </p>
        </div>
        <div className={TWO}>
          <p>
            We borrow a word from Cory Doctorow’s novel Walkaway, where the
            people who leave the old economy call it default, as in a default
            setting, the one that runs when nobody chooses.
          </p>
          <p className="max-md:indent-7">
            The fees here are mostly for leaving a job or a home. Leaving a
            group comes up briefly in{" "}
            <ZineLink number="005">005 The Smallest Room</ZineLink> and leaving
            an app in{" "}
            <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink>
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-[57px] md:mt-18 md:max-lg:grid-cols-[7fr_5fr] md:max-lg:gap-x-6">
        <div className="border-[#141414] md:border-t md:pt-3.5 lg:col-span-7">
          <h3 className={`md:max-lg:-mr-2 md:max-lg:text-wrap ${LEAD}`}>
            Four things that once held tech companies back, from Doctorow’s
            Enshittification
          </h3>
          <p className={`mt-5 ${SMALL}`}>
            What held them back
            <br />
            What happened to it
          </p>
          <dl className="mt-2">
            {HELD_BACK.map(([thing, fate]) => (
              <div key={thing} className={`pt-2 pb-[30px] md:pb-3.5 ${RULE}`}>
                <dt className="text-[34px] leading-none tracking-[-0.04em] md:text-[42px] max-md:large-text:text-[26px]">
                  {thing}
                </dt>
                <dd className={`mt-1 ${SMALL}`}>{fate}</dd>
              </div>
            ))}
          </dl>
          <p className={`pt-3 max-md:-mt-4 ${MEDIUM} ${RULE}`}>
            A group can help rebuild the last two by choosing tools that let it
            leave and backing workers who say no.
          </p>
        </div>
        <div className="border-[#141414] max-md:order-first max-md:mb-[11px] max-lg:border-t max-lg:pt-3.5 md:max-lg:-ml-6 md:max-lg:flex md:max-lg:items-center md:max-lg:pl-6 lg:col-span-4 lg:col-start-9 lg:mt-[15px] lg:-ml-9 lg:w-[423px]">
          <ZineArt
            name="009-lock"
            alt=""
            size={[423, 562]}
            className="mx-auto max-md:w-[60%]! md:max-lg:w-[90%]!"
          />
        </div>
      </ZineGrid>

      <div className={`mt-[54px] md:mt-16 lg:mt-[85px] ${BAND}`}>
        <ZineGrid className="pt-6 pb-12 md:max-lg:grid-cols-2 md:max-lg:items-center md:max-lg:gap-x-12 md:max-lg:py-10 lg:items-start lg:pt-[43px] lg:pb-[46px]">
          <ZineArt
            name="009-cage"
            alt="A birdcage built like a church, with bars for walls and two clocks in the tower."
            size={[543, 698]}
            className="max-md:-ml-1.5 max-md:w-[calc(100%+10px)]! lg:col-span-6"
          />
          <div className="mt-6 md:mt-0 lg:col-span-6 lg:col-start-7 lg:mt-[129px] lg:pl-3">
            <h3 className="text-[length:min(10.4cqw,74px)] leading-[0.98] tracking-[-0.045em] text-balance lg:text-[length:calc(74*var(--px))] md:max-lg:large-text:text-[40px]">
              Default is a wall of <br className="max-lg:hidden" />
              exit fees and each <br className="max-lg:hidden" />
              fee is one brick.
            </h3>
            <p className="mt-[26px] md:mt-9">
              Most of those fees are numbers someone set. They can come down. In
              November 2025, after Colorado’s attorney general sued, PetSmart
              agreed to stop collecting training debts like Scally’s from
              workers in Colorado. PetSmart admitted no wrongdoing. A full
              community fridge makes losing a job cost less. A strike fund
              covers part of the pay lost on strike, which is what lets a worker
              argue with the boss and still pay the rent. A tenant with the
              money to move can risk organizing where they are.
            </p>
          </div>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-12 md:mt-16 lg:mt-20">
        <p className={`lg:col-span-full ${BIG}`}>
          A group can lower <br className="max-lg:hidden" />
          the price of leaving.
        </p>
      </ZineGrid>

      <Item number="Item 02" id="already-out">
        Already out
      </Item>
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          A mutual aid group and a worker co-op are already ways out of default.
          A mutual aid group meets a need outside the market. A worker co-op
          puts its workers in charge of the business.
        </p>
      </ZineGrid>
      <ZineGrid className="mt-8">
        <div className="flex items-end gap-2 max-lg:[&>*]:min-w-0 max-lg:[&>*]:flex-4 md:gap-6 md:px-[6%] lg:col-span-full lg:pr-[68px] lg:pl-[69px]">
          <ZineArt
            name="009-allen"
            alt="Portrait of Richard Allen, an old print."
            size={[351, 451]}
          />
          <ZineArt
            name="009-box"
            alt="A small studded trunk, the money box of Bishop Richard Allen."
            size={[263, 183]}
            className="max-w-[263px] max-md:mb-2 max-lg:flex-3! md:max-lg:mb-3"
          />
          <ZineArt
            name="009-jones"
            alt="Silhouette of Absalom Jones from a jug, lettered Rev. Absalom Jones of the African Church Philada."
            size={[351, 402]}
          />
        </div>
        <div className={TWO}>
          <p>
            Richard Allen and Absalom Jones started the Free African Society in
            Philadelphia in 1787. Each member paid a shilling a month, and the
            society helped sick and needy members and their widows. Disabled
            organizers today build what Leah Lakshmi Piepzna-Samarasinha calls
            care webs, where friends share the work of care instead of waiting
            on an agency.
          </p>
          <p className="max-md:indent-7">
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
        className="mt-9 md:mt-12"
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
      <div
        className={`mt-14 py-10 md:mt-16 md:max-lg:pb-[45px] lg:mt-20 ${BAND}`}
      >
        <ZineGrid>
          <h3 className={`lg:col-span-full ${H3}`}>
            Plan for the government to fight your{" "}
            <br className="max-lg:hidden" />
            program and later to expand its own.
          </h3>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-9 md:mt-8">
        <p
          className={`text-[22px] leading-7 font-medium tracking-[-0.009em] lg:col-span-full ${SANS}`}
        >
          If the government fights you.
        </p>
        <ul className="mt-4 grid gap-x-6 gap-y-11 max-lg:text-wrap md:max-lg:mt-5 md:grid-cols-2 lg:col-span-full">
          {PLANS.map((plan, index) => (
            <li key={plan} className="flex flex-col">
              <label className="mb-[18px] flex cursor-pointer gap-4 text-[21px] leading-[26px] md:text-[24px] md:leading-[29px]">
                <KeptBox
                  part={PART}
                  name={`plan-${index}`}
                  className="size-7 shrink-0 border-2 border-[#141414] bg-clip-content p-[5px] checked:bg-[#141414]"
                />
                {plan}
              </label>
              <div
                className={`mt-auto grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)] gap-x-4 pl-11 max-[375px]:grid-cols-[minmax(0,1fr)_116px] text-[16px] leading-5 md:gap-x-6 lg2:grid-cols-[283px_minmax(0,1fr)] large-text:grid-cols-1 max-md:large-text:pl-0 ${MONO}`}
              >
                <StackedField name={`plan-${index}-role`} label="Role" />
                <StackedField
                  name={`plan-${index}-checked`}
                  label="Last checked"
                />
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
        className={PICTURE}
      />
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          A worker co-op and a mutual aid group each have what the other lacks,
          so each can carry part of the other’s load and neither sends a bill.
          Network engineers call that peering, after two networks that carry
          each other’s traffic for free.
        </p>
        <div className={`[&_p+p]:indent-7 ${TWO}`}>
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
          <div className="max-md:indent-7">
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

      <ZineGrid id="peering-agreement" className="mt-18">
        <div className={`pt-3.5 lg:col-span-full ${RULE}`}>
          <div className="gap-6 md:flex md:justify-between md:large-text:block">
            <h3 className="text-[length:min(11cqw,88px)] leading-[0.98] tracking-[-0.045em] text-balance lg:text-[length:calc(88*var(--px))] max-lg:large-text:text-[length:min(8.5cqw,60px)]">
              Peering agreement
            </h3>
            <p
              className={`mt-4 shrink-0 md:mt-2.5 md:text-right md:max-lg:w-[269px] md:large-text:w-auto md:large-text:text-left ${SMALL}`}
            >
              Invoice Nº 009-03
              <br />
              Written while both sides are still friendly.
            </p>
          </div>
          <div className="mt-3.5 grid gap-x-6 md:mt-9 md:grid-cols-2 md:items-start">
            <div className="pt-4">
              <h4 className={HEAD}>From the co-op</h4>
              <Terms items={FROM_THE_CO_OP} start={1} />
            </div>
            <div className="mt-[22px] bg-[#4f92c7] px-5 pt-4 pb-3 max-md:-mx-5 md:mt-0 md:max-lg:pb-2.5">
              <h4 className={HEAD}>From the group</h4>
              <Terms items={FROM_THE_GROUP} start={6} />
            </div>
          </div>
          <p
            className={`mt-[19px] flex flex-wrap justify-between gap-x-6 pt-3 md:mt-[27px] md:border-b md:pb-4 ${TOTAL} ${RULE}`}
          >
            <span>Total due from both sides. </span>
            <span>No charge.</span>
          </p>
        </div>
        <p className="mt-[43px] md:mt-9 lg:col-span-9 lg:col-start-4 lg:max-w-[718px]">
          Costs carried and not billed. The co-op carries the lease, the risk
          its insurance covers and the coordinator’s wages, which it pays as the
          employer even though the group sets the work. Write down who the
          coordinator goes to with a problem and when the coordinator can apply
          to join the co-op. The group gives up some freedom to improvise and
          follows the co-op’s rules for its keys.
        </p>
        <div className="mt-6 grid gap-x-6 gap-y-8 md:mt-8 lg:col-span-full lg:grid-cols-2">
          {["co-op", "group"].map((side) => (
            <div key={side}>
              <Field name={`signed-${side}`} label={`Signed for the ${side}`} />
              <Field
                name={`signed-${side}-date`}
                label="Date"
                className="mt-2 md:mt-6"
              />
            </div>
          ))}
        </div>
        <PrintPart
          target="peering-agreement"
          className={`mt-6 w-fit lg:col-span-full ${BUTTON}`}
        >
          Print
        </PrintPart>
      </ZineGrid>
      <ZineGrid>
        <p className="mt-14 -ml-[3px] md:max-lg:mt-16 text-[length:min(23cqw,298px)] leading-[0.8] tracking-[-0.045em] whitespace-nowrap lg:col-span-full lg:mt-20 lg:-ml-2 lg:text-[length:21.6cqw] lg2:text-[length:calc(294.4*var(--px))] max-lg:large-text:text-[length:min(11.5cqw,149px)] lg:large-text:text-[length:10.8cqw] lg2:large-text:text-[length:calc(147*var(--px))]">
          No charge
        </p>
        <p
          className={`mt-[26px] md:mt-[43px] lg:col-span-full lg:mt-[67px] ${SMALL}`}
        >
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
      <ZineGrid
        className={`md:max-lg:grid-cols-[5fr_7fr] md:max-lg:gap-x-6 md:items-center ${PICTURE}`}
      >
        <ZineArt
          name="009-register"
          alt="An early model of a cash register with a paper tag in its drawer."
          size={[470, 305]}
          className="max-md:mx-auto max-md:w-[78%]! lg:col-span-5"
        />
        <p
          className={`mt-2 md:mt-0 lg:col-span-7 lg:col-start-6 lg:pl-1 ${LEAD}`}
        >
          Record here every dollar and every hour the group gives, and keep the
          sheet where any member can read it without asking anyone. Decisions go
          in the log from{" "}
          <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. No
          column on the sheet says who owes whom.
        </p>
        <Ledger
          columns={[
            { label: "Date" },
            { label: "Job or where it went" },
            { label: "Dollars", numeric: true },
            { label: "Hours", numeric: true },
          ]}
          className={`mt-10 text-[14px] leading-[18px] max-md:-mx-2 md:text-[17px] md:leading-9 md:max-lg:col-span-2 lg:col-span-full ${SANS} [&_table]:w-full [&_table]:table-fixed [&_tbody_tr:nth-child(odd)]:bg-[#4f92c7] [&_td]:p-0 [&_th]:text-left [&_th]:align-bottom [&_th]:font-normal max-md:[&_th]:pb-[7px] max-md:[&_th:first-child]:pl-2 md:[&_th]:pl-3 [&_th:first-child]:w-[22.7%] md:[&_th:first-child]:w-[25%] lg:[&_th:first-child]:w-[15.3%] [&_th:nth-child(3)]:w-[22.6%] md:[&_th:nth-child(3)]:w-[25%] lg:[&_th:nth-child(3)]:w-[15.3%] [&_th:nth-child(4)]:w-[17.6%] md:[&_th:nth-child(4)]:w-[19.7%] lg:[&_th:nth-child(4)]:w-[12%] max-md:large-text:[&_:is(td,th)]:block max-md:large-text:[&_:is(td,th)]:w-auto! max-md:large-text:[&_tr]:grid max-md:large-text:[&_tr]:grid-cols-2 max-md:large-text:[&_:is(table,thead,tbody)]:block`}
          buttonsClassName="mt-6 flex flex-wrap gap-3 md:max-lg:col-span-2 lg:col-span-full"
          buttonClassName={BUTTON}
          addLabel="Add a line"
          printLabel="Print"
        />
        <div
          className={`md:max-lg:col-span-2 [&_p+p]:indent-7 ${TWO} mt-[63px]!`}
        >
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
          <div className="max-md:indent-7">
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

      <ZineGrid className="mt-16 md:max-lg:grid-cols-2 md:max-lg:gap-x-6">
        <ZineArt
          name="009-lumber"
          alt="Two men cutting down a tree in the snow, an old print."
          size={[460, 605]}
          className="lg:col-span-5 lg:max-w-[460px]"
        />
        <div className={`mt-7 pt-2.5 md:mt-0 lg:col-span-4 ${RULE}`}>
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
              <div key={year} className="flex large-text:block">
                <dt
                  className={`w-[60px] shrink-0 text-[18px] leading-[21px] large-text:w-auto ${SANS}`}
                >
                  {year}
                </dt>
                <dd className={SMALL}>{event}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 -ml-[5px] text-[length:min(30cqw,196px)] leading-[0.9] md:max-lg:text-[length:min(27.5cqw,196px)] tracking-[-0.045em] lg:-ml-2 lg:text-[length:calc(196*var(--px))] max-lg:large-text:text-[length:min(14cqw,98px)] lg:large-text:text-[length:calc(98*var(--px))]">
            Sold
          </p>
        </div>
        <div
          className={`mt-7 pt-2.5 md:max-lg:col-span-2 lg:col-span-3 lg:mt-0 ${RULE}`}
        >
          <h3 className={HEAD}>Equal Exchange</h3>
          <p className={`mt-3 ${SMALL} lg:max-lg2:large-text:text-[14px]`}>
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
      <ZineGrid className="mt-18 md:max-lg:grid-cols-[7fr_5fr] md:max-lg:gap-x-12 md:items-start">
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
          className="max-md:order-first max-md:mb-7 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:ml-2"
        />
      </ZineGrid>
      <ZineGrid className="mt-14 lg:mt-12">
        <table className="lg:col-span-full [&_td]:block [&_td]:p-0 [&_th]:block [&_th]:p-0 [&_th]:text-left [&_th]:font-normal [&_tr]:grid [&_tr]:gap-x-4 md:[&_tr]:grid-cols-2 md:[&_tr]:gap-x-6">
          <thead>
            <tr className="grid-cols-2 text-[26px] leading-[30px] tracking-[-0.035em] md:text-[34px] md:leading-10 [&_th]:border-t [&_th]:pt-2.5 [&_th]:pb-3.5">
              <th scope="col">What you write</th>
              <th scope="col">What it costs</th>
            </tr>
          </thead>
          <tbody>
            {COSTS.map(([rule, cost]) => (
              <tr key={rule}>
                <th
                  scope="row"
                  className={`border-t pt-2! text-[19px] leading-[26px] font-medium! md:pt-3! md:pb-4! ${SANS}`}
                >
                  {rule}
                </th>
                <td className="pt-2! pb-2! md:border-t md:pt-3! md:pb-4!">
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
      <ZineGrid className={PICTURE}>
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
        <p className="mt-[26px] md:mt-9 lg:col-span-9 lg:col-start-4 lg:max-w-[718px]">
          New Era Windows exists because its workers twice refused to let their
          plant close, and the second time a loan fund for co-ops backed them.
          When Republic Windows and Doors shut its Chicago factory on a few
          days’ notice in December 2008, the workers occupied it for six days
          and won their back pay. Serious Energy bought the plant in 2009. In
          2012 it said the plant would close. This time the workers bought the
          machines with money from that fund, The Working World. “We decided to
          make a co-op because we were tired of our life being in someone else’s
          hands,” said Melvin “Ricky” Maclin, one of the worker-owners.
        </p>
      </ZineGrid>
      <ZineGrid className="relative mt-14 md:mt-18 md:max-lg:grid-cols-[9fr_3fr] md:max-lg:items-end md:max-lg:gap-x-6">
        <div className={`pt-3 md:max-lg:col-span-2 lg:col-span-full ${RULE}`}>
          <p
            className={`-ml-[5px] text-[length:43cqw] leading-[0.84] tracking-[-0.065em] md:text-[length:min(33cqw,400px)] lg:-ml-3 lg:text-[length:calc(400*var(--px))] max-md:large-text:text-[21cqw] md:large-text:text-[16cqw] lg:large-text:text-[length:calc(200*var(--px))] ${SANS}`}
          >
            1959
          </p>
        </div>
        <div className="mt-5 md:mt-[4cqw] lg:col-span-9 lg:mt-12">
          <p className={MEDIUM}>Mondragon, Basque Country.</p>
          <h3 className={`mt-2 ${H3}`}>The co-ops open their own bank</h3>
          <p className="mt-5 max-w-[620px]">
            The Mondragon co-ops opened their own bank in 1959 so it could lend
            to the co-ops that came after them. The United States has lenders
            and networks like that too.
          </p>
        </div>
        <ZineArt
          name="009-cable"
          alt="A cut piece of telephone cable that shows its layers, from the copper core out."
          size={[282, 376]}
          className="mt-3.5 max-md:mx-auto max-md:w-[46%]! md:mt-0 lg:absolute lg:right-10 lg:bottom-0 lg:w-[282px]! lg2:right-16"
        />
      </ZineGrid>
      <ZineGrid className="mt-14">
        <h3 className={`lg:col-span-full ${H3} leading-none!`}>Call.</h3>
        <div className="mt-[18px] grid gap-x-6 gap-y-7 md:grid-cols-2 lg:col-span-full large-text:grid-cols-1">
          {CALLS.map(({ purpose, names }) => (
            <div key={purpose} className={`pt-2.5 ${RULE}`}>
              <h4 className={`text-[18px] leading-[26px] font-medium ${SANS}`}>
                {purpose}
              </h4>
              <ul className="mt-[18px] flex flex-col gap-3 md:mt-3 md:gap-1.5 lg:mt-1.5 lg:gap-0">
                {names.map(([name, site]) => (
                  <li key={site} className="lg2:flex lg2:gap-2">
                    {name}
                    <span className="flex min-w-0 flex-1 max-lg2:hidden">
                      <Printed character="." />
                    </span>
                    <a
                      href={`https://${site}`}
                      className={`block w-fit text-[16px] leading-7 large-text:max-w-full max-[375px]:large-text:text-[12px] ${MONO} ${LINK}`}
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
      <div className="mt-14 overflow-hidden bg-[#141414] md:mt-16 lg:mt-20">
        <ZineArt
          name="009-star"
          alt="A round pattern like a cobweb, white on black, from a magic lantern slide."
          size={[1180, 1049.5]}
          className="mx-auto max-w-[1180px] max-md:-ml-[25%] max-md:w-[150%]! max-md:max-w-none"
        />
      </div>

      <ZineGrid className="mt-14 md:mt-16 lg:mt-20">
        <h3 id="lower-or-raise" className={`lg:col-span-full ${BIG}`}>
          Does it lower the <br className="max-lg:hidden" />
          price of leaving for <br className="max-lg:hidden" />
          our people or raise it?
        </h3>
        <div className="mt-6 grid gap-x-6 gap-y-2 md:mt-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:col-span-full lg:grid-cols-[minmax(0,760fr)_minmax(0,376fr)] lg:gap-x-4">
          <Field name="offer" label="Offer" />
          <Field name="offer-date" label="Date" />
        </div>
        <LowerOrRaise
          answers={["Lower", "Raise"]}
          labelId="lower-or-raise"
          className="mt-9 grid grid-cols-[minmax(0,195fr)_minmax(0,155fr)] text-[length:10cqw] leading-[1.1] tracking-[-0.045em] min-[375px]:text-[length:12cqw] md:grid-cols-2 md:gap-x-6 md:text-[length:min(11cqw,92px)] lg:col-span-full lg:text-[length:calc(92*var(--px))] large-text:grid-cols-1 large-text:gap-y-4"
        />
        <div className={TWO}>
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
          <p className="max-md:indent-7">
            Test what you already rely on too. Firestorm’s rooftop solar still
            depended on the grid. When the grid failed after Hurricane Helene
            the panels went dark, so the co-op set out to add batteries.
          </p>
        </div>
      </ZineGrid>

      <div className={`mt-10 md:mt-16 lg:mt-20 ${BAND}`}>
        <div className="relative mx-auto flex max-w-[1280px] flex-col md:min-h-[980px] lg:min-h-[1180px]">
          <ZineArt
            name="009-grass"
            alt="A stem of grass with its seed heads, white on black."
            size={[660, 1132.8]}
            className="max-md:order-1 max-md:-mt-[17.7cqw] max-md:px-5 md:absolute md:top-0 md:right-8 md:w-[480px]! lg:right-10 lg:w-[660px]! lg2:right-16 max-md:large-text:mt-0 md:large-text:static md:large-text:order-1 md:large-text:mx-auto"
          />
          <ZineGrid className="relative pt-9">
            <p className={`text-[16px] leading-5 lg:col-span-full ${SANS}`}>
              Item 06
            </p>
            <h2
              id="early-days"
              className="mt-3 text-[length:26cqw] leading-[0.86] tracking-[-0.045em] md:text-[length:min(15.5cqw,190px)] lg:col-span-full lg:text-[length:calc(190*var(--px))] max-md:large-text:text-[13cqw] md:large-text:text-[8cqw] lg:large-text:text-[length:calc(110*var(--px))]"
            >
              Early <br className="md:max-lg:hidden lg2:hidden" />
              days
            </h2>
          </ZineGrid>
          <ZineGrid className="relative order-2 pt-2 pb-9 md:mt-auto md:pb-12">
            <p
              className={`md:max-lg:max-w-[300px] lg:col-span-4 lg:-mr-6 md:large-text:max-w-none lg:large-text:col-span-9 ${LEAD}`}
            >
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
        tablet="wide"
        className={PICTURE}
      />
      <ZineGrid className="mt-9">
        <p className={`lg:col-span-9 lg:col-start-4 ${LEAD}`}>
          At your next meeting, tape up a big sheet of paper and draw a brick
          wall. A group with no meetings can draw the wall in the group chat,
          one brick per message.
        </p>
        <p className="mt-[26px] md:mt-9 lg:col-span-9 lg:col-start-4 lg:max-w-[718px]">
          Write one exit fee in each brick, something that keeps your people in
          a bad job, a bad apartment or a bad app. Put a dollar figure on it
          where you can. Losing care counts too, such as rides to the clinic.
          Nobody has to use their own numbers. Beside each brick write what your
          group already does about that fee. Then pick a fee with nothing beside
          it and decide what the group will do about it over the next three
          months and who will do it.
        </p>
      </ZineGrid>
      <ZineGrid id="itemized" className="mt-12 md:mt-14 lg:mt-[60px]">
        <h3 className={`lg:col-span-full ${H3}`}>
          The price of leaving, itemized
        </h3>
        <div className="mt-4 grid gap-x-6 gap-y-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:col-span-full lg:grid-cols-[minmax(0,760fr)_minmax(0,376fr)] lg:gap-x-4">
          <Field name="itemized-for" label="For" />
          <Field name="itemized-date" label="Date" />
        </div>
        <h4 className={`mt-6 md:mt-8 lg:col-span-full ${SUBHEAD}`}>
          One exit fee per brick
        </h4>
        <div
          className={`mt-2 pt-6 text-[16px] leading-7 lg:col-span-full ${MONO} ${RULE} [&_table]:block [&_tbody]:block [&_td]:flex [&_td]:min-h-[57px] [&_td]:items-end [&_td]:p-0 md:[&_td]:min-h-[59px] [&_td:first-child]:col-span-2 md:[&_td:first-child]:col-span-1 [&_td:nth-child(2)]:before:mr-1 [&_td:nth-child(2)]:before:self-start [&_td:nth-child(2)]:before:pt-6 [&_td:nth-child(2)]:before:content-['$'] [&_th]:p-0 [&_th]:text-left [&_th]:font-normal [&_th:first-child]:col-span-2 md:[&_th:first-child]:col-span-1 [&_thead]:block [&_tr]:grid [&_tr]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&_tr]:gap-x-4 md:[&_tr]:grid-cols-[minmax(0,5fr)_minmax(0,2fr)_minmax(0,5fr)] md:[&_tr]:gap-x-6 max-lg:large-text:[&_tr]:grid-cols-1 max-md:large-text:[&_:is(td,th):first-child]:col-span-1!`}
        >
          <TypedTable
            part={PART}
            name="brick"
            columns={[
              { label: "Exit fee" },
              { label: "Dollars", numeric: true },
              { label: "What we already do" },
            ]}
            rows={6}
            cellClassName="min-h-11 flex-1 border-b-2 border-[#141414]"
            textClassName={WRITING}
          />
        </div>
        <div className="mt-6 flex flex-col gap-3 md:max-lg:mt-8 lg:col-span-6 lg:max-w-[564px]">
          <Field name="pick" label="The fee we pick" />
          <Field name="pick-plan" label="What we will do" />
          <div className="grid grid-cols-[minmax(0,159fr)_minmax(0,171fr)] gap-x-5 md:gap-x-6 md:grid-cols-2">
            <Field name="pick-by" label="By" />
            <Field name="pick-who" label="Who" />
          </div>
          <Field name="books-place" label="Where the books are" />
          <Field name="books-readers" label="Who can read them today" />
        </div>
        <div className="mt-8 lg:col-span-6">
          <h4 className={`pb-2 ${SUBHEAD}`}>
            Hours given last month, for the open books
          </h4>
          <ul
            className={`grid gap-x-6 gap-y-3 pt-2 md:max-lg:gap-x-3 md:grid-cols-2 lg:max-lg2:grid-cols-1 ${RULE}`}
          >
            {Array.from({ length: 8 }, (_, line) => (
              <li
                key={line}
                className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-x-4 md:max-lg:gap-x-3 lg:grid-cols-[minmax(0,151fr)_minmax(0,103fr)]"
              >
                <Field name={`job-${line}`} label="Job" />
                <Field name={`job-${line}-hours`} label="Hours" />
              </li>
            ))}
          </ul>
        </div>
        <PrintPart
          target="itemized"
          className={`mt-6 w-fit lg:col-span-full ${BUTTON}`}
        >
          Print
        </PrintPart>
      </ZineGrid>

      <ZineGrid className="mt-[60px] md:mt-22">
        <p className={`lg:col-span-full ${BIG}`}>
          Take out one brick <br className="max-lg:hidden" />
          every three months <br className="max-lg:hidden" />
          and leaving costs less <br className="max-lg:hidden" />
          for the next person.
        </p>
      </ZineGrid>
      <ZineGrid id="pact" className="mt-6 md:mt-8 lg:mt-[33px]">
        <div className="lg:col-span-6">
          <p>
            <span
              id="our-pact"
              className={`text-[19px] leading-[27px] font-medium ${SANS}`}
            >
              Our pact.
            </span>{" "}
            Write down the lines from Open books your group will keep, whether
            each goes in the bylaws or the Rule and the date you will read them
            again.
          </p>
          <PactLines
            label="Our pact"
            className="min-[375px]:max-md:mt-6 lg:mt-6"
            lineClassName="min-h-11 border-b-2 border-[#141414] min-[375px]:max-md:min-h-12 lg:min-h-12"
            textClassName={WRITING}
          />
        </div>
        <div className="max-lg:mt-8 lg:col-span-6">
          <h3 className={SUBHEAD}>Groups within a bus ride.</h3>
          <div
            className={`mt-2 -mr-2.5 text-[16px] leading-7 md:max-lg:-mr-6 lg:mr-0 ${MONO} [&_table]:w-full [&_table]:table-fixed [&_td]:p-0 [&_td]:pr-2.5 [&_td]:align-bottom md:max-lg:[&_td]:pr-6 lg:[&_td:last-child]:pr-0 max-md:large-text:text-[13px] [&_th]:p-0 [&_th]:pr-2.5 [&_th]:text-left [&_th]:align-top [&_th]:font-normal md:[&_th]:pr-6`}
          >
            <GroupsTable
              columns={[
                { label: "Group" },
                { label: "We can offer" },
                { label: "We will ask for" },
              ]}
              cellClassName="min-h-11 border-b-2 border-[#141414] min-[375px]:max-md:min-h-14 lg:min-h-14"
              textClassName={WRITING}
            />
          </div>
        </div>
        <PrintPart
          target="pact"
          className={`mt-6 w-fit lg:col-span-full ${BUTTON}`}
        >
          Print
        </PrintPart>
      </ZineGrid>

      <div className="mt-14 bg-[#4f92c7] pt-6 pb-10 md:mt-16 md:pt-12 md:pb-14 lg:mt-20">
        <Paper
          id="lowered-receipt"
          className="mx-2.5 px-3.5 pt-8 pb-[59px] md:mx-8 md:px-12 md:pt-11 md:pb-[82px] md:text-[length:calc((100cqw-160px)/27.8)] lg:mx-auto lg:max-w-[760px] lg:text-[23.9px] lg:large-text:text-[18px]"
        >
          <div className="leading-[1.1]">
            <Printed character="=" />
          </div>
          <h3 className="mt-2.5 text-[length:1.7em] leading-[1.1] font-bold md:mt-3">
            WHAT LOWERS
            <br />
            THE PRICE OF LEAVING
          </h3>
          <LoweredReceipt caption={LOWERED_ALT}>
            Untick what your group does not have yet.
          </LoweredReceipt>
        </Paper>
      </div>

      <ZineGrid className="mt-14 md:mt-16 md:max-lg:grid-cols-2 md:max-lg:items-center md:max-lg:gap-x-9 md:max-lg:pl-0! lg:mt-20 lg:items-start">
        <ZineArt
          name="009-walkbig"
          alt="The man with the satchel and the cane, much larger, walks off."
          size={[590, 897.5]}
          className="max-md:-ml-5 max-md:w-[calc(100%+2.5rem)]! lg:col-span-6 lg:-ml-10 lg:w-[calc(590*var(--px))]! lg2:-ml-16"
        />
        <div className="mt-6 md:mt-0 lg:col-span-6 lg:col-start-7 lg:mt-[216px] lg:-ml-[26px]">
          <p className="text-[length:10.6cqw] leading-[0.98] tracking-[-0.045em] text-balance md:text-[length:min(9.4cqw,68px)] lg:text-[length:calc(68*var(--px))] max-md:large-text:text-[9cqw] md:large-text:text-[5cqw]">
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
      <ZineGrid className="mt-12 text-[18px] leading-[25px]">
        <div
          className={`grid gap-x-6 gap-y-8 pt-8 max-[375px]:[&_:is(li,p)]:pl-[2ch] max-[375px]:[&_:is(li,p)]:-indent-[2ch] md:max-lg:[&_:is(li,p)]:pl-[2ch] md:max-lg:[&_:is(li,p)]:-indent-[2ch] md:grid-cols-2 lg:col-span-full lg:grid-cols-3 large-text:grid-cols-1 [&_li:not(:last-child)]:mb-0 ${RULE}`}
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
