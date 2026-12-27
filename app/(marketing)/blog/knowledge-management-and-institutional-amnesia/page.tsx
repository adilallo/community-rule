import {
  EB_Garamond,
  Instrument_Sans,
  Sorts_Mill_Goudy,
} from "next/font/google";
import type { ReactNode } from "react";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

const words = Sorts_Mill_Goudy({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-sorts",
});
const digits = EB_Garamond({
  subsets: ["latin"],
  variable: "--font-eb-garamond",
});
const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
});

export const metadata = zineMetadata("004");

const DIGITS = "font-[family-name:var(--font-eb-garamond)]";
const SANS = "font-[family-name:var(--font-instrument)] font-medium";
const LABEL = `text-[14px] leading-[18px] font-semibold! lg:text-[16px] lg:leading-[21px] ${SANS}`;
const CAPTION = `text-[15px] leading-[21px] lg:text-[17px] lg:leading-6 ${SANS}`;
const SMALL = `text-[14px] leading-[18px] lg:text-[16px] lg:leading-[21px] ${SANS}`;
const TITLE =
  "text-[length:calc(84*var(--px))] leading-[0.833] tracking-[-0.025em] lg:text-[length:calc(190*var(--px))] lg:leading-[0.79]";
const H3 =
  "text-[32px] leading-[35px] tracking-[-0.01em] lg:text-[44px] lg:leading-[46px]";
const TEXT = "flex flex-col gap-[19px] lg:gap-[21px]";
const THREE =
  "mt-[26px] grid gap-x-6 gap-y-[19px] lg:col-span-full lg:mt-14 lg:grid-cols-3";
const THREE_SMALL = `text-[19px] leading-[27px] ${THREE}`;
const SECTION = "pt-28 lg:pt-48";
const HEAD = `text-[14px] leading-[18px] ${SANS}`;
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const FIVE = 5;

/** Who knows each thing. After the fifth person left, some rows have nobody. */
const KNOWN: { thing: string; people: number[] }[] = [
  { thing: "how the pickup runs", people: [2, FIVE] },
  { thing: "who to call when the truck breaks down", people: [FIVE] },
  { thing: "the books", people: [FIVE] },
  { thing: "how to open the space", people: [1, 3, FIVE, 6] },
  { thing: "how invoices go out", people: [FIVE] },
  { thing: "why the group turned down a grant", people: [FIVE] },
  { thing: "how the last fight ended", people: [FIVE, 7] },
  { thing: "the permits", people: [FIVE] },
];
const PEOPLE = [1, 2, 3, 4, FIVE, 6, 7];

const CONTENTS: { title: string; href: string; parts?: string }[] = [
  { title: "The Person Who Knew", href: "#start" },
  {
    title: "Where memory leaks",
    href: "#where-memory-leaks",
    parts:
      "One person · no time to teach · the group chat · someone else’s account · the why",
  },
  {
    title: "How, why and who",
    href: "#how-why-and-who",
    parts: "The how · the why · the who · forget on purpose",
  },
  {
    title: "Side by side",
    href: "#side-by-side",
    parts:
      "A second holder for every key · rotate · introduce at the door · explain one thing · a letter to the next holder",
  },
  { title: "Cards to copy", href: "#cards-to-copy" },
  {
    title: "Paper",
    href: "#paper",
    parts:
      "The binder · the decision log · dates on paper · your Rule · what the law requires",
  },
  {
    title: "Tools",
    href: "#tools",
    parts:
      "The chat · the drive · the lottery test · a co-op host · the steward",
  },
  {
    title: "Half an hour",
    href: "#half-an-hour",
    parts: "The questions · change one thing",
  },
];

const QUESTIONS = [
  "What are three things only one person here knows how to do?",
  "Who learns each one and by what date?",
  "Without asking the person who proposed it, can anyone say why the group made its last big decision?",
  "Who here is carrying a job alone and close to quitting?",
  "Where do the how and the why live today, and who is the steward?",
  "What does the group keep about people, and when does it go?",
];

/** The figures of the words' own typeface hang below the line. */
function Digits({ children }: { children: ReactNode }) {
  return <span className={DIGITS}>{children}</span>;
}

function Field({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <p className={`flex items-end gap-3 lg:gap-[11px] ${LABEL} ${className}`}>
      <span className="shrink-0">{label}</span>
      <Blank className="min-h-10 min-w-0 grow" />
    </p>
  );
}

function DecisionCard({ hill }: { hill: number }) {
  return (
    <li className="relative border border-current px-4 pt-[44px] pb-[31px]">
      <ZineArt
        name={`004-card-hill-${hill}`}
        alt=""
        size={[44, 54]}
        className="absolute top-2 right-3 w-11!"
      />
      <Field label="Date" className="mr-[60px]" />
      <p className={`mt-3 ${LABEL}`}>
        What we decided
        <Blank className="block! min-h-[63px] w-full lg:min-h-[69px]" />
      </p>
      <p className="mt-[21px] text-[58px] leading-[56px] tracking-[-0.02em] lg:mt-[19px] lg:text-[84px] lg:leading-[76px]">
        Why
        <Blank className="mt-[5px] block! min-h-[63px] w-full lg:mt-[7px] lg:min-h-[69px]" />
      </p>
      <Field label="Who does it" className="mt-3" />
      <Field label="Who checks" className="mt-3" />
      <Field label="Review on" className="mt-3" />
    </li>
  );
}

export default function ThePersonWhoKnew() {
  return (
    <ZinePage
      number="004"
      className={`${words.variable} ${digits.variable} ${sans.variable} font-[family-name:var(--font-sorts)] text-[19px] leading-[27px] text-[#141517] lg:text-[21px] lg:leading-[30px] [&_em]:text-[1.1em]`}
    >
      <div className="relative [--u:calc(100cqw/390)] lg:[--u:calc(100cqw/1280)]">
        <ZineArt
          name="004-cover"
          alt="A hill drawn in contour lines that also reads as a thumbprint. A small black triangle marks the top. One dashed route winds up to it from the bottom edge."
          size={[1280, 720]}
          phone={[390, 560]}
          first
        />
        <h1 className="absolute top-[calc(33.6*var(--u))] left-[calc(20*var(--u))] text-[length:calc(72*var(--u))] leading-[0.917] tracking-[-0.03em] whitespace-nowrap lg:top-[calc(60.9*var(--u))] lg:left-[calc(48*var(--u))] lg:text-[length:calc(212*var(--u))] lg:leading-[0.906]">
          The Person <br />
          Who Knew
        </h1>
        <p className="mx-5 mt-5 text-[29px] leading-8 lg:absolute lg:top-[calc(580*var(--u))] lg:left-[calc(64*var(--u))] lg:m-0 lg:text-[length:calc(38*var(--u))] lg:leading-[1.026] lg:whitespace-nowrap">
          When one person leaves,
          <br />
          how much of your
          <br />
          group goes with them?
        </p>
        <p
          className={`absolute top-[calc(496*var(--u))] left-[calc(20*var(--u))] text-[length:calc(14*var(--u))] leading-[1.286] font-semibold! lg:top-[calc(655*var(--u))] lg:right-[calc(64*var(--u))] lg:left-auto lg:text-right lg:text-[length:calc(16*var(--u))] lg:leading-[1.3125] ${SANS}`}
        >
          By prefigure.coop <br />
          CommunityRule <br className="lg:hidden" />
          Anthology 004
        </p>
      </div>

      <ZineGrid className="pt-12 lg:pt-[47px]">
        <figure className="lg:col-span-full">
          <span
            role="img"
            className="sr-only"
            aria-label="Seven small hills across the top, one for each person, and eight things the group knows down the side. One hill is marked beside all eight, five of them beside nobody else. Those five hold a question mark."
          />
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_66.04%] lg:items-end">
            <div>
              <figcaption className={CAPTION}>
                <strong className="font-bold">fig. 1 · who knows what</strong>
                <br />
                Eight things the group knows, five held by one member
              </figcaption>
              <p className={`mt-3.5 font-bold! ${CAPTION}`}>
                the week after they left
              </p>
            </div>
            <div aria-hidden="true" className="mt-2.5 grid grid-cols-7">
              {PEOPLE.map((person) => (
                <ZineArt
                  key={person}
                  name={`004-hill-${person}`}
                  alt=""
                  size={[72, 72]}
                  className="mx-auto w-12! lg:w-[72px]!"
                />
              ))}
            </div>
          </div>
          <ul className="mt-2 border-b border-current lg:mt-0">
            {KNOWN.map(({ thing, people }) => (
              <li
                key={thing}
                className="border-t border-current lg:grid lg:h-[61px] lg:grid-cols-[minmax(0,1fr)_66.04%] lg:items-center"
              >
                <span
                  className={`block pt-2 text-[15px] leading-5 font-semibold! lg:p-0 lg:text-[18px] lg:leading-[23px] ${SANS}`}
                >
                  {thing}
                </span>
                <span
                  aria-hidden="true"
                  className="grid h-[54px] grid-cols-7 place-items-center lg:h-[60px]"
                >
                  {PEOPLE.map((person) =>
                    people.includes(person) ? (
                      <span key={person} className="relative">
                        <ZineArt
                          name={`004-hill-${person}`}
                          alt=""
                          size={[72, 72]}
                          className="w-[40.6px]! lg:w-[55.3px]!"
                        />
                        {people.length === 1 ? (
                          <span className="absolute inset-0 flex items-center justify-center text-[15px] lg:text-[20px]">
                            ?
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span
                        key={person}
                        className="size-1 rounded-full bg-current"
                      />
                    ),
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p
            className={`mt-3.5 flex flex-wrap items-center gap-x-3 lg:gap-x-9 ${SMALL}`}
          >
            <span
              className={`text-[64px] leading-none font-normal lg:-mr-6 lg:text-[96px] lg:leading-[90px] ${DIGITS}`}
            >
              5
            </span>{" "}
            <span>known to nobody else</span>{" "}
            <span className="max-lg:w-full">
              and gone when that person goes
            </span>
          </p>
        </figure>

        <ol className="relative mt-[83px] flex flex-col gap-[25px] lg:col-span-full lg:mt-[118px] lg:grid lg:grid-cols-4 lg:gap-x-6 lg:gap-y-7">
          {CONTENTS.map(({ title, href, parts }) => (
            <li
              key={href}
              className="relative pl-8 before:absolute before:top-1 before:left-0 before:size-3 before:rounded-full before:bg-current lg:border-t-3 lg:border-current lg:pt-[27px] lg:pl-0 lg:before:-top-2.5 lg:before:size-[17px]"
            >
              <a
                href={href}
                className="block text-[25px] leading-7 focus-visible:outline-2 focus-visible:outline-current lg:text-[28px] lg:leading-8"
              >
                {title}
              </a>
              {parts ? (
                <span
                  className={`mt-[9px] block text-[14px] leading-5 lg:text-[16px] lg:leading-[21px] ${SANS}`}
                >
                  {parts}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </ZineGrid>

      <ZineGrid className="pt-19 lg:pt-24">
        <h2
          id="start"
          className="text-[32px] leading-[35px] tracking-[-0.01em] lg:col-span-7 lg:text-[length:calc(80*var(--px))] lg:leading-[0.9875] lg:tracking-[-0.02em]"
        >
          If the member who set up your shared drive won the lottery tomorrow,
          could the rest of the group open the drive and move everything out?
        </h2>
        <div
          className={`mt-[26px] lg:col-span-5 lg:col-start-8 lg:mt-2.5 ${TEXT}`}
        >
          <p>
            People rarely leave by winning the lottery. They burn out, fall ill,
            move away or get pushed out. When the member who ran the pickup
            goes, the group finds out what only that member knew. Questions come
            up that nobody can answer. Who renews the permits? Who do we call
            when the truck breaks down? Why did we turn down that grant? Fig.{" "}
            <Digits>1</Digits> is that week, with a question mark on five of its
            eight rows.
          </p>
          <p>
            Most of what a group knows is never written down. Only the person
            who does the job knows it. The Denver group in{" "}
            <ZineLink number="006">
              <Digits>006</Digits> Nobody Is the Group
            </ZineLink>{" "}
            ran fewer food pickups after the one organizer who knew them quit. A
            mutual aid group can lose that knowledge in a season as volunteers
            come and go, while a worker co-op loses it slowly, through a
            bookkeeper with no time to teach.
          </p>
          <p>
            The person who remembers holds power over everyone who has to ask.
            That power also traps the one who knows. They can never take a month
            off.
          </p>
          <p>
            One fix looks easy. Keep every message and every neighbor’s need on
            a company’s servers. That cures forgetting and hands the company a
            file on every neighbor who ever asked the group for anything. Google
            and Meta make their money from knowing about people. Any host can be
            ordered to hand its files over.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2
          id="where-memory-leaks"
          className="text-[length:calc(58*var(--px))] leading-[0.897] tracking-[-0.025em] lg:col-span-5 lg:text-[length:calc(100*var(--px))] lg:leading-[0.9]"
        >
          Where <br />
          memory{" "}
          <span className="mt-2.5 block text-[length:calc(128*var(--px))] leading-[0.953] tracking-[-0.011em] lg:-mt-[18px] lg:-ml-2 lg:text-[length:calc(226*var(--px))] lg:leading-[0.947]">
            leaks
          </span>
        </h2>
        <figure className="mt-4 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <ZineArt
            name="004-leaks"
            alt="The hill lines broken by five bare patches, numbered one person, no time to teach, the group chat, someone else’s account and the why. The dashed route goes from one to the next."
            size={[662, 1008.8]}
            phone={[350, 533.3]}
          />
          <figcaption className="sr-only">
            years later the old fight comes back
          </figcaption>
        </figure>
        <div className={`mt-[26px] lg:col-span-5 lg:mt-[18px] lg:pr-6 ${TEXT}`}>
          <p>
            <em>One person.</em> A job only one member knows leaves the group
            when that member does. Fix this leak first.
          </p>
          <p>
            <em>No time to teach.</em> A member who knows payroll can run it
            faster than they can teach it, so the teaching waits for a quiet
            month that never comes. In a worker buyout the same gap opens when
            the retiring owner is the only one who knows how the business runs.
            The workers buying in can write teaching hours into the sale
            contract.
          </p>
          <p>
            <em>The group chat.</em> The group talks in the chat, so that is
            where its knowledge ends up, buried between a meme and a question
            about parking. Nobody finds it again. A new member cannot read two
            years of messages to learn why the group made a decision before they
            joined.
          </p>
          <p>
            <em>Someone else’s account.</em> The shared drive often sits in the
            personal account of whoever started the group, and the group loses
            it the day that member leaves or the company closes the account.
            Move it to a group account with two holders, as{" "}
            <ZineLink number="002">
              <Digits>002</Digits> Who Holds the Keys
            </ZineLink>{" "}
            shows.
          </p>
          <p>
            <em>The why.</em> On the day the group makes a rule, everyone in the
            room knows the reason, so nobody writes it down. Years later the
            rule looks pointless to newer members. They undo it, and the old
            fight comes back.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 id="how-why-and-who" className="sr-only">
          How, why and who
        </h2>
        <figure className="lg:col-span-full">
          <ZineArt
            name="004-map"
            alt="A framed map with the words How and Why on it and a route between them. The word Who stands outside the frame beside a small black hill. An arrow says almost nothing crosses. One black square on the map is the one record kept about harm."
            size={[1152, 612]}
            phone={[350, 596]}
          />
          <ul className="sr-only">
            <li>archive that outlasts today’s members</li>
            <li>one record kept about harm kept as the Rule says</li>
            <li>roster held by today’s members</li>
          </ul>
          <figcaption className="sr-only">fig. 3</figcaption>
        </figure>
        <div className={`mt-[26px] lg:col-span-5 lg:mt-13 ${TEXT}`}>
          <p>
            Most groups keep everything they know in one pile, spread across the
            chat and a few people’s heads. Split it into the steps, the reasons
            and the people, which this zine calls the how, the why and the who.
          </p>
          <p>
            <em>The how.</em> Write down how to open the space, send invoices
            and book the van, as steps a new member could follow with someone
            beside them the first time. The pages go in the binder by the door.
          </p>
          <p>
            <em>The why.</em> Write each decision and its reason on a card like
            those in{" "}
            <a href="#cards-to-copy" className={LINK}>
              Cards to copy
            </a>
            , the day the group makes it.
          </p>
        </div>
        <div
          className={`mt-[19px] lg:col-span-6 lg:col-start-7 lg:mt-13 ${TEXT}`}
        >
          <p>
            <em>The who.</em> Names, addresses, needs and what someone said in a
            hard meeting can all hurt someone if they get out, and most apps
            keep them without being asked. Still, a neighbor who needs the
            low-sodium box and cannot do stairs should not have to explain that
            to every new volunteer.
          </p>
          <p>
            So the group keeps two separate places. The roster holds the who,
            kept current by the members doing the work today. It lists only
            first names, a way to reach each person and their needs, and
            everyone on it has agreed to be there. The archive holds the how and
            the why. It is the binder, the log and one locked box, which can be
            an encrypted file or a locked drawer. The only records about people
            in it are the harm and hearing notes below, the map from{" "}
            <ZineLink number="007">
              <Digits>007</Digits> How Chaos Concentrates Control
            </ZineLink>{" "}
            and what the law requires in{" "}
            <a href="#paper" className={LINK}>
              Paper
            </a>
            .
          </p>
        </div>
        <h3 className="mt-[26px] text-[32px] leading-[35px] tracking-[-0.01em] lg:col-span-5 lg:mt-13 lg:text-[46px] lg:leading-[47px]">
          Write down the how and the why. Leave the who with the members doing
          the work.
        </h3>
        <p className="mt-[26px] lg:col-span-6 lg:col-start-7 lg:mt-13">
          <em>Forget on purpose.</em> Keep no ongoing file of members’
          conflicts, with two exceptions. The first is the law. In a worker
          co-op, employment law can set a minimum time to keep complaint and
          discipline records, longer once someone files a charge. The second is
          a short note of a harm and what the group decided, kept as long as the
          Rule says. The people named to hear conflicts in{" "}
          <ZineLink number="005">
            <Digits>005</Digits> The Smallest Room
          </ZineLink>{" "}
          write it and keep it in the locked box with their hearing notes. The
          person harmed reads it first. The people who wrote it then tell the
          person it is about what they are said to have done and what was
          decided. They do not show the note unless the law requires it.
        </p>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 id="side-by-side" className={`lg:col-span-full ${TITLE}`}>
          Side by <br className="lg:hidden" />
          side
        </h2>
        <ZineArt
          name="004-side-by-side"
          alt="Two hills stand next to each other, one orange and one black."
          size={[466, 411]}
          phone={[320, 239.8]}
          className="max-w-[320px] lg:col-span-5 lg:mt-23 lg:max-w-none"
        />
        <div
          className={`mt-[26px] lg:col-span-6 lg:col-start-7 lg:mt-23 ${TEXT}`}
        >
          <p>
            Every important job needs a second holder learning beside the first.
            Start with the money. One member who does the books alone can keep a
            co-op running for years, and when that member gets sick nobody else
            knows how to pay the bills. Put a second member beside the
            bookkeeper to learn the job while the bookkeeper is there to ask.
            Give two members access to the money wherever it sits, and read the
            monthly numbers aloud at a meeting so nobody has to ask.
          </p>
          <p>
            Then rotate the meeting roles, the facilitator and the note taker
            first. Give most roles a term and put the handoff on the calendar
            while the last person to do it is still around to ask. The books and
            the permits can keep long terms, and your only attorney may always
            do the legal work. Each still gets a second holder.
          </p>
        </div>
        <figure className="mt-[26px] lg:col-span-full lg:mt-14">
          <ZineArt
            name="004-handoff"
            alt="Two routes run beside each other, one orange and one dashed. They cross at rotate and are joined at each step. The one who knows has a solid dot and the learner an open one, until both are solid at the letter. At the last step the orange route ends and the other goes on as a solid line."
            size={[1152, 216]}
            phone={[350, 500]}
          />
          <figcaption className="sr-only">
            fig. 4 one who knows and one learning
          </figcaption>
          <ol className="sr-only">
            <li>a second holder for every key</li>
            <li>rotate</li>
            <li>introduce at the door</li>
            <li>explain one thing. the meeting</li>
            <li>a letter to the next holder</li>
          </ol>
        </figure>
        <div className={THREE_SMALL}>
          <p>
            <em>Introduce the second volunteer at each neighbor’s door.</em> A
            driver who burns out may give no notice, so a second volunteer rides
            each delivery route every month or two. Ask each neighbor before
            bringing anyone new. The driver introduces the second volunteer to
            each neighbor who agrees. The neighbor hears what the driver tells
            the new volunteer and can correct it.
          </p>
          <p>
            <em>Explain one thing at every meeting.</em> Give one member the
            first ten minutes to explain how one job works or why the group
            decided something. Then take questions. Teach one job until someone
            else could do it. Only then start the next. Members who work by chat
            can post a voice memo and a short written summary. Keep the summary
            on a card.
          </p>
          <p>
            <em>Write a letter to the next holder.</em> A member leaving a role
            writes one page in their own words. It says who to call, names the
            mistake the next person will be tempted to make and gives the
            reasons a checklist leaves out. Sign it, date it and file it in the
            binder.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 id="cards-to-copy" className={`lg:col-span-full ${H3}`}>
          Cards to copy
        </h2>
        <ul className="mt-[30px] grid gap-x-6 gap-y-11 lg:col-span-full lg:mt-11 lg:grid-cols-2 lg:gap-y-16">
          {[1, 2, 3, 4].map((hill) => (
            <DecisionCard key={hill} hill={hill} />
          ))}
        </ul>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <div className="lg:col-span-5">
          <h2 id="paper" className={TITLE}>
            Paper
          </h2>
          <div className={`mt-[26px] lg:mt-[62px] ${TEXT}`}>
            <p>
              <em>Keep a binder in the room.</em> It holds the how and the why
              on paper where the work happens, so someone who shows up on a
              Saturday knowing nothing can open it and start. A binder can burn.
              Keep a second copy somewhere else, and keep door codes and
              passwords out of both. A group with no room keeps its binder in a
              bag that moves with the member on shift.
            </p>
            <p>
              <em>Log every decision on a card.</em> Each card carries the same
              six fields as the log in{" "}
              <ZineLink number="001">
                <Digits>001</Digits> Roles, Yes. Bosses, No
              </ZineLink>
              . At the first meeting after the review date on a card, the group
              reads it aloud and keeps, changes or drops the decision. Once a
              year read the whole stack. For each decision nobody follows, end
              it on purpose or agree to it again.
            </p>
          </div>
        </div>
        <figure className="mt-[26px] lg:col-span-6 lg:col-start-7 lg:mt-0">
          <ZineArt
            name="004-log"
            alt="Six points on a short route, date, what we decided, why, who does it, who checks and review on. A dashed line loops from the last back to the first. Below, an orange card lies on a tall stack of paper."
            size={[564, 710]}
            phone={[350, 448.8]}
          />
          <figcaption className="sr-only">fig. 5</figcaption>
          <ul className="sr-only">
            <li>
              <strong>later</strong> read aloud at the first meeting after that
              date
            </li>
            <li>one card per decision</li>
            <li>the log sits on top of the minutes</li>
          </ul>
        </figure>
        <div className={THREE_SMALL}>
          <p>
            <em>Date every paper about people.</em> That covers attendance
            sheets, intake notes and delivery lists, so set a day to shred each
            one and name the member who will do it. Shredding stops when a
            lawsuit or investigation looks likely. Every binder page gets a date
            and the name of the member who wrote it.
          </p>
          <p>
            <em>Write your Rule.</em> A Rule is the group’s own record of how it
            decides, short enough to read aloud in one sitting. The
            sixth-century Rule of Saint Benedict asks to be read aloud often, so
            that no monk can claim he did not know it. A co-op also has bylaws,
            and how they fit with the Rule is set out at the end of{" "}
            <ZineLink number="001">
              <Digits>001</Digits> Roles, Yes. Bosses, No
            </ZineLink>
            .
          </p>
          <p>
            <em>Keep what the law requires.</em> In Colorado a limited
            cooperative association must keep its bylaws, its member list and
            three years of minutes, financial statements, tax returns and
            accounting records, among other records. Other states and other
            kinds of co-op have their own lists. Ask a co-op lawyer for yours.
            Your accountant can tell you about payroll and tax records, which
            have federal rules too. A funder’s contract can add more. Name one
            member for a term to look after the whole list. The decision log
            sits on top of the minutes and never replaces them.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <div className="lg:col-span-7">
          <h2 id="tools" className={TITLE}>
            Tools
          </h2>
          <h3 className={`mt-[26px] lg:mt-[103px] ${H3}`}>
            Pick the habits first. The software will keep changing.
          </h3>
          <div className={`mt-[26px] lg:mt-[93px] ${TEXT}`}>
            <p>
              <em>The chat.</em> Treat it as a first draft. One member skims the
              thread each week and copies anything worth keeping onto a card for
              the log or a page for the binder. Set the chat to delete after a
              week so nobody mistakes it for the archive, and put anything about
              one person in its own chat that deletes after a day. A group with
              employees first copies any complaint about discrimination,
              harassment, pay or safety to the locked box. Deleting stops when a
              lawsuit or investigation looks likely, as{" "}
              <ZineLink number="002">
                <Digits>002</Digits> Who Holds the Keys
              </ZineLink>{" "}
              explains.
            </p>
            <p>
              <em>The shared drive.</em> Hundreds of files bury the one page
              that matters. Keep one place for the how and the why with an index
              on its first page. If that place is a company’s drive, the company
              has a copy of every page. Give it a steward, a member chosen for a
              set term to keep it short and current, who answers to the members
              and hands over when the term ends.
            </p>
            <p>
              <em>Run the lottery test.</em> Ask the question from{" "}
              <a href="#start" className={LINK}>
                the start of this page
              </a>
              , printed again below, about every account the group uses.
            </p>
          </div>
        </div>
        <figure className="mt-[26px] max-w-[300px] lg:col-span-4 lg:col-start-9 lg:mt-0 lg:ml-auto lg:w-full lg:max-w-[340px]">
          <ZineArt
            name="004-chat"
            alt="The chat as wavy lines running down. The oldest are dotted because they are deleted after a week. One line is orange, worth keeping, and is copied to a card for the log. The thread runs on."
            size={[340, 937.5]}
            phone={[300, 827.2]}
          />
          <figcaption className="sr-only">fig. 6</figcaption>
        </figure>
        <h3 className="mt-[26px] text-[32px] leading-[35px] tracking-[-0.01em] lg:col-span-full lg:mt-18 lg:max-w-[calc(930*var(--px))] lg:text-[length:calc(76*var(--px))] lg:leading-none lg:tracking-[-0.025em]">
          Could the rest of the group open it and move everything out if the
          person who set it up won the lottery tomorrow?
        </h3>
        <div className={THREE}>
          <p>
            Then ask whether the group would still have its files and its member
            list if the company shut the account without warning. If either
            answer is no, fix it this month. Print the how and the why for the
            binder twice a year.
          </p>
          <p>
            <em>Pay a cooperative when there is money.</em> Member-run hosts
            such as May First Movement Technology are in{" "}
            <ZineLink number="008">
              <Digits>008</Digits> Could We Leave Tomorrow?
            </ZineLink>{" "}
            Paying one keeps the money among member-run groups. A group with no
            money can rely on the binder, but wherever the files live, keep a
            copy somewhere else.
          </p>
          <p>
            <em>The steward is one more job.</em> Count its hours with everyone
            else’s. When the group changes tools, the steward, the weekly skim
            and the lottery test move with it.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 id="half-an-hour" className={`lg:col-span-full ${TITLE}`}>
          Half an <br className="lg:hidden" />
          hour
        </h2>
        <ZineArt
          name="004-clock"
          alt="A clock with its right half filled with contour lines and six numbered points on it."
          size={[564, 564]}
          phone={[350, 350]}
          className="mt-[26px] lg:col-span-6 lg:mt-9"
        />
        <div className="mt-[26px] lg:col-span-5 lg:col-start-8 lg:mt-9 lg:self-center">
          <h3 className={H3}>Ask these before the next person leaves.</h3>
          <p className="mt-3.5">
            Give the questions below half an hour at the next meeting. Start the
            clock. At the end pick one answer to change and write it in{" "}
            <a href="#change-one-thing" className={LINK}>
              Change one thing
            </a>{" "}
            with who does it, who checks and a date. Stop at thirty minutes.
            Question <Digits>4</Digits> can go to the facilitator in private.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className={SECTION}>
        <ol className="flex flex-col gap-[26px] text-[27px] leading-[31px] lg:col-span-full lg:gap-[34px] lg:text-[40px] lg:leading-[44px]">
          {QUESTIONS.map((question, index) => (
            <li key={question} className="flex">
              <span
                aria-hidden="true"
                className={`w-11 shrink-0 lg:w-18 ${DIGITS}`}
              >
                {index + 1}
              </span>
              <span className="grow">
                {question}
                <Blank className="block! h-10! w-full" />
              </span>
            </li>
          ))}
        </ol>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2
          id="change-one-thing"
          className="text-[length:calc(84*var(--px))] leading-[0.833] tracking-[-0.025em] lg:col-span-6 lg:text-[length:calc(140*var(--px))] lg:leading-[0.843]"
        >
          Change <br />
          one thing
        </h2>
        <div
          className={`mt-[26px] lg:col-span-6 lg:col-start-7 lg:mt-0 ${LABEL}`}
        >
          <p>
            The one thing we change
            <Blank className="block! min-h-[63px] w-full lg:min-h-[69px]" />
          </p>
          <div className="mt-[22px] grid gap-x-6 gap-y-[31px] lg:grid-cols-3">
            {["Who does it", "Who checks", "By"].map((label) => (
              <p key={label}>
                {label}
                <Blank className="block! min-h-10 w-full" />
              </p>
            ))}
          </div>
          <p className="mt-[31px]">
            Notes for the next meeting
            <Blank className="block! min-h-36 w-full lg:min-h-[159px]" />
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="pt-28 pb-14 lg:pt-[210px] lg:pb-[99px]">
        <ZineArt
          name="004-twelve-hills"
          alt="Twelve small hills, one of them orange."
          size={[662, 288.6]}
          phone={[350, 152.6]}
          className="lg:col-span-7"
        />
        <p
          className={`mt-[26px] lg:col-span-5 lg:col-start-8 lg:mt-0 lg:self-center ${H3}`}
        >
          Copy this zine and hand one to the person who knows.
        </p>
        <div className="mt-[26px] grid gap-6 text-[16.5px] leading-[22px] lg:col-span-full lg:mt-9 lg:grid-cols-3 lg:text-[18px] lg:leading-[25px] [&_ul]:list-none">
          <div className="flex flex-col gap-3">
            <div>
              <h3 className={HEAD}>Read.</h3>
              <p>
                Benedict of Nursia, The Rule of Saint Benedict, translated by
                Leonard J. Doyle. <Digits>1948</Digits>. Free to read online.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>Sources.</h3>
              <p>
                Colorado Revised Statutes{" "}
                <span className="whitespace-nowrap">
                  <Digits>7</Digits>-<Digits>58</Digits>-<Digits>112</Digits>
                </span>
                , records a limited cooperative association keeps,{" "}
                <Digits>2026</Digits>.
              </p>
            </div>
            <p>
              Laws checked in December <Digits>2026</Digits>. This is not legal
              advice.
            </p>
          </div>
          <div>
            <AlsoInAnthology
              number="004"
              headingClassName={HEAD}
              numberClassName={DIGITS}
            />
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-[24px] leading-7">
              Write your Rule at{" "}
              <a href="https://communityrule.info" className={LINK}>
                communityrule.info
              </a>
              .
            </p>
            <div>
              <h3 className="sr-only">Colophon</h3>
              <p>
                CommunityRule Anthology <Digits>004</Digits>
              </p>
              <p>The Person Who Knew</p>
              <p>
                By prefigure.coop. <Digits>2027</Digits>
              </p>
              <p>Set in Sorts Mill Goudy and Instrument Sans.</p>
              <p>
                Free for anyone to copy, retype and translate. Licensed under CC
                BY-SA <Digits>4</Digits>.<Digits>0</Digits>.
              </p>
            </div>
          </div>
        </div>
      </ZineGrid>
    </ZinePage>
  );
}
