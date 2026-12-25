import { Darker_Grotesque, Golos_Text } from "next/font/google";
import type { ReactNode } from "react";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

const display = Darker_Grotesque({
  subsets: ["latin"],
  weight: "900",
  variable: "--font-darker",
});
const words = Golos_Text({ subsets: ["latin"], variable: "--font-golos" });

export const metadata = zineMetadata("006");

const DISPLAY = "font-[family-name:var(--font-darker)] font-black";
const POSTER = `text-[length:calc(112*var(--px))] leading-[0.68] tracking-[-0.05em] ${DISPLAY}`;
const H2 = `text-[length:calc(74*var(--px))] leading-[0.76] tracking-[-0.035em] lg:text-[length:calc(160*var(--px))] lg:leading-[0.72] lg:tracking-[-0.045em] ${DISPLAY}`;
const H3 = `text-[40px] leading-8 tracking-[-0.035em] lg:text-[length:calc(66*var(--px))] lg:leading-[0.72] ${DISPLAY}`;
const SUB = `text-[length:calc(36*var(--px))] leading-[0.82] lg:text-[length:calc(56*var(--px))] lg:leading-[0.8] ${DISPLAY}`;
const NAME = `text-[25px] leading-[21.5px] tracking-[-0.024em] lg:text-[38px] lg:leading-[32.7px] ${DISPLAY}`;
const SMALL_NAME = `text-[25px] leading-[22.5px] tracking-[-0.02em] lg:text-[34px] lg:leading-[30.6px] ${DISPLAY}`;
const LABEL = `text-[27px] leading-[24.3px] tracking-[-0.02em] lg:text-[32px] lg:leading-[28.8px] ${DISPLAY}`;
const NOTE = "text-[15px] leading-[21px] lg:text-[16px] lg:leading-[22.4px]";
const CAPTION = "mt-3 text-[14px] leading-[20.3px]";
const HEAD = `mb-2 text-[24px] leading-[21.6px] tracking-[-0.02em] ${DISPLAY}`;
const TEXT = "flex flex-col gap-4 lg:gap-[17px]";
const COLUMNS =
  "gap-y-6 lg:[&>div]:col-span-6 [&>div]:flex [&>div]:flex-col [&>div]:gap-4 lg:[&>div]:gap-[17px]";
const SECTION = "pt-16 lg:pt-28";
const RULED = "border-t-2 border-current last:border-b-2";
const BAND = "bg-[#d85c56]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const JOBS: { job: string; who: ReactNode }[] = [
  { job: "Messages", who: "the most online." },
  {
    job: "Keys",
    who: (
      <>
        whoever was
        <br />
        there that day.
      </>
    ),
  },
  {
    job: "Venmo",
    who: (
      <>
        the one who paid first,
        <br />
        from their own account.
      </>
    ),
  },
  { job: "Noticing", who: "the one who saw." },
  {
    job: "Landlord",
    who: (
      <>
        the one with
        <br />
        the number.
      </>
    ),
  },
  { job: "Group chat", who: "the last one awake." },
];

const STEPS: ReactNode[] = [
  <>
    Grow the <br className="lg:hidden" />
    next people
  </>,
  "Write it down",
  <>
    Grow as fast as <br />
    you can teach
  </>,
  "Money and time off",
  <>
    Set the <br className="lg:hidden" />
    limits together
  </>,
  "The arithmetic",
];

const HOURS = [
  {
    hours: "78",
    what: (
      <>
        hours a week the
        <br />
        mission takes.
      </>
    ),
  },
  {
    hours: "50",
    what: (
      <>
        hours a week
        <br />
        the crew has.
      </>
    ),
  },
  {
    hours: "28",
    what: (
      <>
        the difference, out
        <br />
        of somebody’s body.
      </>
    ),
  },
];

const MOVES = [
  {
    name: "More people",
    what: "as fast as you can teach.",
    art: "006-more-people",
  },
  {
    name: "A smaller mission",
    what: "say who it leaves out.",
    art: "006-smaller-mission",
  },
  {
    name: "The difference",
    what: "out of somebody’s body.",
    art: "006-difference",
  },
];

const PACES = [
  {
    name: "Surge",
    what: "fast. A few people for a set number of weeks.",
    art: "006-surge",
  },
  {
    name: "Tending",
    what: "slow. Roles rotate and neighbors get heard.",
    art: "006-tending",
  },
  {
    name: "Fallow",
    what: "the minimum, and the group says so.",
    art: "006-fallow",
  },
];

const QUESTIONS = [
  "What is every job in this group and who holds it? Count the ones nobody calls jobs.",
  "Who is learning each one and where is it written down?",
  "How many hours does this crew have in a hard week?",
  "How many does the mission take?",
  "Who do we bring in or what do we stop doing if the mission takes more?",
  "What do we not do and when is the phone off?",
  "Who here could not afford to stop for a month and what would change that?",
  "What is one thing that moves off the most loaded person before this meeting ends?",
];

function Step({
  art,
  alt,
  artLast = false,
  title,
  children,
}: {
  art: string;
  alt: string;
  artLast?: boolean;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <ZineGrid className="gap-y-6 lg:items-start">
      <ZineArt
        name={art}
        alt={alt}
        size={[466, 241.9]}
        phone={[350, 181.7]}
        className={
          artLast
            ? "lg:order-last lg:col-span-5 lg:col-start-8"
            : "lg:col-span-5"
        }
      />
      <div
        className={
          artLast
            ? "lg:col-span-6 lg:max-w-[540px]"
            : "lg:col-span-6 lg:col-start-7"
        }
      >
        <h3 className={`mb-3.5 lg:mb-6 ${H3}`}>{title}</h3>
        <div className={TEXT}>{children}</div>
      </div>
    </ZineGrid>
  );
}

export default function NobodyIsTheGroup() {
  return (
    <ZinePage
      number="006"
      className={`${display.variable} ${words.variable} font-[family-name:var(--font-golos)] text-[16px] leading-[24.8px] text-[#121212] lg:text-[17px] lg:leading-[26.4px] [&_p>strong]:font-semibold`}
    >
      <div className="relative [--u:calc(100cqw/390)] lg:h-[calc(1010*var(--u))] lg:[--u:calc(100cqw/1280)]">
        <div className="px-5 pt-[26px] md:px-10 lg:absolute lg:top-[calc(44*var(--u))] lg:left-[calc(64*var(--u))] lg:p-0">
          <h1
            className={`lg:text-[length:calc(282*var(--u))] lg:leading-[0.67] lg:tracking-[-0.055em] ${POSTER}`}
          >
            Nobody <br />
            Is the <br />
            Group
          </h1>
          <p
            className={`mt-9 text-[length:calc(29*var(--px))] leading-[0.86] tracking-[-0.025em] lg:mt-[calc(64*var(--u))] lg:text-[length:calc(56*var(--u))] lg:leading-[0.8] ${DISPLAY}`}
          >
            When a group has no
            <br />
            boss, the boss moves
            <br />
            into your head.
          </p>
          <p className="mt-3.5 text-[14px] leading-[20.3px] lg:mt-[calc(24*var(--u))] lg:text-[15px] lg:leading-[21.8px]">
            By prefigure.coop <br />
            CommunityRule Anthology 006
          </p>
        </div>
        <ZineArt
          name="006-cover"
          alt="A tall curving stack of chairs leans over. One red chair at the bottom carries all of them."
          size={[1280, 1010]}
          phone={[390, 392]}
          className="lg:pointer-events-none lg:absolute lg:inset-0"
          first
        />
      </div>
      <ZineGrid>
        <p className={`lg:col-span-full ${CAPTION}`}>
          <strong>fig. 1.</strong> One chair at the bottom.
        </p>
      </ZineGrid>

      <ZineGrid
        className={`gap-y-[34px] lg:grid-rows-[auto_1fr] lg:gap-y-[76px] ${SECTION}`}
      >
        <h2 className={`lg:col-span-7 ${H2}`}>
          The boss <br />
          moves <br />
          indoors
        </h2>
        <figure className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <ZineArt
            name="006-the-boss"
            alt="A huge office chair balanced on top of one small red chair."
            size={[466, 715.6]}
            phone={[350, 537.5]}
          />
          <figcaption className={CAPTION}>
            <strong>fig. 2.</strong> The boss, indoors.
          </figcaption>
        </figure>
        <div className={`lg:col-span-6 ${TEXT}`}>
          <p>
            The boss you got rid of gives the old orders in your own voice. Stay
            late. Answer that message. Do not let them down, and do not ask
            anyone to cover, because then someone else stays late. Nobody can
            file a grievance against their own conscience.
          </p>
          <p>
            The usual story about burnout is about one person. You cared too
            much. You never learned to say no. You should take better care of
            yourself. That story turns a pattern into a string of personal
            failures. When the same job wears out every person who holds it,
            look hard at the job before anyone blames the next person in it.
          </p>
          <p>
            Where nobody has a written role, the work flows toward whoever is
            nearest and finds it hardest to say no. In a group with no boss,
            burnout usually comes from a way of sharing the work that nobody
            chose. The group can change that at its next meeting, with the
            questions in{" "}
            <a href="#next-meeting" className={LINK}>
              For the next meeting
            </a>
            .
          </p>
          <p>
            Ursula K. Le Guin wrote in{" "}
            <strong>The Carrier Bag Theory of Fiction</strong> that the hero and
            his spear have crowded out an older story. She called the hero’s
            tale “the killer story.” The older one is about the container, the
            bag that brought the gathered seeds and food home and held the baby.
          </p>
          <p>
            A burned-out group has been running on the hero story. One or two
            people carry everything, and everyone else thanks them for it.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="gap-y-[34px] pt-32 lg:pt-56">
        <h2 className={`lg:col-span-7 ${H2}`}>
          It goes <br />
          like this
        </h2>
        <p className="lg:col-span-5 lg:col-start-8 lg:mt-5">
          The person who checks their phone most answers the messages, and the
          last one awake keeps the group chat going. One member carries the
          keys. Only that member has the landlord’s number. Whoever paid for
          groceries first keeps paying from their own Venmo. The member who
          notices someone struggling ends up handling it, and then the next
          person who struggles, because now it is their job.
        </p>
      </ZineGrid>
      <ZineGrid className="mt-10">
        <figure className="lg:col-span-full">
          <div className="flex items-center">
            <ZineArt
              name="006-six-chairs"
              alt="Six chairs balanced one on another. The one at the bottom is red."
              size={[280, 1040]}
              phone={[206, 697.3]}
              className="-ml-5 w-[calc(206*var(--px))]! shrink-0 lg:ml-0 lg:w-[calc(280*var(--px))]!"
            />
            <ul className="-ml-[calc(14*var(--px))] lg:ml-[calc(60*var(--px))]">
              {JOBS.map(({ job, who }) => (
                <li
                  key={job}
                  className="flex h-[calc(100*var(--px))] flex-col justify-center gap-y-2 lg:h-[calc(150*var(--px))]"
                >
                  <div className="lg:flex lg:items-baseline lg:gap-x-5">
                    <strong
                      className={`block text-[length:calc(38*var(--px))] leading-[0.8] tracking-[-0.035em] lg:text-[length:calc(128*var(--px))] lg:leading-[0.6] lg:tracking-[-0.05em] ${DISPLAY}`}
                    >
                      {job}
                    </strong>{" "}
                    <span className="mt-2 block text-[15px] leading-[19.5px] lg:mt-0 lg:text-[19px] lg:leading-[24.7px]">
                      {who}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <figcaption className="mt-11 text-[14px] leading-[20.3px] lg:mt-20">
            <strong>fig. 3.</strong> The jobs nobody calls jobs.
          </figcaption>
        </figure>
      </ZineGrid>
      <ZineGrid className={`mt-10 lg:mt-[84px] ${COLUMNS}`}>
        <div>
          <p>
            None of these is a role, so there is no job to quit. Everyone would
            say whoever does one is free to step back, yet everything stops when
            they do. Until someone else learns the work, that one person is the
            group.
          </p>
          <p>
            Nobody can vote on a structure that was never written down.{" "}
            <strong>
              <ZineLink number="007">
                007 How Chaos Concentrates Control
              </ZineLink>
            </strong>{" "}
            shows how that hidden structure forms. A caring group tells itself
            two things. “We’re here because we care.” “The people counting on us
            can’t wait for us to rest.” Both are true, and together they make a
            member who goes home early feel like a traitor.
          </p>
          <p>
            So the group decides by attrition, which means whoever lasts longest
            decides. By the end the person burning out is the worst at letting
            anyone help, because only they know how it all works and explaining
            would take longer than doing it.
          </p>
        </div>
        <div>
          <p>
            <strong>A Denver group we know.</strong> One organizer ran the food
            pickups. They knew which places donated and how each pickup worked,
            and nobody was learning it beside them. By the time they quit, there
            was nobody to hand it to.
          </p>
          <p>
            The notes went out of date. Running one pickup meant asking three
            people who had each done part of it, and none of them had done the
            whole thing. Pickups started falling through. Every distribution was
            a gamble, and the group ran fewer pickups.
          </p>
        </div>
      </ZineGrid>

      <div className={`mt-16 py-16 lg:mt-28 lg:py-28 ${BAND}`}>
        <ZineGrid className="gap-y-[26px] lg:items-end">
          <p
            className={`text-[length:calc(72*var(--px))] leading-[0.76] tracking-[-0.035em] lg:col-span-7 lg:text-[length:calc(178*var(--px))] lg:leading-[0.72] lg:tracking-[-0.05em] ${DISPLAY}`}
          >
            Whoever is still in the room at ten o’clock decides.
          </p>
          <div className="relative [container-type:inline-size] lg:col-span-5 lg:col-start-8">
            <ZineArt
              name="006-ten-oclock"
              alt="Twelve chairs in a ring, seen from above, like a clock. Eleven are only outlines. The one at ten o’clock is solid."
              size={[466, 466]}
              phone={[350, 350]}
            />
            <p
              className={`absolute inset-0 flex items-center justify-center text-center text-[length:7.2cqw] leading-[0.85] tracking-[-0.035em] ${DISPLAY}`}
            >
              <span>
                decided by
                <br />
                attrition
              </span>
            </p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className={`gap-y-[30px] ${SECTION}`}>
        <div className="lg:col-span-5">
          <h2 className={H2}>
            What <br />
            to build
          </h2>
          <p className="mt-[34px] lg:mt-[76px]">
            The group has to fix burnout, because the person burning out cannot
            fix it alone. Each step below, and the arithmetic at the end, moves
            part of the load off one person.
          </p>
        </div>
        <ol className="lg:col-span-6 lg:col-start-7">
          {STEPS.map((step, index) => (
            <li
              key={index}
              className={`flex h-[68px] items-center justify-between gap-2 last:h-[70px] lg:h-[94px] lg:last:h-24 ${RULED}`}
            >
              <span className={NAME}>{step}</span>
              <ZineArt
                name={`006-row-${STEPS.length - index}`}
                alt=""
                size={[190, 60]}
                phone={[140, 44.2]}
                className="w-[140px]! shrink-0 self-end lg:w-[190px]!"
              />
            </li>
          ))}
        </ol>
      </ZineGrid>
      <figure className="mt-[94px] lg:mt-28">
        <ZineArt
          name="006-six-stacks"
          alt="Six stacks of chairs in a row, each shorter than the last. The final one is a single chair."
          size={[1280, 700]}
          phone={[390, 810]}
        />
        <ZineGrid>
          <figcaption className={`lg:col-span-full lg:mt-4 ${CAPTION}`}>
            <strong>fig. 4.</strong> The stack comes down.
          </figcaption>
        </ZineGrid>
      </figure>

      <div className={`flex flex-col gap-[52px] lg:gap-[88px] ${SECTION}`}>
        <Step
          art="006-second-chair"
          alt="A red chair with a second chair beside it."
          title="Grow the next people"
        >
          <p>
            Put a second holder on every job, and have whoever holds the keys
            start teaching someone this week. Put the new person beside the old
            one on real work. Teaching is slower than doing. When a role can
            move, set a date to hand it on, and throw a party so everyone knows
            who holds it now. Some people stay in a role for what they know,
            like a group’s only lawyer or designer, and they teach too.
          </p>
        </Step>
        <Step
          art="006-pages"
          alt="Three chairs with a page on each."
          artLast
          title="Write it down"
        >
          <p>
            List all of the work, including the jobs nobody calls jobs, like the
            messages, the keys and the Venmo in one member’s name. The person
            who does each job writes how it is done on a page of its own for
            whoever does it next. Each page takes about an evening. Date it,
            because pages go stale. Keep the pages where the group controls
            them. Where the work should leave no record, use a whiteboard and
            erase it. Pages like these, and the binder that holds them, are in{" "}
            <strong>
              <ZineLink number="004">004 The Person Who Knew</ZineLink>
            </strong>
            .
          </p>
        </Step>
        <Step
          art="006-taken-down"
          alt="A short stack, and one chair just taken down."
          title={
            <>
              Grow as fast as <br />
              you can teach
            </>
          }
        >
          <p>
            New people lighten the load only after they learn the work. Take in
            as many people as the group can teach and no more, and give willing
            people one task while they wait for a place. Eat together. Rotate
            who brings the food, because the meal is where newer people learn
            how the group runs. Intake dates and pairing are in{" "}
            <strong>
              <ZineLink number="003">
                003 Integrating New Members Without Dilution
              </ZineLink>
            </strong>
            .
          </p>
        </Step>
        <Step
          art="006-outline"
          alt="Two chairs, and one that is only an outline."
          artLast
          title="Money and time off"
        >
          <p>
            Every member has a life the group does not own, and people burn out
            fastest when they cannot afford to stop. In a volunteer-run group
            make sure nobody loses their own money. Pay costs back against
            receipts and plan shifts around members’ paid work. A co-op should
            pay wages a person can live on and paid leave beyond what the law
            requires. It should also keep a reserve and write down how a member
            who leaves gets back their money in the co-op. All of that costs
            money, so the co-op’s prices go up and some work goes to a cheaper
            competitor.
          </p>
        </Step>
        <Step
          art="006-put-away"
          alt="A short stack put away on an empty floor."
          title="Set the limits together"
        >
          <p>
            A limit the group set together still holds when one person is too
            tired to defend it against the boss indoors. Agree on hours when the
            phone is off. A message can wait until morning. Cap the nights each
            member works. Keep a list of what the group does not do, and name
            who it turns to when someone’s crisis is more than it can handle.
            Before anyone takes on a new job, ask what happens if it waits.
          </p>
          <p>
            Close for a week every few months. Tell neighbors ahead and ask
            another group to cover, and if no group can, say who gets no help.
            In a co-op say whether that week is paid.
          </p>
          <p>
            Set the limits at a meeting where the people who hold the keys are
            in the room. Write them down while everyone is rested, with who can
            change them and how, and put the page where it is hard to change in
            a panic.
          </p>
        </Step>
      </div>

      <ZineGrid className="gap-y-[34px] pt-32 lg:pt-[220px]">
        <h2 id="arithmetic" className={`lg:col-span-7 ${H2}`}>
          The <br />
          arithmetic
        </h2>
        <div className={`lg:col-span-5 lg:col-start-8 ${TEXT}`}>
          <p>
            Many groups form in a crisis such as a storm or a raid. Everyone
            shows up in the first weeks. Nobody sleeps. That pace is a surge,
            and a crisis needs one. The trouble starts when a group tries to
            live inside the surge for years and treats the pace of the first
            month as normal.
          </p>
          <p>
            Landlords keep raising rents and governments keep cutting services,
            and both push people into need faster than any group can feed them.
            The crew, the members doing the work, lives with the same rents and
            cuts. The need has no limit, and the crew in fig. 5 has fifty hours.
          </p>
        </div>
      </ZineGrid>
      <figure className="mt-10 lg:mt-20">
        <ZineGrid className="gap-y-[33px] lg:items-center">
          <ZineArt
            name="006-trolley"
            alt="A stack of chairs on a trolley, one chair for every hour the mission takes. The hours the crew has are black. The rest are red and lean over."
            size={[564, 988]}
            phone={[350, 678]}
            className="lg:col-span-6"
          />
          <div className="lg:col-span-6 lg:col-start-7">
            <dl className="flex flex-col gap-9 lg:gap-[55px]">
              {HOURS.map(({ hours, what }) => (
                <div
                  key={hours}
                  className="grid grid-cols-[170px_1fr] items-end lg:grid-cols-[calc(327*var(--px))_1fr]"
                >
                  <dt
                    className={`text-[length:calc(92*var(--px))] leading-[0.7] tracking-[-0.05em] lg:text-[length:calc(184*var(--px))] ${DISPLAY}`}
                  >
                    {hours}
                  </dt>
                  <dd className="leading-[21.6px] lg:pb-[calc(22*var(--px))] lg:text-[20px] lg:leading-[27px]">
                    {what}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className="mt-[50px] lg:mt-[71px]">
              {MOVES.map(({ name, what, art }) => (
                <li
                  key={name}
                  className={`flex items-center justify-between py-3.5 ${RULED}`}
                >
                  <div>
                    <p className={SMALL_NAME}>{name}</p>
                    <p className="mt-[3px]">{what}</p>
                  </div>
                  <ZineArt
                    name={art}
                    alt=""
                    size={[88, 70.4]}
                    className="w-[78px]! shrink-0 lg:w-[88px]!"
                  />
                </li>
              ))}
            </ul>
            <figcaption className="mt-5 text-[14px] leading-[20.3px]">
              <strong>fig. 5.</strong> The stack and the trolley. Example
              figures in hours a week. The mission is everything the group has
              promised. The crew is the members doing the work.
            </figcaption>
          </div>
        </ZineGrid>
      </figure>
      <ZineGrid className={`mt-[34px] lg:mt-20 ${COLUMNS}`}>
        <div>
          <p>
            Marx wrote in 1875, “From each according to his ability, to each
            according to his needs!” David Graeber, in <strong>Debt</strong>,
            called its everyday form baseline communism, as when you ask a
            coworker for the wrench and they do not ask what they get for it.
            Graeber wrote that people share this way when the need is great
            enough or the cost small enough.
          </p>
          <p>
            Count the hours anyway, because the cost climbs unseen until the
            group adds it up out loud. Count what the group gives, never who
            owes whom. Set the hours the crew has in a hard week beside the
            hours the mission takes, meaning everything the group has promised
            to do.
          </p>
        </div>
        <div>
          <p>
            Two moves close the gap between them. Bring in people as fast as the
            group can teach them, or make the mission smaller, with fewer days
            or one project instead of three. A burned-out group has made a third
            move, which leaves the mission where it is and takes the difference
            out of somebody’s body.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="pt-32 lg:pt-56">
        <p
          className={`text-[length:calc(62*var(--px))] leading-[0.74] tracking-[-0.035em] lg:col-span-full lg:text-[length:calc(140*var(--px))] lg:tracking-[-0.05em] ${DISPLAY}`}
        >
          A smaller <br className="lg:hidden" />
          mission <br className="max-lg:hidden" />
          leaves <br className="lg:hidden" />
          someone out, <br className="lg:hidden" />
          so <br className="max-lg:hidden" />
          say who and <br className="lg:hidden" />
          tell them <br />
          where else to go.
        </p>
      </ZineGrid>
      <ZineGrid className={`mt-[34px] lg:mt-[76px] ${COLUMNS}`}>
        <div>
          <p>
            Name three paces for the group’s work. Call them surge, tending and
            fallow, and let the size of the mission change with the pace. In a
            surge the members vote to hand a few people the urgent decisions for
            a set number of weeks, with a report at every meeting and recall at
            any time. Tending is the steady pace in between, with roles that
            rotate and time to hear from neighbors. Fallow is a field left to
            rest. The group does the minimum and tells neighbors to expect less.
          </p>
        </div>
        <div>
          <p>
            A co-op does the same arithmetic in money. People will work unpaid
            nights for a thing they own, and that is how a co-op wears out the
            people who started it. Put the quitting time in a written policy the
            members vote on. Track the hours. Wage law often covers
            worker-owners on payroll, depending on the co-op’s legal form, so
            ask a co-op lawyer. Take only the contracts the crew can do in the
            hours it means to work, priced with living wages and a reserve.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-11 lg:mt-20">
        <figure className="lg:col-span-full">
          <ul className="grid gap-x-6 gap-y-[39px] lg:grid-cols-3">
            {PACES.map(({ name, what, art }) => (
              <li key={art}>
                <ZineArt
                  name={art}
                  alt=""
                  size={[368, 268.9]}
                  phone={[350, 255.8]}
                />
                <p className={`mt-4 mb-[5px] lg:mt-5 lg:mb-1 ${LABEL}`}>
                  {name}
                </p>
                <p className={NOTE}>{what}</p>
              </li>
            ))}
          </ul>
          <figcaption className={CAPTION}>
            <strong>fig. 6.</strong> Three rooms.
          </figcaption>
        </figure>
      </ZineGrid>

      <ZineGrid className="gap-y-5 pt-32 lg:pt-56">
        <h2
          className={`text-[length:calc(56*var(--px))] leading-[0.74] tracking-[-0.035em] lg:col-span-full lg:text-[length:calc(120*var(--px))] lg:leading-[0.75] lg:tracking-[-0.045em] ${DISPLAY}`}
        >
          If you hold <br className="lg:hidden" />
          the keys, <br className="max-lg:hidden" />
          the <br className="lg:hidden" />
          passwords and <br className="lg:hidden" />
          the <br className="max-lg:hidden" />
          group chat, <br className="lg:hidden" />
          this is for you.
        </h2>
        <div className="relative lg:col-span-6 lg:[container-type:inline-size]">
          <ZineArt
            name="006-red-tag"
            alt="One chair with a red tag tied to its back."
            size={[564, 616.4]}
            phone={[350, 382.5]}
          />
          <div className="absolute top-[7.8%] left-[58%] lg:top-[19.5%] lg:left-[47.9%]">
            <p className={`mb-[5px] lg:mb-1 ${LABEL}`}>A tag</p>
            <p className={NOTE}>
              a page of notes
              <br />
              with a name on it.
            </p>
          </div>
        </div>
        <figure className="mt-[7px] lg:col-span-6 lg:mt-[59px]">
          <blockquote
            className={`px-10 pt-[23px] pb-7 [clip-path:polygon(21px_0,100%_0,100%_100%,21px_100%,0_calc(100%-36px),0_36px)] lg:px-[68px] lg:pt-[31px] lg:pb-[47px] lg:[clip-path:polygon(34px_0,100%_0,100%_100%,34px_100%,0_calc(100%-59px),0_59px)] ${BAND}`}
          >
            <p className="lg:text-[19px] lg:leading-[29.5px]">
              the plain words.
            </p>
            <p
              className={`mt-3.5 text-[length:calc(55*var(--px))] leading-[0.77] tracking-[-0.035em] whitespace-nowrap lg:mt-[22px] lg:text-[length:calc(98*var(--px))] lg:leading-[0.75] lg:tracking-[-0.05em] ${DISPLAY}`}
            >
              “I can’t keep
              <br />
              doing this
              <br />
              the way I’m
              <br />
              doing it.”
            </p>
          </blockquote>
          <figcaption className={CAPTION}>
            <strong>fig. 7.</strong> A chair with a tag on it.
          </figcaption>
        </figure>
      </ZineGrid>
      <ZineGrid className={`mt-9 lg:mt-16 ${COLUMNS}`}>
        <div>
          <p>
            The hero story ends with you breaking or vanishing. There is a
            slower way. Hand the work over before you break.
          </p>
          <p>
            Tell one person you trust, such as the facilitator, and use the
            plain words. “I can’t keep doing this the way I’m doing it.”
          </p>
        </div>
        <div>
          <p>
            Then hand one job to a named person this week, with the passwords
            and a page of notes. If the group pays you, stop working the hours
            it does not pay for, and ask the members to write the leave policy
            the group never wrote.
          </p>
          <p>
            Bring the group the arithmetic. “This is what I carry. This is what
            I can carry.” Ask the group to close the difference with more people
            or a smaller mission. If the group will do neither, leaving is the
            last move left.
          </p>
        </div>
      </ZineGrid>

      <div className={`mt-16 pb-[18px] lg:mt-28 ${BAND}`}>
        <div className="relative [--u:calc(100cqw/390)] lg:h-[calc(987*var(--u))] lg:[--u:calc(100cqw/1280)]">
          <div className="relative z-1 px-5 pt-16 md:px-10 lg:absolute lg:top-[calc(112*var(--u))] lg:left-[calc(64*var(--u))] lg:p-0">
            <p
              className={`lg:text-[length:calc(290*var(--u))] lg:leading-[0.66] lg:tracking-[-0.055em] ${POSTER}`}
            >
              Nobody <br />
              is the <br />
              group.
            </p>
            <p
              className={`mt-9 tracking-[-0.025em] lg:mt-[calc(70*var(--u))] lg:text-[length:calc(56*var(--u))]! lg:tracking-[-0.035em] ${SUB}`}
            >
              Set the bag down.
              <br />
              It will keep till morning.
            </p>
          </div>
          <ZineArt
            name="006-the-bag"
            alt="One chair, with a canvas bag set down on the floor beside it."
            size={[1280, 561]}
            phone={[390, 421]}
            className="mt-2.5 lg:absolute lg:bottom-0 lg:mt-0"
          />
        </div>
        <ZineGrid>
          <p className={`lg:col-span-full ${CAPTION}`}>
            <strong>fig. 8.</strong> One chair, and the bag.
          </p>
        </ZineGrid>
      </div>

      <ZineGrid className={SECTION}>
        <h2 id="next-meeting" className={`lg:col-span-8 ${H2}`}>
          For the next <br />
          meeting
        </h2>
        <p
          className={`mt-[34px] max-w-[567px] text-[32px] leading-[26.9px] tracking-[-0.035em] lg:col-span-8 lg:mt-[76px] lg:text-[52px] lg:leading-[40.6px] ${DISPLAY}`}
        >
          Set aside one hour at the next meeting for these.
        </p>
        <figure className="mt-7 flex items-center gap-[18px] lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:mt-0 lg:self-start">
          <ZineArt
            name="006-one-hour"
            alt="Twelve chairs in a ring. One is red."
            size={[160, 160]}
            phone={[120, 120]}
            className="w-[120px]! shrink-0 lg:w-40!"
          />
          <div className="lg:max-w-[114px]">
            <p className={`mb-[5px] lg:mb-1 ${LABEL}`}>One hour</p>
            <p className={NOTE}>set aside for the questions.</p>
            <figcaption className="mt-1 text-[14px] leading-[20.3px]">
              <strong>fig. 9.</strong> Twelve chairs, one hour.
            </figcaption>
          </div>
        </figure>
        <ol className="mt-7 grid gap-x-6 gap-y-[26px] lg:col-span-full lg:mt-12 lg:grid-cols-2 lg:gap-y-9">
          {QUESTIONS.map((question, index) => (
            <li key={question} className="flex">
              <span
                aria-hidden="true"
                className={`w-9 shrink-0 text-[28px] leading-[24.1px] tracking-[-0.035em] lg:text-[36px] lg:leading-[25.2px] ${DISPLAY}`}
              >
                {index + 1}
              </span>
              <span>{question}</span>
            </li>
          ))}
        </ol>
        <p className="mt-[26px] max-w-[760px] lg:col-span-full lg:mt-12">
          Write the hours from questions 3 and 4 at the top of a page. The
          answers go under them. Before the hour is up, decide which of the two
          moves from{" "}
          <a href="#arithmetic" className={LINK}>
            The arithmetic
          </a>{" "}
          the group makes and write it beside the hours. A group with no
          meetings can post the eight questions in the group chat and answer
          them over a week. Anyone who would rather not answer question 7 aloud
          can give the answer to one member they trust.
        </p>
      </ZineGrid>

      <ZineGrid className="gap-y-8 pt-16 pb-10 text-[15px] leading-[22.5px] lg:pt-28 lg:pb-27 lg:[&>div]:col-span-4">
        <div>
          <h3 className={HEAD}>Read.</h3>
          <p>Ursula K. Le Guin, The Carrier Bag Theory of Fiction. 1986.</p>
          <p>Karl Marx, Critique of the Gotha Programme. 1875.</p>
          <p>David Graeber, Debt: The First 5,000 Years. 2011.</p>
          <h3 className={`mt-6 ${HEAD}`}>Sources.</h3>
          <p>Laws checked in December 2026. This is not legal advice.</p>
          <p>The Denver story is our own account of a group we know.</p>
        </div>
        <div>
          <AlsoInAnthology number="006" headingClassName={HEAD} />
        </div>
        <div>
          <h3 className={HEAD}>Colophon.</h3>
          <p>CommunityRule Anthology 006</p>
          <p>Nobody Is the Group</p>
          <p>By prefigure.coop. 2027</p>
          <p>Set in Darker Grotesque and Golos Text.</p>
          <p>
            Free for anyone to copy, retype and translate. Licensed under CC
            BY-SA 4.0.
          </p>
          <p className="mt-6">
            Write your Rule at{" "}
            <a href="https://communityrule.info" className={LINK}>
              communityrule.info
            </a>
            .
          </p>
        </div>
      </ZineGrid>
    </ZinePage>
  );
}
