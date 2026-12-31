import type { CSSProperties, ReactNode } from "react";
import { archivoItalic } from "../../../fonts/archivo/archivoItalic";
import { arimo } from "../../../fonts/arimo/arimo";
import { courierPrimeUpright } from "../../../fonts/courier-prime/courierPrimeUpright";
import { zinePress } from "../../../fonts/zine-press/zinePress";
import { zinePressHeading } from "../../../fonts/zine-press-heading/zinePressHeading";
import { zinePressTitle } from "../../../fonts/zine-press-title/zinePressTitle";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import messages from "../../../../messages/en/index";
import PrintPart from "../_components/PrintPart";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import { Line, Tick } from "./_components/Fields";
import RuledField from "./_components/RuledField";
import { MONO } from "./_components/styles";

export const metadata = zineMetadata("008");

const DOUBLE =
  "font-[family-name:var(--font-zine-press-heading)] text-balance tracking-[-0.035em]";
const CANON =
  "font-[family-name:var(--font-zine-press-title)] text-balance tracking-[-0.045em]";
const BLACK =
  "font-[family-name:var(--font-archivo)] font-black italic [font-stretch:125%] tracking-[-0.045em]";
const SANS = "font-[family-name:var(--font-arimo)]";
const BAND = "bg-[#111111] text-white";
/** The outline sits inside, because the words have the color of the page. */
const SOLID = `cursor-pointer px-[18px] py-[13px] text-[16px] leading-5 font-bold whitespace-nowrap -outline-offset-4! hover:bg-[#3b3b3b] large-text:whitespace-normal ${BAND} ${SANS}`;
const WRITING = "border-b-[1.5px] px-0.5 py-1 text-[18px] leading-6";
const PLEDGE =
  "border-b-[3px] px-0.5 py-1 align-[calc(0.3775em+7px)] text-[length:max(18px,0.5em)] leading-[1.2] lg:px-1.5 lg:py-0 lg:align-[calc(0.3775em+3px)] large-text:max-w-full";
const CAPTION = `text-[14px] leading-[19px] lg:text-[length:max(12px,calc(14*var(--px)))] lg:leading-[max(16px,calc(19*var(--px)))] ${SANS}`;
const HEAD =
  "font-[family-name:var(--font-zine-press-heading)] text-balance text-[27px] leading-[27.5px] tracking-[-0.02em] lg:text-[length:calc(36*var(--px))] lg:leading-[1.02] large-text:text-[min(6.2cqw,30px)] large-text:leading-[1.05]";
const DISPLAY =
  "font-[family-name:var(--font-zine-press-heading)] text-balance text-[31px] leading-none tracking-[-0.025em] lg:text-[length:calc(56*var(--px))] lg:leading-[0.96] large-text:text-[min(6.5cqw,34px)]!";
const STEP = `text-[42px] leading-[0.9] lg:text-[length:calc(62*var(--px))] large-text:text-[min(11cqw,42px)] ${BLACK}`;
const TOOL = `text-[14px] leading-5 font-bold lg:text-[length:max(12px,calc(14*var(--px)))] lg:leading-[calc(27*var(--px))] ${SANS}`;
/** From one edge of a phone to the other, out of a `ZineGrid`. */
const BLEED = "max-lg:-mr-9 max-lg:-ml-[var(--m)]";
const HEADING = `text-[34px] leading-[1.02] lg:text-[length:calc(46*var(--px))] large-text:text-[min(8cqw,34px)] ${DOUBLE}`;
const PASS = "max-lg:mt-[22px] max-lg:mr-[var(--r)]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

/**
 * Only for `large-text`, where everything stands in one column. `WORDS` are
 * words that otherwise lie on a picture: they follow it, or come before it.
 */
const WORDS =
  "large-text:static large-text:mx-5 large-text:mt-6 large-text:w-auto large-text:translate-x-0 large-text:text-left large-text:whitespace-normal md:large-text:mx-8 lg2:large-text:mx-16";
const TITLE = "large-text:text-[min(6.6cqw,64px)]";
const TAG =
  "large-text:static large-text:mt-3 large-text:w-auto large-text:rotate-0 large-text:whitespace-normal";

const { forms } = messages.pages.blogPost;

const ERROR = "error message";

const DAYS = [
  [
    "24",
    "Sat",
    <>
      On a freezing Christmas Eve, buses from Texas left more than a hundred
      migrants near the vice president’s house. Sanctuary DMV is an{" "}
      <Whole>all-volunteer</Whole> group that gives migrants bused to Washington
      cash for food and bus tickets.
    </>,
  ],
  ["25", "Sun"],
  ["26", "Mon"],
  ["27", "Tue"],
  ["28", "Wed"],
  [
    "29",
    "Thu",
    <>
      Venmo locked the account. For six days anyone who tried to give got{" "}
      <em>an error message.</em> The volunteers paid out of their own pockets.
    </>,
  ],
  ["30", "Fri", ERROR],
  ["31", "Sat", ERROR],
  [
    "1",
    "Sun",
    "The volunteers paid for people who reached Washington by bus on New Year’s Day too. Madhvi Bahl, a core organizer, said the lock cost the group thousands of dollars in gifts.",
  ],
  ["2", "Mon", ERROR],
  [
    "3",
    "Tue",
    "Venmo made the group move the account into one organizer’s name before it would open it. The account came back that night.",
  ],
] satisfies [day: string, weekday: string, text?: ReactNode][];

/** Drawn once for wide windows and once for the rest; only one of the two shows. */
const JUPITER =
  "The planet Jupiter, drawn very large, half off the page. It stands for the Facebook group.";
const CARD_WHEEL =
  "Drawing of a rotary card file seen from the side. A wheel holds fans of cards inside a drum and every part has a number.";

const MOONS: Record<number, string> = {
  0: "New moon, a thin edge lit.",
  6: "Moon just short of half lit.",
  10: "Moon nearly full.",
};

const ROOMS = [
  ["The decisions", "Slack"],
  ["Sunday’s plan", "The group chat"],
  ["Who turns it?", "The company"],
  ["The money", "Somebody’s Venmo"],
  ["The bylaws", "Google Docs"],
  ["The list", "The Facebook group"],
];

/** The words below `lg`, where they are not drawn into the pictures. */
const SHARES = [
  [
    "12%",
    "October 2013",
    "top-[calc(14*var(--px))] left-[calc(20*var(--px))] text-[length:calc(112*var(--px))]",
  ],
  [
    "6%",
    "February 2014",
    "top-[calc(158*var(--px))] left-[calc(214*var(--px))] text-[length:calc(60*var(--px))]",
  ],
];

const PLATFORM = [
  [
    "A company is good to the people who use it until they are stuck.",
    "top-[calc(270*var(--px))] left-[calc(12*var(--px))] w-[calc(310*var(--px))] rotate-4 text-[24px] leading-[25px] max-[375px]:text-[20px] max-[375px]:leading-[21px]",
  ],
  [
    "Then it is good to advertisers until they are stuck too.",
    "top-[calc(372*var(--px))] left-[calc(70*var(--px))] w-[calc(300*var(--px))] -rotate-5 text-[21px] leading-[22px] max-[375px]:left-[calc(46*var(--px))] max-[375px]:w-[calc(326*var(--px))] max-[375px]:text-[17px] max-[375px]:leading-[19px]",
  ],
  [
    "After that it keeps the money for itself.",
    "top-[calc(462*var(--px))] left-[calc(28*var(--px))] w-[calc(270*var(--px))] rotate-4 text-[19px] leading-5 max-[375px]:text-[17px] max-[375px]:leading-[18px]",
  ],
  [
    "In the end the platform dies.",
    "top-[calc(538*var(--px))] left-[calc(112*var(--px))] -rotate-3 text-[18px] leading-5 whitespace-nowrap max-[375px]:left-[calc(92*var(--px))] max-[375px]:px-[9px] max-[375px]:text-[17px]",
  ],
];

/** The bars under `large-text` stand for the orange line, which is left out there. */
const PRICES = [
  [
    "$24",
    "each would pay to have most of the campus go. The orange line stays open.",
    "top-[calc(28*var(--px))] left-[calc(14*var(--px))] -rotate-4 large-text:bg-[linear-gradient(#ff603c_35%,transparent_35%_65%,#ff603c_65%)]",
  ],
  [
    "$55",
    "each wanted if the others stay. The orange line comes back.",
    "top-[calc(120*var(--px))] right-[calc(10*var(--px))] rotate-4 max-[375px]:top-[calc(150*var(--px))] large-text:bg-[linear-gradient(#ff603c,#ff603c)]",
  ],
];

const TREE = [
  ["1", "you"],
  ["3", "make 4"],
  ["9", "make 13"],
  ["27", "make 40"],
];

/** Below `lg` the numbers of the phone tree stay one size: percent across, percent down. */
const PINS = [
  [29, 12.56],
  [29, 42.29],
  [29, 72.02],
  [23.46, 17.07],
  [23.46, 23.97],
  [23.46, 30.86],
  [23.46, 46.81],
  [23.46, 53.7],
  [23.46, 60.59],
  [23.46, 76.54],
  [23.46, 83.43],
  [23.46, 90.32],
  [45.41, 17.23],
  [63.81, 18.4],
  [82.21, 17.23],
  [45.41, 24.13],
  [63.81, 25.29],
  [82.21, 24.13],
  [45.41, 31.02],
  [63.81, 32.19],
  [82.21, 31.02],
  [45.41, 46.96],
  [63.81, 48.13],
  [82.21, 46.96],
  [45.41, 53.86],
  [63.81, 55.03],
  [82.21, 53.86],
  [45.41, 60.75],
  [63.81, 61.92],
  [82.21, 60.75],
  [45.41, 76.7],
  [63.81, 77.86],
  [82.21, 76.7],
  [45.41, 83.59],
  [63.81, 84.76],
  [82.21, 83.59],
  [45.41, 90.48],
  [63.81, 91.65],
  [82.21, 90.48],
];

/** The same for the twelve heads in the photograph. */
const HEADS = [
  [5.2, 33.8],
  [13.7, 31],
  [21.5, 32.2],
  [37.5, 23.6],
  [51.3, 41.5],
  [47, 61.5],
  [87.5, 86.7],
  [86.8, 44],
  [91.7, 20.5],
  [81.5, 9.5],
  [65.7, 25.8],
  [66.9, 11.8],
];

const COUNT = [
  "The tool we leave",
  "Where we go",
  "The date",
  "How many of us there are",
  "Two thirds of that",
  "Yes so far",
];

const TOOLS = [
  {
    art: "whatsapp",
    alt: "WhatsApp. Small gap. Little comes out.",
    name: "WhatsApp",
    out: "One chat at a time as a text file, unless a setting blocks it. No member file.",
    todo: "Ask each person before you copy their number. Keep it for news if families are on it and move the planning.",
    at: "lg:ml-[27.6%] lg:min-h-[calc(190*var(--px))]",
  },
  {
    art: "facebook-page",
    alt: "Facebook page and Instagram. Small gap. Little comes out.",
    name: (
      <>
        Facebook page <br className="lg:hidden" />
        and Instagram
      </>
    ),
    out: "Your posts. Instagram adds a list of usernames with no phone or email.",
    todo: "Stay. People in crisis look for you there.",
    at: "lg:ml-[44.9%] lg:min-h-[calc(190*var(--px))]",
  },
  {
    art: "venmo",
    alt: "Venmo, dotted ring, it opens when the company says so.",
    name: "Venmo",
    out: "A file of your payments. Your money when Venmo says so.",
    todo: "Keep it for gifts. Set every payment and the friends list to private. Move what comes in to the group’s bank account every week.",
    at: "lg:ml-[53.6%] lg:min-h-[calc(190*var(--px))]",
  },
  {
    art: "slack",
    alt: "Slack, wider gap, some comes out.",
    name: "Slack",
    out: "Public channels on the free plan, without the files. Private ones stay behind and the free plan deletes anything over a year old.",
    todo: (
      <>
        Move decisions to Loomio, which a worker <Whole>co-op</Whole> built.
      </>
    ),
    at: "lg:ml-[57.6%] lg:min-h-[calc(210*var(--px))]",
  },
  {
    art: "google",
    alt: "Google Docs and Forms, mostly open, nearly everything comes out.",
    name: (
      <>
        Google Docs <br className="lg:hidden" />
        and Forms
      </>
    ),
    out: "Nearly everything.",
    todo: "Stay for now. Use CryptPad for anything sensitive.",
    at: "lg:ml-[60.9%] lg:min-h-[calc(185*var(--px))]",
  },
  {
    art: "delivery-app",
    alt: "Delivery or cleaning app, nearly closed, very little comes out.",
    name: (
      <>
        Delivery or <br className="lg:hidden" />
        cleaning app
      </>
    ),
    out: "Look for your customers’ names and numbers. Do not count on finding them.",
    todo: (
      <>
        Read its rules. Where they allow it, ask each customer to book the next
        job with the co-op, as{" "}
        <a href="#the-customers" className={LINK}>
          the <Whole>co-op</Whole> part below
        </a>{" "}
        says.
      </>
    ),
    at: "lg:ml-[41.1%] lg:min-h-[calc(175*var(--px))]",
  },
  {
    art: "etsy",
    alt: "Etsy, wide gap, much of it comes out.",
    name: "Etsy",
    out: "Orders and reviews. Your place in its search stays behind.",
    todo: "Stay and build a shop on your own domain. Etsy’s rules forbid steering its shoppers there.",
    at: "lg:ml-[38.8%]",
  },
];

const WEEKS = [
  {
    weeks: "1",
    title: "Meet.",
    text: (
      <>
        Press export on every tool before you come. Use{" "}
        <a href="#the-questions" className={LINK}>
          the questions below
        </a>
        . Pick the tool you will leave, the place you would go and a likely
        date. Name the callers and the two people who will hold the list.
      </>
    ),
    cell: "lg:row-span-2 lg:max-w-[calc(340*var(--px))]",
  },
  {
    weeks: "2, 3",
    title: (
      <>
        Get the numbers <br className="md:hidden" />
        and try the new place.
      </>
    ),
    text: (
      <>
        Gather numbers the way{" "}
        <a href="#take-the-list-back" className={LINK}>
          the four steps above
        </a>{" "}
        say. Set up a phone number or an email address that belongs to the
        group. Ask one member who uses a screen reader, one with an old phone
        and one who reads your other language to use the new place for a week.
        If it fails them try another.
      </>
    ),
    cell: "lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[calc(360*var(--px))]",
  },
  {
    weeks: "4, 5",
    title: "Make the calls.",
    text: (
      <>
        Ask{" "}
        <a href="#the-count" className={LINK}>
          the question in the count above
        </a>{" "}
        at a meeting. Then build the list and take the count on the same call.
      </>
    ),
    cell: "lg:col-start-3 lg:row-start-1",
  },
  {
    weeks: "6",
    title: "Call back.",
    text: "Tell everyone how many said yes and whether the date holds. If the count came up short, move the date and count again.",
    cell: "lg:col-start-3 lg:row-span-2 lg:row-start-2",
  },
  {
    weeks: "6, the end",
    title: "Leave together.",
    text: "Before you go, copy the photos, files and decisions the group needs out of the old tool. Go on the day the members chose. Make it a party and put someone at every table to help people install the thing.",
    cell: "lg:col-start-1 lg:row-span-2 lg:row-start-3 lg:max-w-[calc(360*var(--px))]",
  },
  {
    weeks: "7 to 12",
    title: (
      <>
        Keep <br className="md:max-lg:hidden" />
        answering the old group.
      </>
    ),
    text: "Post the group’s phone number or email address in the old group and never a member’s own. Do not post a link to the new chat. A landlord, the police or immigration agents can read the old group too. Plan nothing there after the date. At the end of week 12 turn off new posts and leave the address at the top.",
    cell: "lg:col-start-2 lg:row-span-2 lg:row-start-3 lg:max-w-[calc(360*var(--px))]",
  },
];

const QUESTIONS: ReactNode[] = [
  "What tools do we use, including the ones nobody calls tools?",
  <>
    Which of them could we <br className="md:hidden" />
    leave tomorrow with our <br className="md:hidden" />
    people and our records?
  </>,
  <>
    Who holds our member <br className="md:hidden" />
    list, until when and which <br className="md:hidden" />
    lawyer would they call?
  </>,
  <>
    Who could we not reach <br className="md:hidden" />
    tonight if the app locked?
  </>,
  <>
    Which way to reach us <Whole>do we keep</Whole> <br />
    open no matter what?
  </>,
  "Which one tool do we leave first, where do we go and on what date?",
  <>
    How many of us are there <br className="md:hidden" />
    and how many must say yes?
  </>,
  <>
    Who makes the calls <br className="md:hidden" />
    and in which languages?
  </>,
];

const SOURCES: ReactNode[] = [
  <>
    DCist, Sanctuary DMV and Madhvi Bahl, <Whole>4 January 2023.</Whole>
  </>,
  "AP and NBC News, Norfolk, 2022 and 2023.",
  "Ogilvy, Facebook page reach, 2014.",
  "BuzzFeed News and PBS, West Virginia, 2018.",
  "CoopCycle and Up & Go, their own pages, 2026.",
  "King Institute at Stanford, the Women’s Political Council. Jo Ann Robinson, interview for Eyes on the Prize, and her 1987 book.",
  "NAACP v. Alabama, 1958. Encyclopedia of Alabama on the same case.",
  "Bursztyn and others, American Economic Review 115(12), December 2025.",
  "Granovetter, Threshold Models of Collective Behavior, 1978.",
  "Zinn Education Project on 3 February 1964.",
  "VICE, Bed-Stuy Strong, 28 April 2020.",
  "Pew Research Center, smartphone ownership, 2025.",
  "Meta, Messenger encryption, December 2023.",
  "Help pages of Etsy, Google, Loomio, Signal, Slack, Venmo and WhatsApp, 2026.",
];

/** x, y, width and height on the zine's 1280 frame. */
type Place = readonly [x: number, y: number, w: number, h: number];

const at = ([x, y, w]: Place) =>
  ({ "--x": x, "--y": y, "--w": w }) as CSSProperties;

const PLACED =
  "lg:absolute lg:top-[calc((var(--y)-var(--from))/var(--tall)*100%)] lg:left-[calc(50%+(var(--x)-640)*var(--px))] lg:w-[calc(var(--w)*var(--px))] lg:large-text:static lg:large-text:w-auto";

/**
 * A stretch of the zine between two heights of its frame, with its piece of the
 * orange line. Everything `Placed` in it moves with the line when the words
 * around it take more room than on the frame, so nothing between the two may
 * be positioned.
 */
function Section({
  id,
  from,
  to,
  line,
  phone,
  tablet,
  small,
  className = "",
  children,
}: {
  id?: string;
  from: number;
  to: number;
  line: number;
  /** Its height on the 390, 768 and 320 frames, for the orange line. */
  phone: number;
  tablet: number;
  small: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={`relative isolate lg:[--spacing:calc(4*var(--px))] lg:min-h-[calc(var(--tall)*var(--px))] lg:large-text:min-h-0 ${className}`}
      style={{ "--from": from, "--tall": to - from } as CSSProperties}
    >
      <ZineArt
        name={`008-line-${line}`}
        alt=""
        size={[1360, to - from]}
        phone={[410, phone]}
        tablet={[807.4, tablet]}
        small={[336.4, small]}
        className="absolute inset-y-0 left-[calc(50%-205*var(--px))] -z-20 w-[calc(410*var(--px))]! lg:left-[calc(50%-680*var(--px))] lg:w-[calc(1360*var(--px))]! [&>img]:h-full large-text:hidden"
      />
      {children}
    </div>
  );
}

/** Between `lg` and `lg2` this zine shrinks with the window, margins too. */
function Columns({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ZineGrid
      id={id}
      className={`max-md:pr-9 md:max-lg:pr-9 md:max-lg:pl-[var(--m)] lg:max-lg2:px-16 print:p-0 lg:large-text:block lg:large-text:*:mx-0 lg:large-text:*:mt-8 lg:large-text:*:max-w-none ${className}`}
    >
      {children}
    </ZineGrid>
  );
}

/** Words with a hyphen that stay on one line. */
function Whole({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** A picture at its place on the frame. On a phone it stands in the text. */
function Placed({
  name,
  alt,
  place,
  phone,
  under = false,
  className = "",
  first,
}: {
  name: string;
  alt: string;
  place: Place;
  phone?: readonly [width: number, height: number];
  /** Below the orange line. */
  under?: boolean;
  className?: string;
  first?: boolean;
}) {
  return (
    <div
      className={`${PLACED} lg:large-text:max-w-[calc(var(--w)*var(--px))]! ${under ? "relative -z-30" : "lg:-z-10"} ${className}`}
      style={at(place)}
    >
      <ZineArt
        name={name}
        alt={alt}
        size={[place[2], place[3]]}
        phone={phone}
        first={first}
      />
    </div>
  );
}

function Slip({ number }: { number: number }) {
  return (
    <div
      role="group"
      aria-label={forms.slip.replace("{number}", String(number))}
      className={`relative rounded-t-[14px] border border-current bg-white px-4 pt-[23px] pb-[26px] print:break-inside-avoid print:px-[10pt] print:pt-[8pt] print:pb-[14pt] text-[15px] leading-[19px] lg:px-[calc(26*var(--px))] lg:pt-[calc(27*var(--px))] lg:pb-[calc(34*var(--px))] lg:text-[length:max(12px,calc(16*var(--px)))] lg:leading-5 ${SANS}`}
    >
      <label className="flex items-end gap-3 font-[family-name:var(--font-zine-press-heading)] text-[26px] leading-7 tracking-[-0.02em]">
        Caller
        <Line className={`w-0 grow ${WRITING}`} />
      </label>
      <ol>
        {[1, 2, 3].map((person) => (
          <li key={person} className="mt-[18px] flex print:mt-[6pt] lg:mt-5">
            <span
              aria-hidden="true"
              className={`w-[34px] shrink-0 text-[27px] leading-[0.9] large-text:mr-3 large-text:w-auto ${BLACK}`}
            >
              {person}
            </span>
            <span
              role="group"
              aria-label={forms.person.replace("{number}", String(person))}
              className="grid grow gap-[5px] pt-[5px] large-text:grid-cols-1"
            >
              {["First name", "Phone", "Language"].map((field) => (
                <span
                  key={field}
                  className="flex items-end gap-2.5 whitespace-nowrap max-[375px]:flex-wrap max-[375px]:last:-mt-[5px] large-text:flex-wrap large-text:whitespace-normal large-text:last:mt-0"
                >
                  <label className="flex h-[33px] grow items-end gap-2.5 max-[375px]:w-full large-text:block large-text:h-auto large-text:w-full">
                    {field}
                    <Line className={`w-0 grow large-text:w-full ${WRITING}`} />
                  </label>
                  {field === "Language" ? (
                    <label className="flex items-center gap-2.5">
                      No answer
                      <Tick />
                    </label>
                  ) : null}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
      {["left-[18%]", "left-[70%]"].map((side) => (
        <span
          key={side}
          aria-hidden="true"
          className={`absolute bottom-[-1px] h-[15px] w-[34px] border border-b-0 border-current bg-[#dcebcb] ${side}`}
        />
      ))}
    </div>
  );
}

function StairChart({
  name,
  title,
  alt,
  place,
  className,
}: {
  name: string;
  title: ReactNode;
  alt: string;
  place: Place;
  className: string;
}) {
  return (
    <div
      className={`max-md:mr-1 lg:-z-10 lg:mt-0 lg:large-text:mt-8 lg:large-text:max-w-[calc(var(--w)*var(--px))] ${PLACED} ${className}`}
      style={at(place)}
    >
      <h3
        className={`text-[18px] leading-[22px] font-bold lg:absolute lg:top-[calc(14*var(--px))] lg:left-[calc(40*var(--px))] lg:text-[length:calc(24*var(--px))] lg:leading-7 lg:large-text:static ${SANS}`}
      >
        {title}
      </h3>
      <p
        className={`text-[14px] leading-[18px] lg:hidden lg:large-text:block ${SANS}`}
      >
        how many must go first
      </p>
      <ZineArt
        name={name}
        alt={alt}
        size={[place[2], place[3]]}
        phone={[330, 216.2]}
      />
      <p
        className={`text-right text-[14px] leading-[18px] lg:hidden lg:large-text:block ${SANS}`}
      >
        people
      </p>
    </div>
  );
}

export default function CouldWeLeaveTomorrow() {
  return (
    <ZinePage
      number="008"
      className={`${zinePress.variable} ${zinePressHeading.variable} ${zinePressTitle.variable} ${archivoItalic.variable} ${arimo.variable} ${courierPrimeUpright.variable} font-[family-name:var(--font-zine-press)] text-[18px] leading-[25px] text-pretty text-[#111111] large-text:wrap-break-word large-text:[--spacing:4px] lg:text-[length:calc(20*var(--px))] lg:leading-[calc(27*var(--px))] max-lg:[--m:max(20px,calc((100cqw-620px)/2))] max-lg:[--px:calc(100cqw/390)] max-lg:[--r:max(-2px,calc(var(--m)-34px))]`}
    >
      <Section
        from={164}
        to={1244}
        line={1}
        phone={837.6}
        tablet={1386.2}
        small={779.7}
        className={`pt-[calc(617.6*var(--px))] pb-12 min-[375px]:max-lg:pb-[26px] lg:p-0 lg:[--px:calc(100cqw/1280)] large-text:pt-5 max-lg:large-text:pb-[185cqw]! lg:large-text:pb-[calc(980*var(--px))] ${BAND}`}
      >
        <Placed
          name="008-cover"
          alt=""
          place={[0, 164, 1280, 980]}
          phone={[390, 702]}
          className="max-lg:absolute! max-lg:inset-0 large-text:top-auto large-text:bottom-0 lg:large-text:absolute! lg:large-text:w-[calc(var(--w)*var(--px))]!"
          under
          first
        />
        <Placed
          name="008-crowd"
          alt="About sixty men, women and children in Sunday clothes sit packed together on a wide wooden wheel. Photograph of about 1908."
          place={[146, 426, 1078, 601]}
          phone={[390, 702]}
          className="max-lg:absolute max-lg:inset-0 max-lg:-z-10 large-text:top-auto large-text:bottom-0 lg:large-text:absolute! lg:large-text:bottom-[calc(117*var(--px))] lg:large-text:w-[calc(var(--w)*var(--px))]!"
          first
        />
        <p
          className={`absolute top-3.5 left-5 text-[14px] lg:text-[length:max(12px,calc(14*var(--px)))] leading-[1.35] font-bold lg:top-[calc(20*var(--px))] lg:left-[calc(64*var(--px))] ${WORDS} ${SANS}`}
        >
          CommunityRule Anthology 008
        </p>
        <p
          className={`absolute top-3.5 right-5 text-[14px] max-[375px]:top-auto max-[375px]:right-auto max-[375px]:bottom-4 max-[375px]:left-5 lg:text-[length:max(12px,calc(14*var(--px)))] leading-[1.35] font-bold lg:top-[calc(20*var(--px))] lg:right-[calc(64*var(--px))] ${WORDS} ${SANS}`}
        >
          By prefigure.coop
        </p>
        <h1
          className={`absolute top-[calc(44*var(--px))] left-[calc(18*var(--px))] text-[length:calc(98*var(--px))] leading-[0.86] lg:top-[calc(52*var(--px))] lg:left-[calc(54*var(--px))] lg:text-[length:calc(206*var(--px))] lg:leading-[0.82] ${WORDS} large-text:text-[min(11cqw,90px)] lg:large-text:text-[min(8cqw,90px)] ${CANON}`}
        >
          <span className="block whitespace-nowrap">
            Could we <br className="lg:hidden" />
            leave
          </span>{" "}
          <span
            className={`absolute top-[calc(484*var(--px))] left-[calc(-6*var(--px))] text-[length:calc(51.5*var(--px))] leading-[0.9] whitespace-nowrap text-[#ff603c] max-lg:h-[calc(56*var(--px))] max-lg:w-[calc(366*var(--px))] max-lg:bg-[#111111] max-lg:pt-[calc(5*var(--px))] max-lg:pl-[calc(4*var(--px))] lg:top-[calc(822*var(--px))] lg:left-[calc(438*var(--px))] lg:text-[length:calc(109*var(--px))] large-text:static large-text:mt-4 large-text:block large-text:h-auto! large-text:w-auto! large-text:p-0! large-text:text-[min(5.8cqw,60px)] ${BLACK}`}
          >
            Tomorrow?
          </span>
        </h1>
        <p
          className={`mr-9 ml-[var(--m)] font-[family-name:var(--font-zine-press-heading)] text-[31px] leading-none tracking-[-0.026em] text-balance lg:absolute lg:m-0 lg:leading-[1.07] lg:tracking-[-0.02em] lg:whitespace-nowrap lg:top-[calc(944*var(--px))] lg:left-[calc(64*var(--px))] lg:text-[length:calc(27*var(--px))] large-text:text-[min(6.5cqw,34px)] ${WORDS}`}
        >
          If a company has the only{" "}
          <br className="max-lg:hidden min-[375px]:max-md:inline" />
          list of your members, the{" "}
          <br className="max-lg:hidden min-[375px]:max-md:inline" />
          company has your group.
        </p>
        <p
          className={`mt-[22px] mr-[calc(var(--r)+36px)] mb-[22px] ml-[var(--m)] text-[14px] leading-[1.357] lg:absolute lg:m-0 lg:text-[length:max(12px,calc(14*var(--px)))] lg:top-[calc(992*var(--px))] lg:left-[calc(500*var(--px))] lg:max-w-none ${WORDS} ${SANS}`}
        >
          Human roulette wheel, Steeplechase Park, Coney Island, about 1908. The
          rings come from a volvelle of 1474.
        </p>
      </Section>

      <Section
        from={1244}
        to={2514}
        line={2}
        phone={1988.5}
        tablet={1634.6}
        small={2349.3}
        className="bg-white pb-[23px] lg:pb-10"
      >
        <Columns className="pt-[26px] lg:pt-[calc(34*var(--px))]">
          <h2
            className={`max-lg:ml-[calc(18*var(--px)-var(--m))] text-[length:calc(97*var(--px))] leading-[0.82] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(250*var(--px))] large-text:text-[min(11cqw,90px)] ${CANON}`}
          >
            Six days
          </h2>
          <p
            className={`mt-3.5 font-bold lg:col-span-full lg:mt-[calc(61*var(--px))] ${CAPTION}`}
          >
            What happened to the account of Sanctuary DMV
          </p>
          <ol className="relative mt-[22px] grid max-lg:-mr-9 max-lg:-ml-[var(--m)] max-lg:pt-5 max-lg:pb-3 max-lg:pl-[22px] max-lg:text-white max-lg:large-text:pr-5 lg:col-span-full lg:mt-[calc(21*var(--px))] lg:grid-cols-11 before:absolute before:inset-0 before:-z-30 before:bg-[#111111] lg:before:inset-auto lg:before:left-1/2 lg:before:h-[calc(300*var(--px))] lg:before:w-[100cqw] lg:before:-translate-x-1/2 lg:large-text:grid-cols-1 lg:large-text:p-6 lg:large-text:text-white lg:large-text:before:inset-0 lg:large-text:before:h-auto lg:large-text:before:w-auto lg:large-text:before:translate-x-0">
            {DAYS.map(([day, weekday, text], index) => (
              <li
                key={day}
                className="relative min-h-[88px] pr-9 pb-3.5 pl-[102px] lg:contents large-text:block large-text:px-0 large-text:pb-6"
              >
                <div className="lg:row-start-1 lg:flex lg:h-[calc(300*var(--px))] lg:flex-col lg:items-center lg:pt-5 lg:text-center lg:text-white lg:large-text:h-auto lg:large-text:items-start lg:large-text:pt-0 lg:large-text:text-left">
                  <p
                    className={`text-[14px] leading-4 max-lg:absolute max-lg:-top-[3px] lg:h-5 lg:text-[length:max(12px,calc(15*var(--px)))] lg:leading-5 large-text:static large-text:h-auto ${index === 0 || index === 8 ? "" : "max-lg:hidden"} ${SANS}`}
                  >
                    {index === 0 ? "Dec 2022" : index === 8 ? "Jan 2023" : null}
                  </p>
                  <ZineArt
                    name={`008-moon-${index + 1}`}
                    alt={MOONS[index] ?? ""}
                    size={[88, 88]}
                    className="absolute top-0 left-0 max-w-[72px] lg:static lg:mt-3 lg:max-w-[calc(88*var(--px))] large-text:static"
                  />
                  <h3 className="flex items-baseline pt-3.5 lg:mt-3.5 lg:flex-col lg:items-center lg:gap-[calc(2.4*var(--px))] lg:pt-0 large-text:gap-3 lg:large-text:flex-row lg:large-text:items-baseline">
                    <span
                      className={`min-w-[60px] text-[34px] leading-[0.9] lg:min-w-0 lg:text-[length:calc(46*var(--px))] lg:leading-[calc(42*var(--px))] large-text:min-w-0 ${BLACK}`}
                    >
                      {day}
                    </span>{" "}
                    <span
                      className={`text-[14px] leading-4 lg:text-[length:max(12px,calc(15*var(--px)))] lg:leading-[calc(22*var(--px))] ${SANS}`}
                    >
                      {weekday}
                    </span>
                  </h3>
                  {text === ERROR ? (
                    <p
                      className={`mt-[5px] text-[17px] leading-[25px] lg:mt-[calc(1.6*var(--px))] lg:w-min lg:leading-[calc(19*var(--px))] lg:large-text:w-auto ${MONO}`}
                    >
                      {text}
                    </p>
                  ) : null}
                </div>
                {text && text !== ERROR ? (
                  <p
                    className={`mt-[9px] lg:large-text:max-w-none lg:row-start-2 lg:mt-8 ${index === 0 ? "lg:col-[1/6] lg:max-w-[calc(460*var(--px))]" : index === 5 ? "lg:col-[6/9] lg:max-w-[calc(270*var(--px))]" : index === 8 ? "lg:col-[9/12] lg:max-w-[calc(314*var(--px))]" : "lg:col-[9/12] lg:row-start-3 lg:mt-[calc(43*var(--px))] lg:max-w-[calc(314*var(--px))]"}`}
                  >
                    {text}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
          <p
            className={`mt-[26px] lg:col-span-7 lg:-mt-[calc(68*var(--px))] ${DISPLAY}`}
          >
            The members could not vote the account open. Only Venmo could open
            it.
          </p>
          <p className="mt-[22px] max-lg:mr-[var(--r)] lg:col-span-4 lg:col-start-9 lg:mt-13 lg:ml-[calc(54*var(--px))] lg:max-w-[calc(314*var(--px))]">
            <em>
              “I just hope people reflect on how charitable fundraising works in
              this country and how it is built to benefit large nonprofits over
              smaller community groups,”
            </em>{" "}
            Bahl told DCist.
          </p>
          <p
            className={`mt-[22px] lg:col-span-full lg:mt-[calc(41*var(--px))] ${CAPTION}`}
          >
            The moon at noon in Washington.
          </p>
        </Columns>
      </Section>

      <Section
        from={2514}
        to={4244}
        line={3}
        phone={1722.2}
        tablet={2007.2}
        small={1820.1}
        className="bg-[#fdeb8f] pb-[23px] lg:pb-9"
      >
        <Columns className="pt-[30px] lg:pt-[calc(34*var(--px))]">
          <h2
            className={`text-[length:calc(59*var(--px))] leading-[0.9] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(156*var(--px))] lg:leading-[0.88] large-text:text-[min(7cqw,70px)] ${DOUBLE}`}
          >
            Each tool is <br />a room a <br className="lg:hidden" />
            <span className={`text-[0.695em] lg:text-[0.72em] ${BLACK}`}>
              company
            </span>{" "}
            <br />
            owns
          </h2>
          <p className="mt-[18px] lg:col-span-7 lg:col-start-5 lg:-mt-[calc(94*var(--px))] lg:-ml-9 lg:max-w-[calc(600*var(--px))]">
            In the spring of 2020 neighbors built mutual aid groups in days from
            what was already on their phones. That meant a Facebook group, a
            Google sheet, a group chat and somebody’s Venmo. The tools cost
            nothing and there was no time to shop.
          </p>
          <figure className={`max-lg:relative max-lg:mt-2 ${BLEED}`}>
            <Placed
              name="008-orrery"
              alt="An engraved orrery of 1799. Small planets stand on long arms round a brass sun and one hand crank turns them all. Behind it the plan of a revolving door from 1888."
              place={[40, 2984, 1200, 703.2]}
              phone={[390, 630]}
              className="max-lg:h-[calc(410*var(--px)+18px)]"
              under
            />
            <Placed
              name="008-rooms"
              alt=""
              place={[40, 2984, 1200, 703.2]}
              className="max-lg:hidden lg:large-text:hidden"
            />
            <dl
              className={`max-lg:mx-[var(--m)] max-lg:grid max-lg:grid-cols-2 max-lg:gap-2.5 max-lg:text-[15px] max-lg:leading-[18px] max-lg:text-wrap max-lg:large-text:grid-cols-1 lg:sr-only lg:large-text:not-sr-only lg:large-text:grid lg:large-text:grid-cols-3 lg:large-text:gap-4 lg:large-text:pt-6! ${MONO}`}
            >
              {ROOMS.map(([thing, tool]) => (
                <div
                  key={thing}
                  className="-rotate-1 border border-current bg-[#fdeb8f] px-2.5 py-2 even:rotate-[1.5deg]"
                >
                  <dt className="font-bold">{thing}</dt>
                  <dd>{tool}</dd>
                </div>
              ))}
            </dl>
          </figure>
          <p className="mt-[22px] max-lg:mr-[var(--r)] lg:col-span-6 lg:col-start-1 lg:mt-[calc(740*var(--px))] lg:max-w-[calc(500*var(--px))]">
            Each one is a room a company owns. Your group brought in everything
            that matters. Members bought the groceries, burned the gas and
            answered the phone at night. Every name on the list is there because
            somebody asked a neighbor to come.
          </p>
          <div className="mt-[22px] max-lg:mr-[var(--r)] lg:col-span-6 lg:col-start-7 lg:mt-[calc(740*var(--px))] lg:-ml-8 lg:max-w-[calc(560*var(--px))]">
            <p className="lg:max-w-[calc(500*var(--px))]">
              The company wrote the software and runs the servers. That work is
              worth a fair price.{" "}
              <em>The names of your members should not be the price.</em>
            </p>
            <p className={`mt-[22px] lg:mt-[calc(27*var(--px))] ${CAPTION}`}>
              <strong>Black.</strong> Orrery designed by George Adams. Printed
              for W. and S. Jones, London, 1799. <strong>Orange.</strong> Plan
              of a revolving door. Theophilus Van Kannel, patent 387,571, 1888.
            </p>
          </div>
          <p
            className={`mt-[22px] max-md:-mr-1 md:max-lg:mr-[var(--r)] lg:col-span-full lg:mt-16 lg:max-w-[calc(1130*var(--px))] text-pretty! ${DISPLAY}`}
          >
            Venmo had only the money. You probably talk in a Facebook group or a
            big chat. Suppose that company locks you out. How would you reach
            everyone by tonight?
          </p>
          <p
            className={`mt-[22px] text-[22px] leading-[27px] italic max-lg:mr-[var(--r)] lg:col-span-full lg:text-[length:calc(36*var(--px))] lg:leading-10`}
          >
            Is there a full list of your members anywhere else?
          </p>
        </Columns>
      </Section>

      <Section
        from={4244}
        to={5664}
        line={4}
        phone={2000.3}
        tablet={3095.1}
        small={1876.9}
        className="overflow-y-clip bg-[#fdeb8f] pb-[23px] lg:pb-9"
      >
        <Columns className="pt-[26px] lg:pt-6">
          <h2
            className={`text-[length:calc(70*var(--px))] leading-[0.82] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(99*var(--px))] large-text:text-[min(8.5cqw,80px)] ${CANON}`}
          >
            You pay to <br />
            reach your <br />
            own people
          </h2>
          <div className="mt-[5cqw] lg:col-span-5 lg:mt-[calc(62*var(--px))] lg:max-w-[calc(400*var(--px))]">
            <p>
              The ad agency Ogilvy counted 106 brand pages on Facebook. In
              October 2013 a post reached about twelve percent of the people who
              followed the page. Four months later it reached about six percent.
            </p>
            <p className="mt-3">
              Facebook was already selling promoted posts to pages that wanted
              more of their own followers back. It could charge because it knew
              how to reach those people and the page did not.
            </p>
          </div>
          <figure className={`max-lg:relative max-lg:mt-[22px] ${BLEED}`}>
            <Placed
              name="008-whirlpool"
              alt="Engraving of 1793. A small boat with a sail steers past a whirlpool with a tall rock on the other side."
              place={[0, 4274, 1280, 1150]}
              phone={[390, 678]}
              className="max-lg:-mt-[calc(15*var(--px))]"
              under
            />
            <Placed
              name="008-steps"
              alt=""
              place={[414, 4592, 862, 706]}
              className="max-lg:hidden lg:large-text:hidden"
            />
            <dl className="max-lg:absolute max-lg:inset-x-0 max-lg:top-0 lg:sr-only lg:large-text:not-sr-only max-lg:large-text:static max-lg:large-text:px-5">
              {SHARES.map(([share, when, className]) => (
                <div
                  key={when}
                  className={`absolute flex -rotate-8 flex-col-reverse ${className} large-text:text-[min(14cqw,80px)] ${TAG}`}
                >
                  <dt
                    className={`self-start bg-[#fdeb8f] px-1.5 py-0.5 text-[14px] leading-[19px] ${SANS}`}
                  >
                    {when}
                  </dt>
                  <dd
                    className={`leading-[0.9] [paint-order:stroke_fill] [-webkit-text-stroke:0.14em_#fdeb8f] ${BLACK}`}
                  >
                    {share}
                  </dd>
                </div>
              ))}
            </dl>
            <ol
              className={`max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:text-[#fdeb8f] lg:sr-only lg:large-text:not-sr-only lg:large-text:text-[#fdeb8f] max-lg:large-text:static max-lg:large-text:px-5 font-[family-name:var(--font-zine-press-heading)]`}
            >
              {PLATFORM.map(([step, className], index) => (
                <li
                  key={step}
                  className={`absolute bg-[#111111] px-3 py-2 ${className} large-text:text-[18px]! large-text:leading-[1.15]! ${TAG}`}
                >
                  <span
                    aria-hidden="true"
                    className={`mr-1.5 leading-[0.9] ${BLACK}`}
                  >
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <Placed
              name="008-gillray"
              alt=""
              place={[878.7, 4261.9, 370.6, 321.4]}
              phone={[339.7, 294.3]}
              className="max-lg:-mt-[calc(6*var(--px))] max-lg:large-text:mt-4 max-lg:ml-[calc(25*var(--px))] max-lg:w-[calc(340*var(--px))]"
            />
          </figure>
          <p
            className={`mt-1 bg-[#fdeb8f] px-1.5 py-1 max-lg:mr-[var(--r)] lg:mt-0 lg:p-[calc(6*var(--px))_0_calc(6*var(--px))_calc(10*var(--px))] ${PLACED} ${CAPTION}`}
            style={at([936, 4590, 282, 107])}
          >
            <strong>The Whirlpool of Arbitrary Power.</strong> A boat steers
            past it with a rock on the other side. James Gillray, London, 1793.
            The lines of the big whirlpool are bent out of the sea in his print.
          </p>
          <p className="mt-[22px] lg:col-span-4 lg:col-start-1 lg:mt-[calc(443*var(--px))] lg:max-w-[calc(290*var(--px))]">
            Facebook also picks the order people see posts in. You can post the
            time of Sunday’s ride but you cannot make Facebook put it first.
          </p>
          <p
            className={`bg-[#111111] text-[24px] leading-7 text-[#fdeb8f] max-lg:mt-[22px] max-lg:px-5 max-lg:pt-3.5 max-lg:pb-[18px] lg:sr-only lg:large-text:not-sr-only lg:large-text:px-8! lg:large-text:py-6! font-[family-name:var(--font-zine-press-heading)] ${BLEED}`}
          >
            Cory Doctorow calls this{" "}
            <span
              className={`block text-[length:calc(37.5*var(--px))] leading-[0.9] large-text:text-[4.3cqw] ${BLACK}`}
            >
              enshittification
            </span>
          </p>
          <Placed
            name="008-enshittification"
            alt=""
            place={[258, 5421, 858, 192]}
            className="max-lg:hidden lg:large-text:hidden"
          />
          <div className="max-lg:mt-[26px] max-lg:h-[calc(139*var(--px))] lg:contents max-lg:large-text:flex max-lg:large-text:h-auto max-lg:large-text:items-end">
            <Placed
              name="008-kettle"
              alt="A small black kettle with a spout."
              place={[1130, 5480, 110, 115.4]}
              phone={[104, 109.1]}
              className="max-lg:absolute max-lg:right-[calc(14*var(--px))] max-lg:bottom-5 max-lg:w-[calc(104*var(--px))] max-lg:large-text:static"
            />
            <Placed
              name="008-colander"
              alt="A metal colander on a foot, full of holes."
              place={[1050, 5294, 176, 150.6]}
              phone={[170, 145.4]}
              className="max-lg:ml-[calc(14*var(--px)-var(--m))] max-lg:w-[calc(170*var(--px))]"
            />
          </div>
          <p
            className={`max-lg:mr-[calc(140*var(--px)-36px)] max-lg:large-text:mr-0 lg:col-span-2 lg:col-start-1 lg:mt-16 lg:max-w-[calc(170*var(--px))] ${CAPTION}`}
          >
            <strong>Kettle</strong>, late 1800s or early 1900s.{" "}
            <strong>Colander</strong> used by Chef Joseph Randall, 1976.
            Smithsonian.
          </p>
        </Columns>
      </Section>

      <Section
        from={5664}
        to={7194}
        line={5}
        phone={1717.9}
        tablet={1642.6}
        small={1864.3}
        className={`pb-[23px] lg:pb-10 ${BAND}`}
      >
        <div className="relative -z-30 [--u:calc(100cqw/390)] lg:[--u:calc(100cqw/1280)]">
          <ZineArt
            name="008-eclipse"
            alt="Drawing of a total eclipse. A black sun with white light streaming out on every side."
            size={[1280, 820]}
            phone={[390, 460.2]}
          />
        </div>
        <h2
          className={`absolute top-[calc(178*100cqw/390)] left-1/2 -translate-x-1/2 text-center font-[family-name:var(--font-zine-press-heading)] text-[length:calc(31*100cqw/390)] leading-[0.96] tracking-[-0.035em] whitespace-nowrap lg:top-[calc(310*100cqw/1280)] lg:text-[length:calc(56*100cqw/1280)] lg:leading-[0.94] ${WORDS} ${TITLE}`}
        >
          Police ask
          <br />
          whoever has
          <br />
          your messages.
        </h2>
        <Columns className="pt-[22px] lg:pt-[calc(30*var(--px))]">
          <div className="lg:col-span-6 lg:max-w-[calc(540*var(--px))]">
            <h3
              className={`text-[35px] leading-[1.02] font-[family-name:var(--font-zine-press-heading)] tracking-[-0.02em] text-balance lg:text-[length:calc(58*var(--px))] large-text:text-[min(9cqw,35px)]`}
            >
              The police ask <br className="md:max-lg:hidden" />
              the company
            </h3>
            <p className="mt-1.5 lg:mt-4">
              In June 2022 police in Norfolk, Nebraska served Meta with a
              warrant for private Facebook messages between a mother and her
              daughter. Meta handed them over. Prosecutors used the messages to
              charge the mother under the state’s abortion law. She pleaded
              guilty to that and two other charges and a judge sentenced her to
              two years in prison.
            </p>
            <p className="mt-3">
              The warrant went to Meta, which owns Facebook, because Meta had
              the messages. Meta says it has since encrypted personal Messenger
              chats by default. Do not count on that for a group chat. It does
              not cover what you post in a Facebook group or the list of who is
              in it.
            </p>
          </div>
          <div className="mt-[21px] lg:col-span-6 lg:mt-0 lg:max-w-[calc(564*var(--px))] lg:pl-6 lg:large-text:pl-0">
            <h3
              className={`text-[35px] leading-[1.02] font-[family-name:var(--font-zine-press-heading)] tracking-[-0.02em] text-balance lg:text-[length:calc(58*var(--px))] large-text:text-[min(9cqw,35px)]`}
            >
              The list Alabama <br className="md:max-lg:hidden" />
              could not get
            </h3>
            <p className="mt-1.5 lg:mt-4">
              In June 1956 an Alabama court ordered the NAACP to stop work in
              the state. The attorney general had sued it and one of his
              complaints was its support for the Montgomery boycott. Then the
              court told it to hand over its records. It gave up nearly
              everything. It would not give up its member lists. People whose
              membership came out had lost jobs and been threatened.
            </p>
            <p className="mt-3">
              The judge fined it a hundred thousand dollars. In 1958 the Supreme
              Court threw the fine out. The order to stop work stayed and kept
              the NAACP out of Alabama until 1964.
            </p>
          </div>
          <p className="mt-[21px] text-[21px] leading-[27px] lg:col-span-6 lg:mt-[calc(59*var(--px))] lg:max-w-[calc(520*var(--px))] lg:text-[length:calc(26*var(--px))] lg:leading-8">
            A group that works on immigration, abortion or a rent strike needs
            to know who the police would ask.
          </p>
          <p className="mt-[22px] text-[21px] leading-[27px] lg:col-span-6 lg:mt-[calc(59*var(--px))] lg:max-w-[calc(564*var(--px))] lg:pl-6 lg:text-[length:calc(26*var(--px))] lg:leading-8 lg:large-text:pl-0">
            The state had to ask the NAACP so the NAACP could refuse. If your
            members are listed only on Facebook the state asks Facebook.
          </p>
          <p className={`mt-[22px] lg:col-span-full lg:mt-12 ${CAPTION}`}>
            Total eclipse of the sun, 29 July 1878, seen from Wyoming Territory.
            Drawn by E. L. Trouvelot and published about 1881.
          </p>
        </Columns>
      </Section>

      <Section
        from={7194}
        to={8884}
        line={6}
        phone={1845.5}
        tablet={2591}
        small={1949.3}
        className="bg-[#fdeb8f] pb-[23px] lg:pb-9"
      >
        <Columns className="pt-7 lg:pt-[calc(34*var(--px))]">
          <h2
            className={`whitespace-nowrap text-[length:min(calc(70*var(--px)),126px)] leading-[0.88] lg:col-span-9 lg:-ml-3.5 lg:text-[length:calc(156*var(--px))] large-text:text-[min(7cqw,70px)] ${DOUBLE}`}
          >
            You would go <br />
            if they went
          </h2>
          <div className="mt-[21px] lg:col-span-4 lg:col-start-1 lg:mt-[calc(99*var(--px))] lg:max-w-[calc(318*var(--px))]">
            <h3 className={HEAD}>Everyone is waiting for everyone</h3>
            <p className="mt-1.5 lg:mt-2">
              Most people in your group can already say what is wrong with
              Facebook. They have said so on Facebook. You would go if they went
              and they would go if you did. So everybody stays.
            </p>
            <p className="mt-3">
              In a paper published in 2025 economists asked college students
              what it would take to get them off TikTok for four weeks. Those
              who used it wanted{" "}
              <a href="#the-price" className={LINK}>
                fifty-five dollars
              </a>{" "}
              on average if everyone else stayed on. Then the economists asked
              about a break that most of the campus would take together. In that
              case the same students would pay{" "}
              <a href="#the-price" className={LINK}>
                twenty-four dollars
              </a>{" "}
              on average to make it happen.
            </p>
            <p className="mt-3">
              Those were students and that was TikTok. Ask your own members.
            </p>
          </div>
          <figure className={`max-lg:relative max-lg:mt-[22px] ${BLEED}`}>
            <Placed
              name="008-notebook"
              alt="A page of handwritten sums and a drawing of a curve. Edmond Halley’s notes on the comet of 1682."
              place={[430, 7604, 820, 530.1]}
              phone={[390, 303.8]}
              under
            />
            <Placed
              name="008-slips"
              alt=""
              place={[397, 7822, 320, 432]}
              className="max-lg:hidden lg:large-text:hidden"
            />
            <dl
              id="the-price"
              className={`max-lg:absolute max-lg:inset-0 max-lg:z-10 max-lg:text-[15px] max-lg:leading-[18px] max-lg:large-text:static max-lg:large-text:px-5 max-[375px]:text-[14px] max-[375px]:leading-4 lg:sr-only lg:large-text:not-sr-only ${MONO}`}
            >
              {PRICES.map(([price, what, className]) => (
                <div
                  key={price}
                  className={`absolute w-[172px] border border-current bg-[#fdeb8f] px-2.5 py-2 max-[375px]:w-[142px] ${className} large-text:bg-[length:4px_100%] large-text:bg-[position:10px_0] large-text:bg-no-repeat large-text:pl-7 ${TAG}`}
                >
                  <dt
                    className={`text-[40px] leading-[38px] max-[375px]:text-[34px] max-[375px]:leading-8 ${BLACK}`}
                  >
                    {price}
                  </dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>
          </figure>
          <Placed
            name="008-skaters"
            alt="A man leans back and holds a laughing woman who leans back too, with her feet off the floor. Both dance on roller skates."
            place={[400, 7714, 830, 759.9]}
            phone={[390, 402.8]}
            className={`max-lg:mt-[calc(-150*100cqw/390)] max-lg:large-text:mt-4 ${BLEED}`}
          />
          <p
            className={`mt-[calc(10*var(--px))] max-lg:ml-[calc(14*var(--px)-var(--m))] text-[length:calc(60*var(--px))] leading-[0.88] lg:col-span-9 lg:col-start-4 lg:mt-[calc(303*var(--px))] lg:ml-[calc(26*var(--px))] lg:text-[length:calc(156*var(--px))] lg:whitespace-nowrap large-text:text-[min(6cqw,70px)] large-text:whitespace-normal ${DOUBLE}`}
          >
            and they would <br />
            go if you did.
          </p>
          <div className="max-lg:mt-6 max-lg:-mr-2 max-lg:flow-root lg:contents">
            <Placed
              name="008-two-girls"
              alt="Two girls on skates with sashes across their coats, about 1915 to 1920."
              place={[56, 8344, 270, 403.3]}
              phone={[190, 283.8]}
              className="max-lg:float-left max-lg:mr-2.5 max-lg:ml-[calc(6*var(--px)-var(--m))] max-lg:w-[calc(190*var(--px))] max-lg:large-text:float-none max-lg:large-text:ml-0"
            />
            <div
              className={`lg:large-text:mt-8 ${PLACED}`}
              style={at([900, 7234, 316, 337])}
            >
              <h3
                className={`max-lg:ml-[calc(206*var(--px)-var(--m))] max-lg:large-text:mt-4 max-lg:large-text:ml-0 ${HEAD}`}
              >
                The room still gathers people fast
              </h3>
              <p className="mt-1.5 max-lg:ml-[calc(206*var(--px)-var(--m))] max-lg:large-text:ml-0 lg:mt-2">
                In 2018 a Facebook group of more than twenty-four thousand
                helped school workers across West Virginia strike together. They
                won a five percent raise.
              </p>
              <p className="mt-3 max-lg:clear-left max-lg:ml-[calc(20*var(--px)-var(--m))] max-lg:large-text:ml-0">
                Use a room like that to find people. Then ask each one for a way
                to reach them that does not go through the company and do your
                planning somewhere else.
              </p>
            </div>
          </div>
          <p
            className={`mt-[22px] max-lg:mr-[var(--r)] lg:col-span-full lg:mt-10 lg:max-w-[calc(1100*var(--px))] ${CAPTION}`}
          >
            <strong>Notebook.</strong> Edmond Halley’s notes on the comet of
            1682. <strong>Dancers on skates,</strong> Savoy Ballroom, Chicago,
            1941. Photograph by Russell Lee. <strong>Two girls.</strong> Strike
            sympathizers, about 1915 to 1920.
          </p>
        </Columns>
      </Section>

      <Section
        from={8884}
        to={9974}
        line={7}
        phone={1318.2}
        tablet={903.4}
        small={1294}
        className="bg-[#dcebcb] pb-[23px] lg:pb-9"
      >
        <Columns className="pt-[30px] lg:pt-10">
          <div className="lg:col-span-6 lg:max-w-[calc(500*var(--px))]">
            <h2
              className={`text-[length:calc(56*var(--px))] leading-[0.88] lg:-ml-2 lg:text-[length:calc(92*var(--px))] large-text:ml-0 large-text:text-[min(6.2cqw,64px)] ${DOUBLE}`}
            >
              Take the <br className="md:max-lg:hidden" />
              list. Then <br className="md:max-lg:hidden" />
              leave together
            </h2>
            <p className="mt-[22px] lg:mt-12">
              Copying the list is not enough. The next person to join will join
              in the company’s room and the company will have that name before
              you do. By next year its list is the good one again.
            </p>
            <p className="mt-3">
              And a list nobody has tried is a guess. Leaving one tool shows you
              who answers, whose number is wrong and who was only ever on
              Facebook.
            </p>
            <p className="mt-3">
              Some members will say to leave a working tool alone because the
              hours belong to the food share. They are right about the hours.
              Some weeks the food share should win and the move should wait.
              Make the calls anyway. The food share needs the list too.
            </p>
          </div>
          <div className="md:max-lg:mt-[22px] md:max-lg:mr-[calc(var(--m)-36px)] md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-6 lg:contents">
            <StairChart
              name="008-stairs-all"
              title="All go."
              className="max-md:mt-[22px]"
              alt="Ten steps going up evenly. Each person waits for one more than the person before and all of them go."
              place={[640, 8934, 580, 400]}
            />
            <StairChart
              name="008-stairs-one"
              title={
                <>
                  One goes. <br className="max-lg:hidden" />
                  The rest wait.
                </>
              }
              className="max-md:mt-1.5"
              alt="The same steps with the second one missing. The first person goes and nobody follows."
              place={[640, 9384, 580, 400]}
            />
          </div>
          <p
            className={`mt-1.5 max-lg:mr-[var(--r)] lg:col-span-6 lg:col-start-1 lg:mt-[calc(249*var(--px))] lg:max-w-[calc(500*var(--px))] ${CAPTION}`}
          >
            <strong>Stairs.</strong> A hundred people each wait for a number of
            others to go first: none, one, two and so on up to ninety-nine. All
            hundred go. Take out the one who waits for one, put in another who
            waits for two and only the first person goes. Mark Granovetter,
            1978. These are the first ten.
          </p>
        </Columns>
      </Section>

      <Section
        from={9974}
        to={11224}
        line={8}
        phone={2065.9}
        tablet={2622.2}
        small={2098}
        className={`pb-[23px] lg:pb-9 ${BAND}`}
      >
        <Columns className="pt-7 lg:pt-9">
          <h2
            className={`text-[length:calc(59*var(--px))] leading-[0.88] lg:col-span-full lg:-ml-2 lg:-mr-6 lg:text-[length:calc(104*var(--px))] lg:whitespace-nowrap large-text:text-[min(5.8cqw,64px)] large-text:whitespace-normal ${DOUBLE}`}
          >
            Three chapters <br className="max-[375px]:hidden lg:hidden" />
            and a telephone
          </h2>
        </Columns>
        <div className="mt-[22px] [--u:calc(100cqw/390)] max-lg:relative lg:mt-[calc(62*var(--px))] lg:-mb-[calc(138*var(--u))] lg:large-text:mb-0 lg:[--u:calc(100cqw/1280)]">
          <div className="relative -z-30">
            <ZineArt
              name="008-bus"
              alt="Plan of a bus filed as an exhibit in court, in white lines on black. A circled x stands in every passenger seat. A line runs from one seat to the handwritten name Rosa Parks."
              size={[1280, 608]}
              phone={[390, 863.1]}
            />
          </div>
          <p
            className={`font-[family-name:var(--font-zine-press-heading)] absolute text-[length:calc(24.5*var(--u))] leading-[1.55] tracking-[-0.03em] max-lg:top-[calc(120*var(--u))] max-lg:left-[calc(113*var(--u))] max-lg:w-min max-lg:-translate-x-1/2 max-lg:text-center lg:left-[calc(50%-14*var(--u))] lg:mt-[calc(-448*var(--u))] lg:-translate-x-1/2 lg:text-[length:calc(63*var(--u))] lg:leading-none lg:whitespace-nowrap large-text:leading-[1.05] ${WORDS} ${TITLE}`}
          >
            On Monday the buses ran nearly empty.
          </p>
        </div>
        <Placed
          name="008-rosa-parks"
          alt=""
          place={[710, 10554, 110, 218]}
          className="max-lg:hidden large-text:hidden"
        />
        <Columns>
          <div className="grid gap-[22px] lg:col-span-full lg:grid-cols-[316fr_432fr_218fr_186fr] lg:gap-x-0 lg:large-text:grid-cols-1 lg:large-text:[&>div]:max-w-none [&_h3]:mb-[3px] [&_h3]:text-[17px] [&_h3]:leading-[22px] [&_h3]:font-bold lg:[&_h3]:mb-1 lg:[&_h3]:text-[length:calc(20*var(--px))] lg:[&_h3]:leading-[calc(26*var(--px))]">
            <div className="lg:max-w-[calc(280*var(--px))] lg:pr-3">
              <h3 className={SANS}>Before</h3>
              <p className="lg:-mr-3">
                The Women’s Political Council had three neighborhood chapters
                and more than two hundred members. It had been pressing the city
                about the buses for more than a year. In March Claudette Colvin
                had been arrested for keeping her seat. She was fifteen.
              </p>
            </div>
            <div className="lg:max-w-[calc(310*var(--px))]">
              <h3 className={SANS}>Thursday</h3>
              <p>
                Rosa Parks was arrested in Montgomery, Alabama on 1 December
                1955. That night Jo Ann Robinson of the council ran off tens of
                thousands of leaflets on the mimeograph at Alabama State
                College. A colleague named John Cannon and two students helped.
                The leaflets asked Black riders to stay off the buses on Monday.
              </p>
            </div>
            <div className="lg:max-w-[calc(190*var(--px))]">
              <h3 className={SANS}>Friday</h3>
              <p>
                Robinson called the chapter officers and by that afternoon
                bundles had gone out to schools, beauty parlors and barber
                shops.
              </p>
            </div>
            <div className="grid content-start gap-4 lg:gap-3.5 lg:-mr-1">
              <div>
                <h3 className={SANS}>The weekend</h3>
                <p>
                  Ministers took up the call that weekend and the newspapers
                  carried it.
                </p>
              </div>
              <div>
                <h3 className={SANS}>Monday and after</h3>
                <p>
                  Churches and car pools kept the boycott going for more than a
                  year.
                </p>
              </div>
            </div>
          </div>
          <p className="mt-[22px] font-[family-name:var(--font-zine-press-heading)] text-[31px] leading-[31px] text-balance tracking-[-0.025em] lg:col-span-full lg:mt-[calc(107*var(--px))] lg:text-[length:calc(50*var(--px))] lg:leading-[calc(48*var(--px))] large-text:text-[min(6.5cqw,34px)] large-text:leading-none">
            The council could start it overnight because it knew who{" "}
            <br className="max-lg:hidden" />
            its members were and who would pick up the phone.
          </p>
          <p
            className={`mt-[22px] lg:col-span-full lg:mt-10 lg:max-w-[calc(1100*var(--px))] ${CAPTION}`}
          >
            Plan of the bus showing where Rosa Parks sat. The front is at the{" "}
            <span className="lg:hidden">top</span>
            <span className="max-lg:hidden">right</span>. The slip on it is
            dated 22 February 1956. The plan was an exhibit in Browder v. Gayle,
            the case that ended segregated seating on Montgomery’s buses.
            National Archives,{" "}
            <a href="https://catalog.archives.gov/id/596069" className={LINK}>
              596069
            </a>
            .
          </p>
        </Columns>
      </Section>

      <Section
        id="take-the-list-back"
        from={11224}
        to={13868}
        line={9}
        phone={3257}
        tablet={3769.1}
        small={3573.3}
        className="bg-[#dcebcb] pb-[23px] lg:bg-[linear-gradient(#dcebcb_66.72%,#fff_66.72%)] lg:large-text:bg-none lg:pb-14"
      >
        <Placed
          name="008-card-wheel"
          alt={CARD_WHEEL}
          place={[570, 12038, 1560, 1286.7]}
          phone={[390, 676.3]}
          under
          className="max-lg:hidden large-text:hidden"
        />
        <Columns className="pt-[22px] lg:pt-6">
          <h2
            className={`max-lg:ml-[calc(14*var(--px)-var(--m))] whitespace-nowrap text-[length:calc(104*var(--px))] leading-[0.82] lg:col-span-full lg:-ml-[calc(18*var(--px))] lg:text-[length:calc(276*var(--px))] large-text:text-[min(11cqw,90px)] ${CANON}`}
          >
            Take the <br />
            list back
          </h2>
          <ol className="mt-6 grid gap-[26px] lg:col-span-6 lg:mt-11 lg:max-w-[calc(560*var(--px))] lg:gap-9 [&>li]:grid [&>li]:grid-cols-[48px_1fr] lg:[&>li]:grid-cols-[calc(74*var(--px))_1fr] large-text:[&>li]:grid-cols-1">
            <li>
              <span aria-hidden="true" className={STEP}>
                1
              </span>
              <div>
                <h3 className={HEAD}>First get the numbers</h3>
                <p className="mt-1.5 lg:mt-2">
                  Start with the ones members already have in their phones.
                  Message people one at a time inside the app, knock on doors
                  and ask at the food table.
                </p>
              </div>
            </li>
            <li>
              <span aria-hidden="true" className={STEP}>
                2
              </span>
              <div>
                <h3 className={HEAD}>Then split the calls</h3>
                <p className="mt-1.5 lg:mt-2">
                  Thirty people at ten minutes each is five hours. Five callers
                  can do it in an hour apiece. Give each caller people who speak
                  their language. Begin with the people who never post and
                  always show up.
                </p>
              </div>
            </li>
            <li>
              <span aria-hidden="true" className={STEP}>
                3
              </span>
              <div>
                <h3 className={HEAD}>Ask if they want to be on it</h3>
                <p className="mt-1.5 lg:mt-2">
                  Say who will hold the list and when it gets shredded. Then ask
                  if they want to be on it. If they say no, see the part below
                  on{" "}
                  <a href="#stay-off" className={LINK}>
                    staying off the list
                  </a>
                  . If they say yes, write a first name, one way to reach them
                  and the language to call in.
                </p>
                <p className="mt-3">
                  Leave out addresses, immigration status and what anyone
                  needed. At a meeting one person writes the names down. A sheet
                  passed around the room shows everyone’s number to everyone.
                </p>
              </div>
            </li>
            <li>
              <span aria-hidden="true" className={STEP}>
                4
              </span>
              <div>
                <h3 className={HEAD}>Two people hold it</h3>
                <p className="mt-1.5 lg:mt-2">
                  Keep one copy on paper in a locked drawer and one in an
                  encrypted file. The group decides out loud which two people
                  hold it and until when. Callers hand their sheets to those two
                  when the calls are done. Shred what you no longer need on a
                  schedule the group sets.
                </p>
              </div>
            </li>
          </ol>
        </Columns>
        <div className="relative -z-30 mt-[calc(26px-60*var(--px))] md:mt-[26px] lg:hidden lg:large-text:block">
          <ZineArt
            name="008-card-wheel"
            alt={CARD_WHEEL}
            size={[1560, 1287]}
            phone={[390, 676.3]}
          />
        </div>
        <div
          id="the-law"
          className={`px-5 pt-6 pb-[26px] max-lg:mt-1.5 lg:mt-[calc(141*var(--px))] lg:large-text:mt-8 lg:w-[calc(50%+220*var(--px))] lg:py-8 lg:pr-[calc(34*var(--px))] lg:pb-9 lg:pl-16 lg2:pl-[max(64px,calc(50%-576px))] ${BAND}`}
        >
          <h2
            className={`text-[42px] leading-[0.95] lg:text-[length:calc(64*var(--px))] lg:leading-[1.02] large-text:text-[min(9cqw,42px)] ${DOUBLE}`}
          >
            If the law comes <br className="md:hidden" />
            for the list
          </h2>
          <p className="mt-3 lg:mt-3.5 lg:max-w-[calc(762*var(--px))] lg:text-[length:calc(21*var(--px))] lg:leading-7">
            Whoever holds the list gets the subpoena and a lawyer can fight it.
            Ask a legal aid office or a tenant or immigrant rights group now
            which lawyer to call. Call the day papers come because the time to
            object is short. A search warrant signed by a judge covers the
            drawer too, so do not stand in the way. ICE also uses papers no
            judge signed. Those alone do not make you open your home or hand
            over the list that day. If agents come in anyway step back and never
            lie.
          </p>
          <p className="mt-3 lg:max-w-[calc(762*var(--px))] lg:text-[length:calc(21*var(--px))] lg:leading-7">
            <strong className="font-bold">
              Stop all shredding and deleting if a lawsuit, an arrest, an
              immigration case or an investigation has started or looks likely,
              even one about someone else.
            </strong>{" "}
            Turn off disappearing messages and do not delete the app.
            Destroying, hiding or moving records can be a crime even before
            papers come. See{" "}
            <ZineLink number="002">002 Who Holds the Keys</ZineLink>.
          </p>
        </div>
        <Columns className="pt-[34px] lg:pt-[calc(145*var(--px))]">
          <h2
            id="stay-off"
            className={`text-[length:calc(54*var(--px))] leading-[0.88] max-[375px]:text-[length:calc(50*var(--px))] lg:col-span-7 lg:-ml-2 lg:text-[length:calc(96*var(--px))] large-text:text-[min(8cqw,64px)] ${DOUBLE}`}
          >
            You can <br />
            belong and <br className="lg:hidden" />
            stay <br className="max-lg:hidden" />
            off the list
          </h2>
          <div className="flex aspect-square w-[150cqw] flex-col items-center justify-center rounded-full border-[1.5px] border-current bg-white max-lg:mt-[3cqw] max-md:-ml-[calc(25cqw+20px)] max-[375px]:-ml-[calc(340px-50cqw+20px)] max-[375px]:w-[680px] md:max-lg:ml-[calc(6cqw-var(--m))] md:max-lg:w-[88cqw] lg:absolute lg:top-[calc(1934*var(--px))] lg:left-[calc(50%-34*var(--px))] lg:w-[calc(650*var(--px))] [&>p]:w-[min(calc(100cqw-48px),420px)] lg:[&>p]:w-[calc(468*var(--px))] lg:[&>p]:pr-[calc(6*var(--px))] [&>p+p]:mt-3 lg:[&>p+p]:mt-[calc(14*var(--px))] large-text:static large-text:ml-0 large-text:aspect-auto large-text:w-auto large-text:rounded-none large-text:p-5 large-text:[&>p]:w-auto">
            <p>
              Some members should not be on the list. A neighbor without papers,
              a tenant whose landlord is watching or someone hiding from an ex
              can lose more to a sheet of paper than to any company. That is why
              you ask before you write anyone down.
            </p>
            <p>
              A member who says no still belongs. They pick one person they
              trust. That person passes on the news and brings back their yes or
              no for the count. The list and the caller’s sheet show nothing at
              all. Even a mark beside the caller’s name would tell someone whom
              to ask.
            </p>
            <p>
              If your group is a registered <Whole>co-op</Whole> or nonprofit
              the law may make it keep the names and addresses of its legal
              members. Other members may have a right to see them. Ask a lawyer
              before you promise anyone that their name is not in any record.
            </p>
          </div>
          <p
            className={`mt-[30px] lg:col-span-full lg:mt-[calc(227*var(--px))] ${CAPTION}`}
          >
            <strong>The card wheel.</strong> Rotary card-filing device. Hildaur
            L. Neilsen, patent 2,731,966, 1956.
          </p>
        </Columns>
      </Section>

      <Section
        from={13868}
        to={16198}
        line={10}
        phone={2594.3}
        tablet={3812.4}
        small={2635.1}
        className={`pb-[23px] lg:pb-9 ${BAND}`}
      >
        <Columns className="pt-7 lg:pt-10">
          <h2
            className={`text-[length:calc(78*var(--px))] leading-[0.82] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(158*var(--px))] large-text:text-[min(10cqw,80px)] ${CANON}`}
          >
            A paper <br className="lg:hidden" />
            phone <br className="max-md:hidden lg:hidden" />
            tree
          </h2>
          <p
            className={`mt-[18px] lg:col-span-6 lg:mt-[calc(60*var(--px))] ${DISPLAY}`}
          >
            One person calls three and each of them calls three more. That
            reaches thirteen people. One more round reaches forty.
          </p>
          <ul className="mt-[22px] border-t border-white max-lg:mr-[var(--r)] lg:col-span-6 lg:col-start-7 lg:mt-16 lg:ml-12">
            {TREE.map(([calls, total]) => (
              <li
                key={calls}
                className={`flex items-center justify-between large-text:flex-wrap large-text:gap-x-3 border-b border-white leading-[44px] lg:leading-[calc(62*var(--px))] ${calls === "27" ? "text-[#ff603c]" : ""}`}
              >
                <span
                  className={`text-[34px] lg:text-[length:calc(52*var(--px))] ${BLACK}`}
                >
                  {calls}
                </span>{" "}
                <span
                  className={`text-[20px] font-bold tracking-[-0.03em] text-white lg:text-[length:calc(30*var(--px))] ${SANS}`}
                >
                  {total}
                </span>
              </li>
            ))}
          </ul>
        </Columns>
        <div className="relative -z-30 mt-[22px] lg:mx-auto lg:mt-[calc(117*var(--px))] lg:w-[calc(1200*var(--px))]">
          <ZineArt
            name="008-phone-tree"
            alt="Diagram of a phone tree made of forty round campaign pins. One pin marked you calls three orange pins, each of those calls three more and each of those calls three more."
            size={[1200, 1200]}
            phone={[390, 1335.4]}
          />
          <div
            aria-hidden="true"
            className={`text-[14px] leading-4 font-bold text-white lg:hidden large-text:text-[12px] ${SANS}`}
          >
            {PINS.map(([left, top], index) => (
              <span
                key={index}
                className="absolute -translate-1/2"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                {index + 2}
              </span>
            ))}
          </div>
        </div>
        <Columns className="lg:gap-x-9 max-lg:[&>p]:mr-[var(--r)] max-lg:[&>p+p]:mt-[22px] lg:[&>p]:mt-[calc(55*var(--px))]">
          <p className="lg:col-span-4">
            In the spring of 2020 Bed-Stuy Strong in Brooklyn put up flyers with
            a phone number neighbors could call for groceries. Volunteers took
            the calls and passed the orders along on Slack. The neighbors never
            had to learn Slack.
          </p>
          <p className="lg:col-span-4">
            About one in five Americans aged sixty-five and older had no
            smartphone in 2025. If the new tool leaves a member out, pick one
            person to call them with the news and bring back their answer before
            the group decides.
          </p>
          <p className="lg:col-span-4">
            Give each caller only the names they will call and ask them to say
            who did not answer. Collect every slip when the calls are done.{" "}
            <a href="#the-slips" className={LINK}>
              The slips to cut out
            </a>{" "}
            come after the count.
          </p>
          <p
            className={`lg:col-span-full lg:mt-[calc(78*var(--px))]! ${CAPTION}`}
          >
            <strong>2</strong> Freedom Day. On 3 February 1964 about 464,000 New
            York students stayed out of school. <strong>5</strong> 28 August
            1963. <strong>8</strong> National Welfare Rights Organization, 1966
            to 1975. <strong>12</strong> National Chicano Moratorium Committee,
            1969. <strong>14</strong> Women’s Political Union.{" "}
            <strong>28</strong> NAACP Legal Defense Fund, 1940s.{" "}
            <strong>30</strong> Scottsboro, 1931 to 1932. <strong>34</strong>{" "}
            Against the war in Vietnam, 1964 to 1973. <strong>39</strong> Gary,
            Indiana, 1972. <strong>3, 31, 37</strong> 1970s. <strong>4</strong>{" "}
            about 1964. <strong>6</strong> 1964. <strong>11</strong> 1960 to
            1979. <strong>13</strong> 1965. <strong>15</strong> 1968.{" "}
            <strong>17, 40</strong> 1960s. <strong>18</strong> after 1969.{" "}
            <strong>19</strong> 1977. <strong>20</strong> before 1973.{" "}
            <strong>21</strong> about 1970. <strong>24, 29</strong> about 1965.{" "}
            <strong>25</strong> about 1966. <strong>27</strong> 1982.{" "}
            <strong>33</strong> 1963. <strong>36</strong> about 1975.{" "}
            <strong>38</strong> 1971 to 1972. The rest have no date or only a
            long span. Pin dates from the museum or the pin. Smithsonian.
          </p>
        </Columns>
      </Section>

      <Section
        from={16198}
        to={18188}
        line={11}
        phone={1554.8}
        tablet={1731.4}
        small={1597}
        className="bg-white pb-[23px] lg:pb-9"
      >
        <div className="relative -z-30">
          <ZineArt
            name="008-street-meeting"
            alt="Night. Men in hats and work clothes, three boys and a woman stand close together at a street meeting. The speaker is outside the picture. Twelve heads carry an orange number."
            size={[1280, 864]}
            phone={[390, 263.3]}
          />
          <div
            aria-hidden="true"
            className={`text-center text-[14px] leading-[22px] text-[#111111] lg:hidden large-text:text-[12px] large-text:leading-[1.6em] ${BLACK}`}
          >
            {HEADS.map(([left, top], index) => (
              <span
                key={index}
                className="absolute size-[22px] whitespace-nowrap large-text:size-[1.6em] -translate-1/2 rounded-full bg-[#ff603c]"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                {index + 1}
              </span>
            ))}
          </div>
        </div>
        <Columns className="pt-[18px] lg:pt-4">
          <h2
            id="the-count"
            className="lg:col-span-full lg:-ml-6 lg:flex lg:items-start lg:gap-6 lg:large-text:block"
          >
            <span
              className={`block tracking-[-0.065em]! max-lg:ml-[calc(12*var(--px)-var(--m))] text-[length:calc(99*var(--px))] leading-[0.9] lg:text-[length:calc(246*var(--px))] large-text:ml-0 large-text:text-[min(11cqw,90px)] ${BLACK}`}
            >
              Count
            </span>{" "}
            <span
              className={`block text-[length:calc(46*var(--px))] leading-[0.82] whitespace-nowrap max-lg:-mt-px lg:mt-[calc(46*var(--px))] lg:text-[length:calc(78*var(--px))] large-text:mt-3 large-text:text-[min(8cqw,50px)] ${CANON}`}
            >
              before <br />
              you move
            </span>
          </h2>
          <p
            className={`mt-[17px] lg:col-span-full lg:mt-[calc(88*var(--px))] ${DISPLAY}`}
          >
            <span className="md:hidden large-text:[&_br]:hidden">
              Would you move on <br />
              this date if two thirds <br />
              of us moved with you?
            </span>
            <span className="max-md:hidden">
              Would you move on this date if
              <br />
              two thirds of us moved with you?
            </span>
          </p>
          <p className="mt-[22px] lg:col-span-6 lg:mt-[calc(42*var(--px))] lg:max-w-[calc(540*var(--px))]">
            Nobody has to quit first. Ask a question people can safely say yes
            to. Ask it at a meeting. Then call everyone who was not there and
            ask them too. The people who miss meetings are the ones you lose
            when you move. When someone says no, ask right then what they would
            lose. It may be a cousin abroad on WhatsApp or a phone that will not
            run the new app. Write down the count and the reasons and leave the
            names off.
          </p>
          <div className="mt-[22px] lg:col-span-6 lg:mt-[calc(42*var(--px))] lg:max-w-[calc(576*var(--px))] lg:pl-6">
            <p>
              If enough people say yes the date is set. If they do not, nothing
              has been lost and nobody is sitting in an empty chat. Fix what you
              can and count again in a month.
            </p>
            <p
              className={`mt-[22px] max-lg:mr-[var(--r)] lg:mt-[calc(29*var(--px))] ${CAPTION}`}
            >
              Street meeting at night in Mexican town outside Shafter,
              California, November 1938. An organizer for the cannery and farm
              workers’ union is speaking. The strike failed. Photograph by
              Dorothea Lange. We count 17 heads and leave out the ones cut off
              at the top. Two thirds rounded up is 12.
            </p>
          </div>
          <ul
            id="the-count-form"
            className={`mt-[22px] grid border border-current bg-white px-[18px] pt-[22px] pb-1 text-[15px] leading-[19px] font-bold max-lg:mr-[calc(var(--m)-36px)] lg:col-span-full lg:mt-[calc(61*var(--px))] lg:h-[calc(252*var(--px))] lg:grid-cols-3 lg:grid-rows-[calc(105*var(--px))_1fr] lg:large-text:h-auto lg:large-text:grid-cols-1 lg:large-text:grid-rows-none lg:px-4 lg:pt-[calc(34*var(--px))] lg:pb-0 lg:text-[length:max(12px,calc(16*var(--px)))] lg:leading-5 ${SANS}`}
          >
            {COUNT.map((label) => (
              <li
                key={label}
                className="max-lg:h-[74px] lg:px-[calc(15*var(--px))] large-text:h-auto large-text:pb-5"
              >
                <label>
                  {label}
                  <Line
                    className={`block h-[33px] w-full lg:h-[calc(46*var(--px))] large-text:h-auto lg:pt-3 lg:pb-1.5 lg:text-[length:calc(24*var(--px))] ${WRITING}`}
                  />
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-[22px] max-lg:mr-[var(--r)] lg:col-span-9 lg:mt-1 lg:max-w-[calc(820*var(--px))]">
            Nothing you write in the forms on this page is stored or sent. It is
            gone when you close the page so print it first.
          </p>
          <PrintPart
            target="the-count-form"
            className={`mt-[22px] justify-self-end max-lg:mr-[var(--r)] lg:col-span-3 lg:mt-1 lg:self-start ${SOLID}`}
          >
            Print the count
          </PrintPart>
        </Columns>
      </Section>

      <Section
        id="the-slips"
        from={18188}
        to={19528}
        line={12}
        phone={2204.4}
        tablet={1117.9}
        small={2591.2}
        className="bg-[#dcebcb] pb-px lg:pb-9"
      >
        <Columns id="four-slips" className="pt-[30px] lg:pt-10">
          <h3
            className={`text-[44px] leading-[0.88] lg:col-span-9 lg:text-[length:calc(58*var(--px))] lg:leading-none large-text:text-[min(8.5cqw,44px)] ${DOUBLE}`}
          >
            Print this and cut <br className="max-[375px]:hidden md:hidden" />
            it into four slips.
          </h3>
          <p className="mt-[22px] max-lg:mr-[var(--r)] lg:order-1 lg:col-span-full lg:mt-6">
            A tree of forty needs thirteen slips. Print it four times.
          </p>
          <PrintPart
            target="four-slips"
            className={`mt-[22px] justify-self-end max-lg:mr-[var(--r)] lg:col-span-3 lg:mt-5 lg:self-start ${SOLID}`}
          >
            Print the slips
          </PrintPart>
          <div className="relative mt-[22px] grid gap-[34px] max-md:-mr-5 md:max-lg:mr-[calc(var(--m)-36px)] md:max-lg:grid-cols-2 md:max-lg:gap-x-5 md:max-lg:gap-y-7 print:mt-[8pt] print:mr-0 print:grid-cols-2 print:gap-x-[18pt] print:gap-y-[14pt] lg:order-2 lg:col-span-full lg:mt-[calc(31*var(--px))] lg:grid-cols-2 lg:gap-16 lg:before:absolute lg:before:top-[calc(50%+11px)] lg:before:left-1/2 lg:before:w-[100cqw] lg:before:-translate-x-1/2 lg:before:border-t-[3px] lg:before:border-dashed lg:before:border-[#ff603c] lg:after:absolute lg:after:-top-1 lg:after:-bottom-[calc(76*var(--px))] lg:after:left-[calc(50%-2px)] lg:after:border-l-[3px] lg:after:border-dashed lg:after:border-[#ff603c] md:large-text:grid-cols-1 lg:large-text:before:hidden lg:large-text:after:hidden">
            {[1, 2, 3, 4].map((slip) => (
              <Slip key={slip} number={slip} />
            ))}
          </div>
        </Columns>
      </Section>

      <Section
        from={19528}
        to={21408}
        line={13}
        phone={2843.3}
        tablet={2796.3}
        small={3158.3}
        className="bg-[#dcebcb] pb-[23px] lg:pb-6"
      >
        <Placed
          name="008-jupiter"
          alt={JUPITER}
          place={[-100, 19888, 830, 1440]}
          phone={[390, 585]}
          under
          className="max-lg:hidden large-text:hidden"
        />
        <Columns className="pt-7 lg:pt-6">
          <h2
            className={`text-[length:calc(71*var(--px))] leading-[0.88] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(176*var(--px))] large-text:text-[min(8.5cqw,80px)] ${DOUBLE}`}
          >
            Which <br className="lg:hidden" />
            tool first
          </h2>
          <p className="mt-4 max-lg:mr-[var(--r)] lg:col-span-5 lg:mt-[calc(33*var(--px))]">
            Press export on every tool before you argue about where to go. Read
            what comes out.{" "}
            <em>
              Start with the tool that has the most of your people and lets you
              take the least out.
            </em>
          </p>
          <p
            className={`mt-[22px] max-lg:mr-[var(--r)] lg:col-span-6 lg:col-start-7 lg:mt-[calc(41*var(--px))] lg:ml-12 ${CAPTION}`}
          >
            <strong>How closed each tool is.</strong> The gap shows how much you
            can get out. The farther a tool is from the big disc the more you
            can get out. A dotted ring means you can get things out only when
            the company says so. Drawn by us, not measured.
          </p>
          <div
            className={`max-lg:relative max-lg:mt-[22px] lg:contents lg:large-text:block large-text:bg-[#111111] ${BLEED}`}
          >
            <Placed
              name="008-jupiter"
              alt={JUPITER}
              place={[-100, 19888, 830, 1440]}
              phone={[390, 585]}
              under
              className="max-lg:h-[calc(560*var(--px)+26px)] lg:hidden! max-lg:large-text:hidden"
            />
            <div
              className={`text-[#dcebcb] max-lg:absolute max-lg:top-[calc(176*var(--px))] max-lg:left-5 max-lg:w-[calc(330*var(--px))] max-[375px]:w-[290px] max-[375px]:text-[17px] max-[375px]:leading-[22px] large-text:static large-text:w-auto large-text:px-5 large-text:py-6 ${PLACED}`}
              style={at([64, 20448, 420, 271])}
            >
              <h3
                className={`text-[length:calc(47*var(--px))] leading-[1.02] lg:text-[length:calc(70*var(--px))] large-text:text-[min(9cqw,50px)] ${DOUBLE}`}
              >
                Facebook group
              </h3>
              <p className="mt-1.5 lg:mt-2 lg:text-[length:calc(23*var(--px))] lg:leading-[calc(30*var(--px))]">
                We found no button that lets an admin download the member list.
                Look for one in yours.
              </p>
              <p
                className={`mt-2 text-[length:calc(46*var(--px))] leading-none text-[#ff603c] lg:mt-3.5 lg:text-[length:calc(64*var(--px))] large-text:text-[min(8cqw,48px)] ${BLACK}`}
              >
                Leave first
              </p>
              <p className="mt-3.5 lg:mt-[calc(18*var(--px))] lg:text-[length:calc(23*var(--px))] lg:leading-[calc(30*var(--px))]">
                Talk on Signal and send news by email.
              </p>
            </div>
          </div>
          <ol className="mt-px grid gap-[23.5px] min-[700px]:max-lg:mt-[45px] md:max-lg:mr-[calc(var(--m)-36px)] md:max-lg:grid-cols-2 md:max-lg:gap-x-7 md:max-lg:gap-y-[30px] lg:col-span-full lg:mt-[calc(142*var(--px))] lg:gap-0 large-text:grid-cols-1! lg:large-text:gap-8">
            {TOOLS.map(({ art, alt, name, out, todo, at: place }) => (
              <li
                key={art}
                className={`relative pl-[98px] md:pl-[78px] lg:pl-0 ${place} large-text:ml-0 large-text:min-h-0 large-text:pl-0`}
              >
                <ZineArt
                  name={`008-tool-${art}`}
                  alt={alt}
                  size={[150, 150]}
                  className="absolute top-0 -left-2 max-w-[92px] md:left-0 md:max-w-16 lg:left-[calc(-168*var(--px))] lg:max-w-[calc(150*var(--px))] large-text:static large-text:mb-3"
                />
                <div className="lg:-ml-2 lg:w-fit lg:bg-[#dcebcb] lg:pl-2">
                  <h3
                    className={`text-[27px] leading-[27.5px] lg:text-[length:calc(33*var(--px))] lg:leading-[calc(34*var(--px))] large-text:text-[min(7.5cqw,30px)] large-text:leading-[1.05] ${DOUBLE} tracking-[-0.02em]!`}
                  >
                    {name}
                  </h3>
                  <dl className="mt-1.5 max-lg:[&>dd+dt]:mt-1.5 lg:mt-2 lg:grid lg:max-w-[calc(540*var(--px))] lg:grid-cols-[calc(132*var(--px))_1fr] lg:large-text:block lg:large-text:max-w-none">
                    <dt className={TOOL}>What comes out</dt>
                    <dd>{out}</dd>
                    <dt className={TOOL}>What to do</dt>
                    <dd>{todo}</dd>
                  </dl>
                </div>
              </li>
            ))}
          </ol>
          <p
            className={`mt-[23px] max-lg:mr-[var(--r)] lg:col-span-full lg:mt-[calc(110*var(--px))] ${CAPTION}`}
          >
            <strong>Large.</strong> The planet Jupiter, E. L. Trouvelot, about
            1881. The small pictures are listed at{" "}
            <a href="#pictures" className={LINK}>
              the end
            </a>
            .
          </p>
        </Columns>
      </Section>

      <Section
        from={21408}
        to={22308}
        line={14}
        phone={1084.7}
        tablet={793.6}
        small={1230.4}
        className="bg-[#dcebcb] pb-[23px] lg:pb-9"
      >
        <Columns className="lg:pt-5">
          <h2
            className={`whitespace-nowrap text-[length:min(calc(70*var(--px)),126px)] leading-[0.82] lg:col-span-full lg:-ml-3.5 lg:text-[length:calc(176*var(--px))] large-text:text-[min(8cqw,90px)] ${CANON}`}
          >
            Where to go
          </h2>
          <div className="mt-[21px] grid gap-[22px] lg:col-span-full lg:mt-[calc(85*var(--px))] lg:grid-cols-[288fr_260fr_238fr_246fr] lg:gap-x-10 lg:large-text:grid-cols-1 [&_h3]:mb-1.5 [&_h3]:text-[42px] [&_h3]:leading-[1.02] lg:[&_h3]:mb-2 lg:[&_h3]:text-[length:calc(64*var(--px))] large-text:[&_h3]:text-[min(36px,10cqw)]">
            <div>
              <h3 className={DOUBLE}>Talk</h3>
              <p>
                Signal is encrypted and run by a nonprofit. Anyone holding a
                member’s unlocked phone can still read the chat. Set messages to
                disappear unless{" "}
                <a href="#the-law" className={LINK}>
                  the law part above
                </a>{" "}
                says stop. Hide message text in notifications. Have an admin
                approve everyone who joins and keep a chat about anything risky
                small. Most people still need a phone number to sign up. Signal
                offers no member export either.
              </p>
            </div>
            <div>
              <h3 className={DOUBLE}>News</h3>
              <p>
                Start an email list with every address in the BCC line so nobody
                sees the others. The mail company still sees them all. Leave off
                anyone who asked to stay off the list. Keep your own copy of the
                addresses and you can change companies.
              </p>
            </div>
            <div>
              <h3 className={DOUBLE}>Money</h3>
              <p>
                Open a credit union account in the group’s name with two
                signers. Call first. Most will want a tax number, written rules
                and minutes that name the signers.
              </p>
            </div>
            <div>
              <h3 className={DOUBLE}>Hosting</h3>
              <p>
                Running your own server takes hours nobody has. Pay a{" "}
                <Whole>member-run</Whole> host like May First Movement
                Technology or a tech worker <Whole>co-op</Whole>.
              </p>
            </div>
          </div>
          <p
            className={`mt-[22px] max-md:max-w-[290px] lg:col-span-8 lg:col-start-4 lg:mt-0.5 lg:ml-[calc(34*var(--px))] ${DISPLAY}`}
          >
            We estimate twenty to a hundred dollars a month for everything in
            this part at 2026 prices.
          </p>
        </Columns>
      </Section>

      <Section
        from={22308}
        to={24338}
        line={15}
        phone={2965.8}
        tablet={3877}
        small={3056.7}
        className="bg-[#dcebcb] lg:bg-[linear-gradient(90deg,#dcebcb_50%,#fdeb8f_50%)] lg:large-text:bg-none lg:pb-9"
      >
        <Columns className="pt-7 lg:pt-10">
          <div className="pb-[22px] lg:col-span-6 lg:max-w-[calc(476*var(--px))] lg:pb-9 lg:large-text:[&>p]:max-w-none">
            <h2
              className={`text-[length:calc(62*var(--px))] leading-[0.88] lg:-ml-2 lg:text-[length:calc(100*var(--px))] ${TITLE} ${DOUBLE}`}
            >
              In a worker <br />
              <Whole>co-op</Whole> you <br />
              fired the boss
            </h2>
            <p className="mt-[18px] lg:mt-8 lg:max-w-[calc(440*var(--px))]">
              A <Whole>co-op</Whole> that delivers food or cleans houses can
              vote on the wages, the hours and who gets hired. It cannot call
              last month’s customers when the app has their names. The{" "}
              <Whole>co-op</Whole> gets the next address and the app takes a cut
              of every job.
            </p>
            <p className="mt-3 lg:max-w-[calc(440*var(--px))]">
              Delivery and <Whole>ride-hailing</Whole> apps can pay different
              workers different rates for the same work. The company’s software
              sets the rate and the workers cannot see how. Veena Dubal, a law
              professor, calls it algorithmic wage discrimination. A{" "}
              <Whole>co-op</Whole> that takes its work from an app votes on how
              to share out a rate it did not set.
            </p>
            <p
              className={`mt-[22px] max-md:max-w-[300px] max-lg:text-[41px]! lg:max-w-[calc(350*var(--px))] lg:mt-[calc(98*var(--px))] lg:-ml-2 lg:text-[length:calc(50*var(--px))]! ${DISPLAY}`}
            >
              If the app has the only list of your customers, the app has your{" "}
              <Whole>co-op</Whole>.
            </p>
            <Placed
              name="008-messenger"
              alt="A boy in a messenger’s cap sits on a bicycle, 1914."
              place={[20, 23754, 560, 516]}
              phone={[390, 303.9]}
              className={`max-lg:mt-[22px] ${BLEED}`}
            />
            <p
              className={`mt-2.5 max-lg:mr-[var(--r)] lg:mt-0 lg:large-text:mt-3 ${PLACED} ${CAPTION}`}
              style={at([64, 24274, 440, 38])}
            >
              Western Union messenger, Birmingham, Alabama, October 1914.
              Photograph by Lewis Hine.
            </p>
          </div>
          <div
            className={`max-lg:relative max-lg:before:absolute max-lg:before:inset-0 max-lg:before:-z-30 max-lg:before:bg-[#fdeb8f] max-lg:pt-5 max-lg:pr-9 max-lg:pb-[23px] max-lg:pl-[var(--m)] lg:col-span-6 lg:col-start-7 lg:ml-12 ${BLEED}`}
          >
            <Placed
              name="008-merry-go-round"
              alt="Model of a merry-go-round with a tall tent roof and carved horses."
              place={[262, 23024, 770, 764.3]}
              phone={[390, 407]}
              className={`max-lg:relative max-lg:-z-30 ${BLEED}`}
            />
            <p
              className={`max-lg:mr-[var(--r)] ${PLACED} ${CAPTION}`}
              style={at([664, 23804, 216, 38])}
            >
              Model of a <Whole>merry-go-round</Whole>, about 1890 to 1900.
              Smithsonian.
            </p>
            <h2
              id="the-customers"
              className={`whitespace-nowrap max-lg:mt-[50px] text-[length:calc(62*var(--px))] leading-[0.88] lg:text-[length:calc(100*var(--px))] lg:large-text:mt-8 ${TITLE} ${DOUBLE}`}
            >
              The <br className="min-[375px]:max-md:hidden" />
              customers <br />
              are the list
            </h2>
            <div className="mt-[17px] lg:mt-8 lg:ml-[calc(90*var(--px))] lg:large-text:ml-0">
              <p>
                Read the app’s rules before you hand anyone a card. Look for
                what they say about fees, booking outside the app and keeping
                customers’ details. A worker who breaks them can be cut off.
                That is a firing whatever the app calls it. A vote of the{" "}
                <Whole>co-op</Whole> does not change those rules or protect that
                worker, so talk it through together first.
              </p>
              <p className="mt-3">
                Where the rules allow it, ask each customer to book the next job
                with the <Whole>co-op</Whole>. Ask for their name and number on
                a slip of paper. Put the slip in the <Whole>co-op’s</Whole> own
                book that day. Do not copy it from the app unless the rules
                allow that. A number saved in one member’s phone leaves when
                that member does.
              </p>
              <p className="mt-[22px] lg:mt-[calc(23*var(--px))]">
                Or own the app together. Bike couriers in France, Spain, Germany
                and Denmark share one through CoopCycle. Customers in New York
                book house cleaners through Up &amp; Go, which the cleaners’{" "}
                <Whole>co-ops</Whole> own. The Center for Family Life in
                Brooklyn coordinated the work and another worker{" "}
                <Whole>co-op</Whole> built the software. Join a group of{" "}
                <Whole>co-ops</Whole> that has an app before you hire a
                developer.
              </p>
            </div>
            <Placed
              name="008-julia-obear"
              alt="Julia Obear in a messenger’s cap leans on the handlebars of a bicycle and laughs."
              place={[880, 23648, 390, 654.6]}
              phone={[270, 453.2]}
              className="max-lg:mt-[22px] max-lg:ml-[calc(110*var(--px)-var(--m))] max-lg:w-[calc(270*var(--px))]"
            />
            <p
              className={`max-lg:mr-[var(--r)] ${PLACED} ${CAPTION}`}
              style={at([664, 24274, 240, 57])}
            >
              Julia Obear, messenger at the headquarters of the National Woman’s
              Party, 21 October 1922.
            </p>
          </div>
        </Columns>
      </Section>

      <Section
        from={24338}
        to={26038}
        line={16}
        phone={964.8}
        tablet={1703}
        small={811.2}
        className="bg-[#fdeb8f] pb-[23px] lg:pb-6"
      >
        <Columns className="pt-[26px] lg:pt-[calc(23*var(--px))]">
          <h2
            className={`whitespace-nowrap text-[length:min(calc(64*var(--px)),112px)] leading-[0.86] lg:col-span-full lg:-ml-[calc(18*var(--px))] lg:text-[length:calc(176*var(--px))] lg:leading-[0.84] ${TITLE} ${CANON}`}
          >
            So the <br />
            members <br />
            pick one tool, <br />
            set a date and <br />
            <span className={`text-[0.75em] lg:text-[0.784em] ${BLACK}`}>
              go together
            </span>{" "}
            <br />
            that day.
          </h2>
        </Columns>
        <Placed
          name="008-lifting-off"
          alt="The crowd from the cover on its wooden wheel, tilted up and lifting off."
          place={[716, 24344, 560, 325.3]}
          phone={[390, 255.6]}
          className="max-lg:mt-[calc(20px-20*var(--px))]"
        />
        <div className="[--u:calc(100cqw/390)] max-lg:-mt-[calc(20*var(--u))] lg:mt-[calc(90*var(--px))] lg:[--u:calc(100cqw/1280)]">
          <div className="relative -z-30">
            <ZineArt
              name="008-empty-wheel"
              alt="The wheel from the cover with nobody on it. A ragged white shape is left where the crowd sat."
              size={[1280, 620]}
              phone={[390, 310]}
            />
          </div>
          <p
            className={`absolute left-1/2 -mt-[calc(212*var(--u))] -translate-x-1/2 text-center font-[family-name:var(--font-zine-press-heading)] text-[length:calc(27*var(--u))] leading-none tracking-[-0.03em] whitespace-nowrap lg:left-[calc(50%-41*var(--u))] lg:-mt-[calc(420*var(--u))] lg:text-[length:calc(58*var(--u))] lg:leading-[0.966] ${WORDS} large-text:text-[min(6.2cqw,48px)]`}
          >
            Do it while the
            <br />
            tool still works
            <br />
            and nobody
            <br />
            is in a hurry.
          </p>
        </div>
        <Columns>
          <p
            className={`max-lg:mr-[var(--r)] lg:col-span-4 lg:col-start-9 lg:mt-4 lg:ml-[calc(52*var(--px))] lg:w-[calc(330*var(--px))] ${CAPTION}`}
          >
            The wheel from the cover, Coney Island, about 1908, with the
            volvelle of 1474.
          </p>
        </Columns>
      </Section>

      <Section
        from={26038}
        to={28218}
        line={17}
        phone={3574}
        tablet={3392.3}
        small={3785.4}
        className="bg-[#fdeb8f] pb-[23px] lg:pb-6"
      >
        <div className="[--u:calc(100cqw/390)] lg:[--u:calc(100cqw/1280)]">
          <div className="relative -z-30 border-[#111111] max-[375px]:border-t-[44px]">
            <ZineArt
              name="008-moon-map"
              alt="Night. A map of the moon from 1647 fills the sky inside an orange tide table from 1589 and sinks behind a dark sea."
              size={[1280, 750]}
              phone={[390, 733.2]}
            />
          </div>
          <div className="absolute inset-x-0 top-0 text-[#fdeb8f] large-text:static large-text:bg-[#111111] large-text:px-5 large-text:py-6 md:large-text:px-8 lg2:large-text:px-16">
            <h2
              className={`absolute top-[calc(18*var(--u))] left-[calc(18*var(--u))] text-[length:calc(92*var(--u))] leading-[0.82] lg:top-[calc(34*var(--u))] lg:left-[calc(46*var(--u))] lg:text-[length:calc(206*var(--u))] large-text:static large-text:text-[min(11cqw,80px)] ${CANON}`}
            >
              Twelve <br />
              weeks
            </h2>
            <p className="absolute top-[calc(176*var(--u))] left-[var(--m)] right-9 lg:right-auto lg:top-[calc(432*var(--u))] lg:left-[calc(64*var(--u))] lg:w-[calc(444*var(--u))] lg:text-[length:calc(23*var(--u))] lg:leading-[1.35] large-text:static large-text:mt-4 large-text:w-auto">
              A group under thirty can be out in a month if the first count
              comes in. A bigger one should allow six weeks. Either way keep
              answering people in the old group for six weeks after.
            </p>
          </div>
          <div className="absolute inset-x-0 top-0 max-[375px]:top-11 font-[family-name:var(--font-zine-press-heading)] text-[19px] leading-[22px] tracking-[-0.02em] whitespace-nowrap lg:text-[length:calc(32*var(--u))] lg:leading-[1.125] [&>p]:absolute [&>p]:bg-[#fdeb8f] [&>p]:px-[9px] [&>p]:pt-[3px] [&>p]:pb-[5px] lg:[&>p]:px-[calc(14*var(--u))] lg:[&>p]:pt-[calc(3*var(--u))] lg:[&>p]:pb-[calc(8*var(--u))] large-text:static large-text:flex large-text:flex-wrap large-text:gap-x-3 large-text:px-5 large-text:pt-6 large-text:whitespace-normal large-text:[&>p]:static md:large-text:px-8 lg2:large-text:px-16">
            <p className="top-[calc(676*var(--u))] left-[calc(12*var(--u))] lg:top-[calc(660*var(--u))] lg:left-[calc(80*var(--u))]">
              The old room
            </p>
            <p className="top-[calc(520*var(--u))] left-[calc(150*var(--u))] lg:top-[calc(330*var(--u))] lg:left-[calc(920*var(--u))]">
              The new place
            </p>
          </div>
        </div>
        <Columns>
          <div className="mt-[26px] grid gap-[21.5px] min-[700px]:max-lg:mr-6 lg:col-span-full lg:mt-[calc(50*var(--px))] lg:grid-cols-[396fr_416fr_340fr] lg:grid-rows-[minmax(calc(185*var(--px)),auto)_minmax(calc(145*var(--px)),auto)_minmax(calc(70*var(--px)),auto)_auto] lg:gap-0 lg:large-text:block lg:large-text:[&_li]:mt-6 lg:large-text:[&_li]:max-w-none">
            <ol className="contents">
              {WEEKS.map(({ weeks, title, text, cell }) => (
                <li key={weeks} className={cell}>
                  <h3 className={HEAD}>
                    <span className={`mr-2 text-[0.96em] ${BLACK}`}>
                      {weeks}
                    </span>{" "}
                    {title}
                  </h3>
                  <p className="mt-1.5 lg:mt-2">{text}</p>
                </li>
              ))}
            </ol>
            <p className="lg:col-start-3 lg:row-start-4 lg:large-text:mt-6">
              Some people will drift. At each meeting ask who has gone quiet and
              call them. When someone new joins, ask to put them on your own
              list that day. Skip this and by next year the only full list is
              inside the new app.
            </p>
          </div>
          <div className="mt-[22px] min-[700px]:max-lg:mr-6 lg:col-span-9 lg:mt-3 lg:max-w-[calc(756*var(--px))]">
            <h3 className={HEAD}>The public page stays open.</h3>
            <p className="mt-1.5 lg:mt-2">
              Pin one post that says who you are and how to reach you. Nobody
              who comes looking for help should find an empty room.
            </p>
          </div>
          <PrintPart
            target="twelve-weeks"
            className={`mt-[22px] justify-self-end max-lg:mr-[var(--r)] lg:col-span-3 lg:mb-[calc(31*var(--px))] lg:self-end ${SOLID}`}
          >
            Print the twelve weeks
          </PrintPart>
          <ol
            id="twelve-weeks"
            className="mt-[22px] grid grid-cols-2 border-t border-l border-current md:grid-cols-3 print:m-0 print:grid-cols-4 max-lg:mr-[calc(var(--m)-36px)] lg:col-span-full lg:mt-[calc(21*var(--px))] lg:grid-cols-6 large-text:grid-cols-1 md:large-text:grid-cols-2 lg:large-text:grid-cols-3"
          >
            {Array.from({ length: 12 }, (_, week) => (
              <li
                key={week}
                className={`relative min-h-[215px] print:min-h-0 print:break-inside-avoid border-r border-b border-current px-3 pt-2.5 text-[14px] leading-[18px] md:min-h-[211px] lg:min-h-[calc(271*var(--px))] lg:px-4 lg:pt-3.5 lg:text-[length:max(12px,calc(16*var(--px)))] lg:leading-5 ${SANS}`}
              >
                <ZineArt
                  name={`008-week-${(week % 4) + 1}`}
                  alt=""
                  size={[52, 52]}
                  className="absolute top-2.5 right-3 w-9! lg:top-3.5 lg:right-4 lg:w-[calc(52*var(--px))]!"
                />
                <span
                  className={`block text-[34px] leading-9 lg:text-[length:calc(52*var(--px))] lg:leading-[calc(54*var(--px))] ${BLACK}`}
                >
                  {week + 1}
                </span>
                Date
                <Line
                  label={forms.date.replace("{week}", String(week + 1))}
                  className={`block h-[33px] w-full large-text:h-auto ${WRITING}`}
                />
                <RuledField
                  label={forms.notes.replace("{week}", String(week + 1))}
                  lines="min-h-[93px] lg2:min-h-[124px] print:min-h-[124px]"
                  className="mt-3 md:mt-2 lg:mt-[calc(13*var(--px))]"
                />
              </li>
            ))}
          </ol>
          <p
            className={`mt-[15px] max-lg:mr-[var(--r)] lg:col-span-full lg:mt-[calc(13*var(--px))] lg:max-w-[calc(1130*var(--px))] ${CAPTION}`}
          >
            The moons are rough and start at a new moon. <strong>Moon.</strong>{" "}
            Johannes Hevelius, 1647. <strong>Ring.</strong> Tide table, Martin
            Cortés, Arte de Navigation, London, 1589. <strong>Sea.</strong> Bent
            out of the print by James Gillray, 1793, in the whirlpool above.
          </p>
        </Columns>
      </Section>

      <Section
        from={28218}
        to={30388}
        line={18}
        phone={2404.4}
        tablet={1847}
        small={2378.9}
        className="bg-[#dcebcb] pb-[23px] lg:pb-8"
      >
        <div className="relative -z-30">
          <ZineArt
            name="008-committee"
            alt="Eight people sit and stand close round a table covered with papers in a plain room, 1939."
            size={[1280, 553]}
            phone={[390, 259.2]}
          />
        </div>
        <Columns
          id="questions-and-pledge"
          className="pt-3 lg:pt-[calc(27*var(--px))]"
        >
          <h2
            id="the-questions"
            className={`whitespace-nowrap text-[length:min(calc(64*var(--px)),126px)] leading-[0.82] print:text-[30pt] print:leading-none lg:col-span-full lg:-ml-[calc(18*var(--px))] lg:text-[length:calc(196*var(--px))] large-text:text-[min(7cqw,80px)] ${CANON}`}
          >
            Bring this to <br />
            the meeting
          </h2>
          <p className="mt-[22px] max-lg:mr-[var(--r)] lg:col-span-9 lg:mt-[calc(38*var(--px))] lg:max-w-[calc(760*var(--px))]">
            Give it an hour or two. One person writes. Use initials for people.
            Do not photograph the page. Keep it with the list.
          </p>
          <PrintPart
            target="questions-and-pledge"
            className={`mt-[22px] justify-self-end max-lg:mr-[var(--r)] lg:col-span-3 lg:mt-[calc(38*var(--px))] lg:self-start ${SOLID}`}
          >
            Print the questions
          </PrintPart>
          <ol className="mt-[22px] grid gap-[26px] md:max-lg:gap-y-7 print:mt-[8pt] print:mr-0 print:grid-cols-2 print:gap-y-[3pt] max-lg:mr-[calc(var(--m)-36px)] md:max-lg:grid-cols-2 md:max-lg:gap-x-6 lg:col-span-full lg:mt-[calc(46*var(--px))] lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-4 lg:gap-x-14 lg:gap-y-0 large-text:grid-cols-1! lg:large-text:grid-flow-row lg:large-text:grid-rows-none lg:large-text:gap-y-8">
            {QUESTIONS.map((question, index) => (
              <li
                key={index}
                className="text-[23px] leading-[25px] print:break-inside-avoid print:text-[14pt] print:leading-[15pt] md:max-lg:flex md:max-lg:flex-col md:max-lg:justify-between lg:min-h-[calc(197*var(--px))] lg:text-[length:calc(31*var(--px))] lg:leading-[calc(33*var(--px))] large-text:text-[min(6.2cqw,28px)] large-text:leading-[1.1]"
              >
                <div className="grid grid-cols-[42px_1fr] lg:min-h-[calc(69*var(--px))] lg:grid-cols-[calc(66*var(--px))_1fr] large-text:grid-cols-[auto_1fr] large-text:gap-x-3">
                  <span
                    aria-hidden="true"
                    className={`text-[34px] leading-[0.9] lg:text-[length:calc(52*var(--px))] large-text:text-[min(9cqw,34px)] ${BLACK}`}
                  >
                    {index + 1}
                  </span>
                  <label
                    htmlFor={`question-${index + 1}`}
                    className="font-[family-name:var(--font-zine-press-heading)] tracking-[-0.016em] text-balance"
                  >
                    {question}
                  </label>
                </div>
                <RuledField
                  id={`question-${index + 1}`}
                  lines="min-h-[93px] lg:max-lg2:min-h-[62px] print:min-h-[62px]"
                  className="mt-1 lg:mt-px"
                />
              </li>
            ))}
          </ol>
          <p
            className={`mt-[38px] text-wrap text-[length:calc(52*var(--px))] leading-[1.12] md:max-lg:mt-[35px] md:max-lg:text-[66px] md:max-lg:leading-[1.25] max-lg:mr-[calc(var(--m)-36px)] print:mt-[8pt] print:mr-0 print:text-[20pt] print:leading-[1.3] lg:col-span-full lg:mt-0 lg:-ml-1.5 lg:text-[length:calc(104*var(--px))] lg:leading-[1.1] large-text:text-[min(8.5cqw,60px)] ${DOUBLE}`}
          >
            We leave{" "}
            <Line
              label={forms.what}
              className={`w-full md:w-[5.6em] lg:w-[9.04em] print:w-[36%] ${PLEDGE}`}
            />{" "}
            on{" "}
            <Line
              label={forms.when}
              className={`w-full md:w-[3.2em] lg:w-[3.84em] print:w-[26%] ${PLEDGE}`}
            />{" "}
            <br className="max-lg:hidden" />
            if{" "}
            <Line
              label={forms.howMany}
              className={`w-[3.2em] md:w-[4em] lg:w-[3.84em] print:w-[10%] ${PLEDGE}`}
            />{" "}
            of us <Whole>say yes.</Whole>
          </p>
        </Columns>
        <Columns>
          <p
            className={`mt-6 max-lg:mr-[var(--r)] lg:col-span-full lg:mt-[calc(57*var(--px))] ${CAPTION}`}
          >
            Work committee of the Mexican pecan workers union, San Antonio,
            Texas, March 1939. Photograph by Russell Lee.
          </p>
        </Columns>
      </Section>

      <Section
        from={30388}
        to={32538}
        line={19}
        phone={2924.6}
        tablet={2716.8}
        small={3306.2}
        className="bg-[#fdeb8f]"
      >
        <Columns className="pt-7 lg:gap-x-9 lg:pt-6">
          <h2
            className={`whitespace-nowrap text-[length:min(calc(92*var(--px)),160px)] leading-[0.82] lg:col-span-full lg:-ml-5 lg:text-[length:calc(300*var(--px))] large-text:text-[min(11cqw,90px)] ${CANON}`}
          >
            Pass it on
          </h2>
          <div className="max-lg:contents lg:col-span-4 lg:mt-20 lg:large-text:*:mt-8 lg:large-text:*:max-w-none">
            <div className="mt-[22px] text-[21px] leading-[27px] max-lg:mr-[var(--r)] lg:mt-0 lg:max-w-[calc(350*var(--px))] lg:text-[length:calc(26*var(--px))] lg:leading-8">
              <p>
                When your group has left one tool tell another group how it
                went. Free for anyone to take and copy.
              </p>
              <p className="mt-[22px] lg:mt-8">
                We means prefigure.coop. We read the prices and the help pages
                we could find in December 2026. We did not test every export so
                press the button yourself. Laws differ by state.
              </p>
              <p className="mt-3">This is not legal advice.</p>
            </div>
            <div
              className={`max-lg:order-3 lg:mt-21 lg:max-w-[calc(340*var(--px))] ${PASS}`}
            >
              <h3 className={HEADING}>Sources</h3>
              <ul className={`mt-1.5 grid gap-2.5 lg:mt-2 ${CAPTION}`}>
                {SOURCES.map((source, index) => (
                  <li key={index}>{source}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="max-lg:contents lg:col-span-4 lg:mt-20 lg:large-text:*:mt-8 lg:large-text:*:max-w-none">
            <div
              className={`max-lg:order-1 lg:max-w-[calc(340*var(--px))] ${PASS}`}
            >
              <h3 className={HEADING}>Read</h3>
              <ul className="mt-1.5 grid gap-2.5 lg:mt-2">
                <li>
                  Cory Doctorow, <em>Enshittification.</em> 2025.
                </li>
                <li>
                  Rebecca Giblin and Cory Doctorow,{" "}
                  <em>Chokepoint Capitalism.</em> 2022.
                </li>
                <li>
                  Jo Ann Robinson,{" "}
                  <em>
                    The Montgomery Bus Boycott and the Women Who Started It.
                  </em>{" "}
                  1987.
                </li>
                <li>
                  Veena Dubal, <em>On Algorithmic Wage Discrimination.</em>{" "}
                  2023.
                </li>
              </ul>
            </div>
            <div
              id="pictures"
              className={`max-lg:order-4 lg:mt-45 lg:max-w-[calc(340*var(--px))] ${PASS}`}
            >
              <h3 className={HEADING}>Pictures</h3>
              <div className={`mt-1.5 grid gap-2.5 lg:mt-2 ${CAPTION}`}>
                <p>
                  Numbers alone are items in the Library of Congress. Wheel,{" "}
                  <a href="https://www.loc.gov/item/96500752/" className={LINK}>
                    96500752
                  </a>
                  . Volvelle,{" "}
                  <a
                    href="https://www.loc.gov/item/2007681105/"
                    className={LINK}
                  >
                    2007681105
                  </a>
                  . Moon map,{" "}
                  <a href="https://www.loc.gov/item/92516555/" className={LINK}>
                    92516555
                  </a>
                  . Orrery,{" "}
                  <a
                    href="https://www.loc.gov/item/2006691765/"
                    className={LINK}
                  >
                    2006691765
                  </a>
                  . Gillray,{" "}
                  <a href="https://www.loc.gov/item/94509857/" className={LINK}>
                    94509857
                  </a>
                  . Eclipse,{" "}
                  <a
                    href="https://www.loc.gov/item/2018694899/"
                    className={LINK}
                  >
                    2018694899
                  </a>
                  . Halley,{" "}
                  <a href="https://www.loc.gov/item/97506746/" className={LINK}>
                    97506746
                  </a>
                  . Skaters,{" "}
                  <a
                    href="https://www.loc.gov/item/2017788735/"
                    className={LINK}
                  >
                    2017788735
                  </a>
                  . Girls,{" "}
                  <a
                    href="https://www.loc.gov/item/2014702818/"
                    className={LINK}
                  >
                    2014702818
                  </a>
                  . Shafter,{" "}
                  <a
                    href="https://www.loc.gov/item/2017770939/"
                    className={LINK}
                  >
                    2017770939
                  </a>
                  . Jupiter,{" "}
                  <a
                    href="https://www.loc.gov/item/2018694885/"
                    className={LINK}
                  >
                    2018694885
                  </a>
                  . Messengers,{" "}
                  <a
                    href="https://www.loc.gov/item/2018677706/"
                    className={LINK}
                  >
                    2018677706
                  </a>{" "}
                  and{" "}
                  <a href="https://www.loc.gov/item/92522519/" className={LINK}>
                    92522519
                  </a>
                  . Tide table,{" "}
                  <a
                    href="https://www.loc.gov/item/2004667635/"
                    className={LINK}
                  >
                    2004667635
                  </a>
                  . Meeting,{" "}
                  <a
                    href="https://www.loc.gov/item/2017782525/"
                    className={LINK}
                  >
                    2017782525
                  </a>
                  .
                </p>
                <p>
                  Bus, National Archives,{" "}
                  <a
                    href="https://catalog.archives.gov/id/596069"
                    className={LINK}
                  >
                    596069
                  </a>
                  .
                </p>
                <p>
                  The small pictures beside the tools. Moon map, card wheel,
                  volvelle and colander. Trouvelot’s Saturn,{" "}
                  <a
                    href="https://www.loc.gov/item/2018694886/"
                    className={LINK}
                  >
                    2018694886
                  </a>
                  , Mars,{" "}
                  <a
                    href="https://www.loc.gov/item/2018694896/"
                    className={LINK}
                  >
                    2018694896
                  </a>{" "}
                  and Mare Humorum,{" "}
                  <a
                    href="https://www.loc.gov/item/2018694898/"
                    className={LINK}
                  >
                    2018694898
                  </a>
                  .
                </p>
                <p>
                  The card wheel and the revolving door are US patents{" "}
                  <a
                    href="https://patents.google.com/patent/US2731966A/en"
                    className={LINK}
                  >
                    2,731,966
                  </a>{" "}
                  and{" "}
                  <a
                    href="https://patents.google.com/patent/US387571A/en"
                    className={LINK}
                  >
                    387,571
                  </a>
                  .
                </p>
                <p>
                  Pins, kettle, colander and <Whole>merry-go-round</Whole>,
                  Smithsonian.
                </p>
              </div>
            </div>
          </div>
          <div className="max-lg:contents lg:col-span-4 lg:mt-20 lg:large-text:*:mt-8 lg:large-text:*:max-w-none">
            <div className={`max-lg:order-2 ${PASS}`}>
              <AlsoInAnthology
                number="008"
                headingClassName={HEADING}
                listClassName="mt-1.5 grid gap-2 text-[20px] leading-6 lg:mt-2 lg:text-[length:calc(22*var(--px))] lg:leading-[calc(26*var(--px))] max-md:large-text:text-[17px] [&_a]:flex"
                numberClassName={`w-[58px] shrink-0 text-[19px] lg:text-[length:calc(21*var(--px))] large-text:mr-3 large-text:w-auto ${BLACK}`}
              />
            </div>
            <div
              className={`max-lg:order-5 lg:mt-[calc(43*var(--px))] ${PASS}`}
            >
              <p
                className={`min-[375px]:max-lg:whitespace-nowrap large-text:whitespace-normal ${DISPLAY}`}
              >
                Could We Leave <br className="min-[375px]:hidden" />
                Tomorrow?
              </p>
              <p className="mt-3">
                CommunityRule Anthology 008. By prefigure.coop. 2027.
              </p>
              <p className="mt-3">
                Free for anyone to copy, retype and translate. Licensed under{" "}
                <a
                  href="https://creativecommons.org/licenses/by-sa/4.0/"
                  className={LINK}
                >
                  CC BY-SA 4.0
                </a>
                . Write your Rule at{" "}
                <a href="https://communityrule.info" className={LINK}>
                  communityrule.info
                </a>
                .
              </p>
            </div>
          </div>
        </Columns>
        <ZineGrid className="pt-[22px] md:max-lg:px-[var(--m)] lg:pt-0 lg:max-lg2:px-16">
          <div
            className={`px-[22px] pt-[22px] pb-[26px] lg:pb-0 lg:col-span-5 lg:mt-[calc(86*var(--px))] lg:mb-10 lg:h-[calc(348*var(--px))] lg:w-[calc(430*var(--px))] lg:px-[calc(34*var(--px))] lg:pt-[calc(34*var(--px))] lg:large-text:col-span-full lg:large-text:mt-8 lg:large-text:h-auto lg:large-text:w-auto lg:large-text:pb-8 ${BAND}`}
          >
            <p
              id="could-we-leave"
              className={`text-[44px] leading-[0.95] lg:text-[length:calc(76*var(--px))] lg:leading-[0.92] lg:tracking-[-0.025em] large-text:text-[min(7.5cqw,44px)] ${DOUBLE}`}
            >
              Could we <br className="min-[375px]:max-lg:hidden" />
              leave <br className="md:max-lg:hidden" />
              tomorrow?
            </p>
            <div
              role="group"
              aria-labelledby="could-we-leave"
              className="mt-2 flex gap-[calc(34px+0.21em)] font-[family-name:var(--font-zine-press-heading)] text-[34px] leading-10 lg:mt-2.5 lg:text-[length:calc(48*var(--px))] lg:leading-[calc(54*var(--px))] large-text:flex-wrap large-text:text-[min(7.5cqw,34px)]"
            >
              {["Yes", "No"].map((answer) => (
                <label key={answer} className="flex items-center gap-2">
                  <Tick />
                  {answer}
                </label>
              ))}
            </div>
          </div>
        </ZineGrid>
        <Placed
          name="008-goodbye"
          alt="The crowd from the cover on its wheel, on its way off the right side of the page."
          place={[560, 31818, 960, 559.3]}
          phone={[390, 250.5]}
          className="max-lg:mt-[calc(30px+40*var(--px))] max-lg:pb-[calc(75*var(--px))]"
        />
      </Section>
    </ZinePage>
  );
}
