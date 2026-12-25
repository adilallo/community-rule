import { Old_Standard_TT } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import { DrawnButton, ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

const caslon = localFont({
  src: "../../../fonts/libre-caslon-condensed-latin.woff2",
  weight: "400 700",
  variable: "--font-libre-caslon-condensed",
});
const oldStandard = Old_Standard_TT({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-old-standard",
});

export const metadata = zineMetadata("001");

const CASLON =
  "font-[family-name:var(--font-libre-caslon-condensed)] font-normal";
const H2 = `${CASLON} text-[length:calc(68*var(--px))] leading-[0.86] lg:text-[length:calc(145.9*var(--px))]`;
const COLUMN = "flex flex-col gap-4 lg:col-span-7 lg:col-start-3 lg:gap-5";
const BAND = "bg-[#ffe800]";
const FIELD = `${CASLON} text-[length:calc(28*var(--px))] leading-[calc(48/28)] lg:text-[length:calc(40*var(--px))] lg:leading-[1.5]`;
const HEAD = "text-[20px] leading-[26px] font-bold";
const LIST =
  "mt-2 flex flex-col gap-2 text-[17px] leading-[26px] lg:text-[18px]";

const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

function Dollars() {
  return (
    <span className="whitespace-nowrap">
      $<Blank className="w-[4em]" />
    </span>
  );
}

/** A heading whose last line stands on the five lines of a staff. */
function StaffHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div className="relative">
      <ZineArt
        name="001-staff"
        alt=""
        size={[1280, 72]}
        phone={[390, 48]}
        className="absolute inset-x-0 bottom-0"
      />
      <ZineGrid>
        <h2 id={id} className={`relative scroll-mt-8 lg:col-span-full ${H2}`}>
          {children}
        </h2>
      </ZineGrid>
    </div>
  );
}

function Play({ className }: { className: string }) {
  return (
    <DrawnButton
      className={`absolute left-5 h-[calc(44*var(--px))] w-[calc(104*var(--px))] gap-[calc(8*var(--px))] bg-black px-0 text-[length:calc(22*var(--px))] text-white lg:left-[5%] ${className} ${CASLON}`}
    >
      <svg viewBox="0 0 18 16" className="w-[0.82em] fill-current">
        <path d="M18 0v16H0z" />
      </svg>
      Play
    </DrawnButton>
  );
}

function Method({
  art,
  play = "bottom-1",
  children,
  className = "mt-11",
}: {
  art: ReactNode;
  /** Where the drawn button sits on a phone. */
  play?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="relative">
        {art}
        <Play className={`${play} lg:top-full lg:bottom-auto lg:-mt-1.5`} />
      </div>
      <ZineGrid className="mt-8 lg:mt-0">
        <div className={COLUMN}>{children}</div>
      </ZineGrid>
    </div>
  );
}

const SPEEDS: { name: string; note: string; text: string }[] = [
  {
    name: "Just do it.",
    note: "just-do-it",
    text: "Reversible and mostly yours. Restock the shelf or answer the email without asking.",
  },
  {
    name: "Do it and tell.",
    note: "do-it-and-tell",
    text: "Reversible but it touches everyone. Rearrange the storage room or move the pickup by half an hour, then post the change where everyone sees it before the next shift.",
  },
  {
    name: "Ask first.",
    note: "ask-first",
    text: "Hard to undo but it falls mostly on you or your working group, like spending that group’s budget or promising to staff a table at a partner’s event. Post what you intend and wait a few days for objections.",
  },
  {
    name: "Decide together.",
    note: "decide-together",
    text: "Leases, hires, pay, the conditions for joining, removing a member and taking the city’s grant. These are hard to undo and touch everyone. Any change to the Rule belongs here too, and so does splitting a month’s aid money when more people ask than the group can cover.",
  },
];

const ROUNDS = [
  "Ask clarifying questions.",
  "Hear reactions.",
  "Hear objections and ask what would make it work.",
  "Amend the proposal.",
  "Ask for objections, or for stand-asides and blocks if you use consensus.",
  "Record the decision.",
];

const SIGNALS: { art: string; alt: string; name: string; rest?: string }[] = [
  {
    art: "consent",
    alt: "A tick with a green note at its elbow.",
    name: "Consent",
  },
  {
    art: "question",
    alt: "A question mark drawn like a clef, with a yellow note for its dot.",
    name: "Clarifying question",
  },
  {
    art: "process",
    alt: "The five staff lines break and slip out of line, with an exclamation mark at the break.",
    name: "Point of process",
    rest: ", the way we are deciding has gone wrong",
  },
  {
    art: "response",
    alt: "A curved arrow goes from a blue note straight back to the note before it.",
    name: "Direct response",
  },
  {
    art: "aside",
    alt: "Three green notes hold one line. A fourth has stepped up off the staff and left an empty dashed place.",
    name: "Stand aside",
  },
  {
    art: "block",
    alt: "Three green notes run into a thick black wall and the staff ends there.",
    name: "Block",
  },
];

const LOG = [
  "DATE",
  "WHAT WE DECIDED",
  "WHY",
  "WHO DOES IT",
  "WHO CHECKS",
  "REVIEW ON",
];

const LOG_COLUMNS = "lg:grid-cols-[117fr_279fr_279fr_175fr_175fr_128fr]";

const TROUBLE: { name: string; text: ReactNode }[] = [
  {
    name: "Whoever has the most time.",
    text: "The same few people run the group because they can make every meeting. Keep meetings short. Offer childcare and end on time. Make big decisions wait until people with day jobs or care duties have had their say. Members on a night shift or home sick can post their view in the thread the day before. A worker co-op should pay members on payroll for meeting time, which wage law may require.",
  },
  {
    name: "The people who started it.",
    text: "They know things nobody wrote down, so everyone defers to them without deciding to. When possible, write down what they know. Ask each to hand one key role to a second holder.",
  },
  {
    name: "The block as a weapon.",
    text: "If the block is never defined, one person learns that “I block” ends every argument. Define it in writing as a claim that the proposal breaks the group’s purpose, and ask the blocker to help write the alternative.",
  },
  {
    name: "Consensus fatigue.",
    text: "Four meetings to pick a logo means the group skipped the four speeds, because a logo is Do it and tell for whoever offered to draw it.",
  },
  {
    name: "The quiet exit.",
    text: "People stop coming and do not say why. Try to continuously learn what is and is not working about the groups you are part of.",
  },
  {
    name: "Nobody checks.",
    text: (
      <>
        Without a boss somebody still has to check that jobs get done, and
        checking on a friend feels like bossing. Agree ahead of time on the
        steps for when someone does not do what they said, like the new member
        in{" "}
        <a href="#who-decides" className={LINK}>
          Who decides
        </a>{" "}
        who keeps missing shifts.
      </>
    ),
  },
];

const QUESTIONS = [
  "What is the group and what does it exist to do?",
  "Who counts as a member?",
  "How does someone become one, how do they stop being one and can they come back?",
  "What can anyone decide alone and under what dollar amount?",
  "How much can a member spend in an emergency, and how soon must they tell the group?",
  "How many days does an Ask first proposal sit in the thread before silence means go?",
  "Does the full meeting decide by consent, by consensus or by vote, and what share passes a vote?",
  "Who hears conflicts, and which two or three other members decide about one person’s aid or legal situation?",
  "Which roles rotate and how often?",
  "What are the steps when someone does not do what they said?",
  "How does the Rule get changed?",
  "When was it last read aloud?",
];

export default function RolesYesBossesNo() {
  return (
    <ZinePage
      number="001"
      className={`${caslon.variable} ${oldStandard.variable} font-[family-name:var(--font-old-standard)] text-[18px] leading-[27px] text-black lg:text-[20px] lg:leading-[29px]`}
    >
      {/* The words stand on the drawing, so they grow with it. */}
      <div
        className={`relative [--u:calc(100cqw/390)] lg:[--u:calc(100cqw/1280)] ${BAND}`}
      >
        <ZineArt
          name="001-cover"
          alt="On yellow, five staff lines run across the page. Four large notes climb them, a black triangle, a white oval, a blue square and a green diamond."
          size={[1280, 756]}
          phone={[390, 576]}
          first
        />
        <h1
          className={`absolute top-[calc(14*var(--u))] left-[calc(18.3*var(--u))] text-[length:calc(86.4*var(--u))] leading-[0.97] lg:top-[calc(20*var(--u))] lg:left-[calc(60.5*var(--u))] lg:text-[length:calc(172*var(--u))] lg:leading-[0.93] ${CASLON}`}
        >
          Roles, Yes. <br />
          Bosses, No
        </h1>
        <p
          className={`absolute top-[calc(197.6*var(--u))] left-[calc(20*var(--u))] w-[calc(350*var(--u))] text-[length:calc(25*var(--u))] leading-[1.12] lg:top-[calc(654*var(--u))] lg:left-[calc(64*var(--u))] lg:w-[calc(480*var(--u))] lg:text-[length:calc(30*var(--u))] lg:leading-[calc(34/30)] ${CASLON}`}
        >
          Somebody in your group already decides. Write down who.
        </p>
        <div className="absolute right-[calc(20*var(--u))] bottom-[calc(24*var(--u))] text-right text-[length:calc(16*var(--u))] leading-[calc(21/16)] font-bold lg:right-[calc(64*var(--u))] lg:bottom-[calc(46*var(--u))]">
          <p>By prefigure.coop</p>
          <p>CommunityRule Anthology 001</p>
        </div>
      </div>

      <ZineGrid className="mt-10 lg:mt-20">
        <h2 id="who-decides" className={`scroll-mt-8 lg:col-span-full ${H2}`}>
          Who decides
        </h2>
      </ZineGrid>
      <ZineArt
        name="001-one-note"
        alt="One huge black note stands alone on an empty staff with no name beside it."
        size={[1280, 326]}
        phone={[390, 174]}
      />
      <ZineGrid className="mt-12 lg:mt-16">
        <p
          className={`text-[length:calc(34*var(--px))] leading-[calc(39/34)] lg:col-span-full lg:max-w-[1082px] lg:text-[length:calc(60*var(--px))] lg:leading-[calc(68/60)] ${CASLON}`}
        >
          Somebody decides when the food distribution starts. Somebody decides
          whether the new member who keeps missing shifts gets another chance.
          If nobody can say who that somebody is, nobody can question the choice
          or change it.
        </p>
      </ZineGrid>
      <ZineArt
        name="001-roles-answer"
        alt="Three roles sit high on a staff above a row of twelve members, and a slur runs from each role back to a member."
        size={[1280, 152]}
        phone={[390, 140]}
        className="mt-19 lg:mt-25"
      />
      <ZineGrid className="mt-8 mb-10 lg:mb-20">
        <div className={COLUMN}>
          <p>
            Jo Freeman saw this happen. Many women’s liberation groups of her
            day said they had no leaders, and a few friends ended up deciding
            anyway, though nobody had elected them or could remove them. Her
            essay The Tyranny of Structurelessness is why we ask you to put your
            roles on paper.{" "}
            <ZineLink number="007">007 How Chaos Concentrates Control</ZineLink>{" "}
            walks through her argument.
          </p>
          <p>
            Groups have run without bosses for a long time. Quakers have reached
            decisions without a vote since the 1650s. Ella Baker ran the Young
            Negroes’ Cooperative League in the 1930s. In 1960 she brought
            together the student sit-in leaders who founded the Student
            Nonviolent Coordinating Committee and urged them to stay independent
            of the older civil rights groups. A line often credited to her is
            “Strong people don’t need strong leaders.”
          </p>
          <p>
            Hierarchy means a few people decide for the rest. The rest never
            chose them and cannot undo what they decide. A group with no boss
            can still have roles, such as a treasurer who can say no to a
            purchase and a coordinator who makes calls between meetings. Each
            role answers to the members if it has a written mandate saying what
            it may do, a term, a report-back date and a way to recall it.
          </p>
          <p>
            Write your group’s structure on one page. Call that page your Rule.
          </p>
        </div>
      </ZineGrid>

      <div className={`pt-10 pb-11 lg:pt-18 lg:pb-20 ${BAND}`}>
        <ZineGrid>
          <h2 className={`lg:col-span-full ${H2}`}>Four speeds</h2>
        </ZineGrid>
        <ZineArt
          name="001-four-speeds"
          alt="Four note shapes climb a staff, a black triangle for Just do it, a yellow oval for Do it and tell, a blue square for Ask first and a green diamond for Decide together."
          size={[1280, 115.5]}
          phone={[390, 69.3]}
        />
        <ZineGrid className="mt-8">
          <div className={COLUMN}>
            <p>
              Sort the decision before you pick a method. A group that treats
              every choice like a vote on its founding rules wears out its
              members, starting with those who have the least time. Buying rice
              does not need the whole group. Signing a five-year lease does.
            </p>
            <p>
              Ask how hard the decision is to undo. A rice order can change next
              week, while a lease, a hire, a public statement or a name on the
              bank account is hard to take back. Then ask who it touches. Moving
              one person’s shift needs fewer voices than changing everyone’s
              pay.
            </p>
          </div>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-9 lg:mt-[82px]">
        <ul className="flex flex-col gap-7 pr-6 lg:col-span-5 lg:mt-[66px]">
          {SPEEDS.map(({ name, note, text }) => (
            <li key={name} className="flex gap-4 lg:gap-6">
              <ZineArt
                name={`001-note-${note}`}
                alt=""
                size={[56, 56]}
                phone={[40, 40]}
                className="max-w-10 shrink-0 lg:max-w-14"
              />
              <p>
                <strong>{name}</strong> {text}
              </p>
            </li>
          ))}
        </ul>
        <ZineArt
          name="001-sort-a-decision"
          alt="A grid of four fields sorts a decision by how hard it is to undo and who it touches. Just do it holds one note, Ask first holds three, Do it and tell holds five and Decide together holds a tall stem crowded with notes."
          size={[564, 864]}
          phone={[350, 604]}
          className="mt-[50px] max-w-[564px] lg:col-span-6 lg:col-start-6 lg:mt-0"
        />
      </ZineGrid>

      <ZineGrid className="mt-14 lg:mt-24">
        <h2 className={`max-lg:max-w-[4.6em] lg:col-span-10 ${H2}`}>
          In an emergency anyone acts
        </h2>
      </ZineGrid>
      <ZineArt
        name="001-emergency"
        alt="A black triangle marks the moment someone acts, then a slur leads to a yellow oval within a day and another to a green diamond at the next meeting."
        size={[1280, 266]}
        phone={[390, 198]}
      />
      <dl className="sr-only">
        <dt>0 H</dt>
        <dd>Act to prevent harm.</dd>
        <dt>24 H</dt>
        <dd>Tell the group within a day.</dd>
        <dt>NEXT MEETING</dt>
        <dd>Review what happened.</dd>
      </dl>
      <ZineGrid className="mt-8">
        <div className={COLUMN}>
          <p>
            Suppose a pipe bursts over the pantry on a Sunday. The member with
            the key moves the food and calls a plumber without waiting for a
            meeting. Your Rule needs a line for that day. In an emergency anyone
            can act to prevent harm and spend up to a sum the Rule sets, then
            tell the group within a day. The next meeting looks at what they did
            and writes down what to do the next time a pipe bursts or a freezer
            dies.
          </p>
          <p>
            Ordinary spending needs dollar amounts too. For example, any member
            can spend up to fifty dollars from petty cash without asking, as
            long as they keep the receipt. Up to five hundred dollars takes two
            other members agreeing in the group’s chat thread, and anything over
            five hundred goes to the full meeting. Read the numbers aloud once a
            year and raise them when prices rise.
          </p>
        </div>
        <div className="mt-12 mb-10 lg:col-span-9 lg:col-start-3 lg:mb-20">
          <h3
            className={`text-[length:calc(52*var(--px))] leading-[calc(56/52)] lg:text-[length:calc(64*var(--px))] lg:leading-[1.125] ${CASLON}`}
          >
            Our numbers
          </h3>
          <div className={`mt-[7px] ${FIELD}`}>
            <p>
              Anyone can spend up to <Dollars /> from petty cash.
            </p>
            <p>
              Up to <Dollars /> takes <Blank className="w-[2em]" /> members
              agreeing in the thread.
            </p>
            <p>
              Over <Dollars /> goes to the full meeting.
            </p>
            <p>
              In an emergency anyone can spend up to <Dollars /> and must tell
              the group within <Blank className="w-[2em]" /> hours.
            </p>
            <p>
              Agreed <Blank kind="date" />
            </p>
          </div>
        </div>
      </ZineGrid>

      <div className={`pt-10 pb-11 lg:pt-18 lg:pb-20 ${BAND}`}>
        <StaffHeading>
          <span className="block max-lg:max-w-[3.4em]">
            Ways to decide <br className="max-lg:hidden" />
            together
          </span>
        </StaffHeading>
        <ZineGrid className="mt-[39px] lg:mt-11">
          <p className="lg:col-span-7 lg:col-start-3">
            Most groups mix these. Write down which one you use for what.
          </p>
        </ZineGrid>
        <Method
          play="bottom-5"
          art={
            <ZineArt
              name="001-consensus"
              alt="Green diamonds start far apart on the staff and draw closer in each repeat until four share one line and one rests to stand aside."
              size={[1280, 282]}
              phone={[390, 252]}
            />
          }
        >
          <p>
            <strong>Consensus.</strong> Someone brings a proposal and the group
            amends it until everyone can live with it, though a member who still
            disagrees can stand aside or block. Standing aside says “I will not
            help and I will not stop you,” while a block says “This crosses a
            line for the whole group.” Consensus leaves no outvoted side. Keep
            it for decisions that only work when everyone is behind them, such
            as the group’s purpose and its name. Joining follows the conditions
            written in the Rule, so one block cannot keep a newcomer out.
            Removal has its own vote in{" "}
            <a href="#trouble" className={LINK}>
              Trouble
            </a>
            .
          </p>
          <p>
            Consensus can fail. Over time a block can harden into one person’s
            veto over matters of taste. Or the people who started the group
            become the only ones whose agreement counts, which is Freeman’s
            hidden structure again.
          </p>
        </Method>
      </div>
      <Method
        className="mt-10 lg:mt-16"
        play="bottom-2.5"
        art={
          <ZineArt
            name="001-consent"
            alt="A proposal starts as a yellow oval, an objection lifts it to a blue square and it lands as a green diamond, with a dashed line ahead for the review date."
            size={[1280, 256]}
            phone={[390, 244]}
          />
        }
      >
        <p>
          <strong>Consent.</strong> Consent asks a smaller question than
          consensus. A proposal passes when no member has a reasoned objection
          to it. The test is whether it is good enough for now and safe enough
          to try until a review date, and an objection helps the group improve
          it. Consent comes from sociocracy, a way of running a group through
          linked circles that Ted Rau and Jerry Koch-Gonzalez teach in Many
          Voices One Song. It fits most decisions. Put the test in writing so
          the facilitator cannot decide alone what counts as reasoned, and count
          an objection only if it names a harm to the group’s stated aims.
        </p>
      </Method>
      <Method
        play="bottom-2"
        art={
          <ZineArt
            name="001-do-ocracy"
            alt="One note says what someone plans to do, a pause leaves room for a concern and then seven notes run upward without stopping."
            size={[1280, 216]}
            phone={[390, 228]}
          />
        }
      >
        <p>
          <strong>Do-ocracy.</strong> Whoever does the work decides how. For
          reversible work that means Just do it or Do it and tell. For harder
          work it means Ask first. Anyone can raise a concern. If nobody does,
          go ahead. Between meetings do-ocracy keeps restocking, rides and other
          unclaimed jobs moving.
        </p>
        <p>
          Doing can also become a way to skip deciding, like buying a freezer
          and telling the group after. And the work drifts to whoever is around
          most, often the member who needs no paid job or cannot find one.
        </p>
      </Method>
      <Method
        play="top-0"
        art={
          <ZineArt
            name="001-circles"
            alt="Notes from the whole group run along a staff that loops into three circles, each with its own notes, and three notes report back at the end."
            size={[1280, 874]}
            phone={[390, 422]}
          />
        }
      >
        <p>
          <strong>Delegating to circles.</strong> A group can hand a defined
          piece of its power to a smaller circle or a single role. The written
          mandate names the circle’s aim, what it may decide and what it may
          spend, plus a term, a report-back date and a way for members to recall
          it. Inside that mandate the circle decides by consent and sends a
          delegate to the full meeting. A group too big to meet all at once can
          let the delegates meet instead to sort out work that crosses circles.
          A delegate carries the circle’s decision and nothing more, and the
          circle can replace its delegate at any meeting. Anything on the Decide
          together list still goes to all the members. Every circle gets an end
          date, and the full meeting can renew it.
        </p>
        <p>
          Delegation fits finance, finding candidates for a new hire, the
          pickups in a food group and, in a tenant union, dealings with the
          landlord. Send two to the landlord, because a member who goes alone
          becomes the one the landlord pressures. The two agree to nothing on
          the call and report back to the members.
        </p>
      </Method>
      <Method
        art={
          <ZineArt
            name="001-voting"
            alt="Eight filled squares stand high on the staff for yes and four empty squares sit low for no."
            size={[1280, 246]}
            phone={[390, 204]}
          />
        }
      >
        <p>
          <strong>Voting.</strong> Each member votes once. A majority or a
          two-thirds share passes the proposal. Unions vote before a strike
          because the count shows both the boss and the members where they
          stand. A vote also leaves losers, so keep it for choices among
          options, such as which weekend to hold the retreat, and for decisions
          with a deadline. State co-op law often requires a member vote on a few
          things, such as electing the board, changing the bylaws and closing
          the co-op. Check your state’s statute. Consent cannot replace a vote
          the law requires, and changing the bylaws often needs one. Change the
          parts of your Rule that are not in the bylaws by consensus or consent
          where you can. Write down which kind of vote you use if consensus or
          consent fails.
        </p>
      </Method>
      <Method
        art={
          <ZineArt
            name="001-rotation"
            alt="The same four shapes play in four bars and each bar starts with a different shape."
            size={[1280, 160]}
            phone={[390, 180]}
          />
        }
      >
        <p>
          <strong>Rotation and lot.</strong> Rotate roles on a schedule or by
          drawing names from a jar, including the facilitator, the note taker
          and whoever reads the bank statement or talks to the press. A new
          facilitator may run a clumsy meeting or two. That is how the skill
          spreads. Let people opt out of a turn. Some roles need continuity,
          such as keeping the books, running payroll, holding the permits and
          dealing with the lender. Give those roles a long term and a second
          holder in training, and rotate who reviews them.
        </p>
      </Method>
      <ZineGrid className="mt-12">
        <div className="lg:col-span-9 lg:col-start-3">
          <ul className={FIELD}>
            {Array.from({ length: 6 }, (_, line) => (
              <li key={line} className="flex items-baseline gap-[0.3em]">
                <span className="shrink-0">We use</span>
                <Blank className="w-0 grow-2" />
                <span>for</span>
                <Blank className="w-0 grow-3" />
              </li>
            ))}
          </ul>
          <div className="mt-[18px] flex flex-col leading-[44px] text-[17px] lg:flex-row lg:gap-11">
            <p>
              WRITTEN <Blank kind="date" />
            </p>
            <p>
              REVIEWED <Blank kind="date" />
            </p>
          </div>
        </div>
      </ZineGrid>

      <div className="mt-13 lg:mt-24">
        <StaffHeading>The meeting</StaffHeading>
      </div>
      <ZineGrid className="mt-[39px] lg:mt-11">
        <div className={COLUMN}>
          <p>
            <strong>Bring proposals.</strong> What to do about the storage unit
            is a topic. A topic can eat an hour. Giving notice on the unit by
            the thirtieth and moving the shelves into a member’s garage is a
            proposal. So is splitting this month’s four hundred dollars of aid
            money between the next two requests on the list. Post a proposal a
            few days ahead so nobody decides on first hearing.
          </p>
          <p>
            <strong>Give the meeting roles and rotate them.</strong> A
            facilitator keeps the group on the question and stops the loudest
            person from taking it over. A stack keeper runs a progressive stack,
            which puts people who have spoken less, or usually get heard less,
            at the front of the line. A note taker writes down each decision and
            its reason and leaves the debate out. A timekeeper is allowed to be
            annoying. None of them decides the question.
          </p>
          <h3 className="font-bold">Run the question in rounds.</h3>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-7 lg:mt-6">
        <div className="lg:col-span-full">
          <span
            role="img"
            className="sr-only"
            aria-label="Six bars of music, one for each round. The first holds three open notes and the last holds one large green diamond, the decision."
          />
          <ol className="grid grid-cols-2 gap-y-7 text-[17px] leading-[22px] lg:grid-cols-[168fr_153fr_221fr_160fr_267fr_183fr] lg:text-[18px] lg:leading-[24px]">
            {ROUNDS.map((round, index) => (
              <li key={round}>
                <ZineArt
                  name={`001-round-${index + 1}`}
                  alt=""
                  size={
                    (
                      [
                        [167.8, 143],
                        [152.6, 143],
                        [221.2, 143],
                        [160.2, 143],
                        [267, 143],
                        [183.1, 143],
                      ] as const
                    )[index]
                  }
                  phone={[175, 99]}
                />
                <p className="mt-3 pr-3.5">
                  <strong aria-hidden="true">{index + 1}</strong> {round}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-14 lg:mt-12">
        <div className={COLUMN}>
          <p>
            Between meetings the group’s chat thread can decide too. Give the
            proposal a deadline long enough for members who check in weekly, and
            phone anyone who is not in the thread. For Ask first, silence by the
            deadline means go. Leases, hires, removals and money over the
            thread’s spending limit always go to the meeting. For the rest of
            the Decide together list, a quorum must answer, and the answers must
            meet the standard your Rule sets for the full meeting. A quorum is
            the smallest number of members your Rule says can decide. Any block
            or reasoned objection moves the proposal to the meeting. Where the
            law requires a member vote, a thumbs-up counts only if state law and
            your bylaws allow voting by message. Whoever posted the proposal
            pins the result. At thirty messages stop typing and meet.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-12 lg:mt-16">
        <h3 className="font-bold lg:col-span-full">Signals for the thread.</h3>
        <ul className="mt-2 grid grid-cols-2 gap-y-8 text-[16px] leading-[20px] lg:col-span-full lg:mt-3 lg:grid-cols-3 lg:gap-y-12 lg:text-[18px] lg:leading-[24px]">
          {SIGNALS.map(({ art, alt, name, rest }) => (
            <li key={art}>
              <ZineArt
                name={`001-signal-${art}`}
                alt={alt}
                size={[384, 180]}
                phone={[175, 120]}
              />
              <p className="mt-0.5 max-w-[300px] pr-3 lg:mt-1">
                <strong>{name}</strong>
                {rest}
              </p>
            </li>
          ))}
        </ul>
      </ZineGrid>
      <ZineGrid className="mt-12 lg:mt-18">
        <p className="lg:col-span-7 lg:col-start-3">
          <strong>Keep a decision log.</strong> Give each decision one line in a
          shared document, with the date, what the group decided and why, who
          does it, who checks and the review date. Without a log, settled
          questions come back. A decision about one person’s aid or legal
          situation goes to two or three members your Rule names. They are never
          the people named to hear conflicts. The log records only that they
          decided.
        </p>
        <div className="mt-12 mb-10 lg:col-span-full lg:mb-20">
          <dl
            className={`grid grid-cols-2 gap-x-4 border-black pt-2.5 text-[13px] leading-[18px] max-lg:border-b-2 max-lg:pb-3 lg:gap-x-0 lg:border-b lg:pt-0 lg:text-[14px] ${LOG_COLUMNS}`}
          >
            {LOG.map((column, index) => (
              <div
                key={column}
                className={`max-lg:mb-1 lg:border-black lg:not-first:border-l ${
                  index === 1 || index === 2
                    ? "max-lg:col-span-2"
                    : index === 0 || index === 5
                      ? "max-lg:col-span-2 max-lg:w-[calc(50%-8px)]"
                      : ""
                }`}
              >
                <dt
                  className={`lg:h-7 lg:border-b-2 lg:border-black ${index ? "lg:pl-2.5" : ""}`}
                >
                  {column}
                </dt>
                <dd className="h-9 border-black max-lg:border-b lg:h-14">
                  <span className="sr-only">
                    <Blank />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <div aria-hidden="true" className="max-lg:hidden">
            {[2, 3, 4].map((row) => (
              <div
                key={row}
                className={`grid border-b border-black ${LOG_COLUMNS}`}
              >
                {LOG.map((column) => (
                  <span
                    key={column}
                    className="h-14 border-black not-first:border-l"
                  />
                ))}
              </div>
            ))}
          </div>
          <DrawnButton
            className={`mt-6 w-[125px] border border-black text-[22px] ${CASLON}`}
          >
            Add a line
          </DrawnButton>
        </div>
      </ZineGrid>

      <div className={`pt-10 pb-11 lg:pt-18 lg:pb-20 ${BAND}`}>
        <ZineGrid>
          <h2 id="trouble" className={`scroll-mt-8 lg:col-span-full ${H2}`}>
            Trouble
          </h2>
        </ZineGrid>
        <ZineArt
          name="001-same-three"
          alt="Six ovals play in the first bar, four in the second and three in the third, and the same three black ones are in every bar."
          size={[1280, 117]}
          phone={[390, 70.2]}
        />
        <ZineGrid className="mt-8 gap-y-4 lg:gap-y-11">
          {TROUBLE.map(({ name, text }) => (
            <p key={name} className="lg:contents">
              <strong className="lg:col-span-4 lg:-mt-0.5 lg:font-[family-name:var(--font-libre-caslon-condensed)] lg:text-[length:calc(34*var(--px))] lg:leading-[calc(36/34)] lg:font-normal">
                {name}
              </strong>{" "}
              <span className="lg:col-span-6">{text}</span>
            </p>
          ))}
        </ZineGrid>
      </div>

      <ZineArt
        name="001-steps"
        alt="Three black flags on tall stems stand lower with each step. The fourth bar holds only a rest."
        size={[1280, 452]}
        phone={[390, 464]}
        className="mt-10 lg:mt-16"
      />
      <ol className="sr-only">
        <li>A reminder.</li>
        <li>A conversation about what got in the way and what would help.</li>
        <li>A change of role, with a date to try again.</li>
        <li>Removal from the role.</li>
      </ol>
      <ZineGrid className="mt-8">
        <div className={COLUMN}>
          <p>
            To remove someone from the group, give them written notice of what
            they are said to have done and a chance to answer. Then hold a
            two-thirds vote. That member does not vote, and neither does anyone
            the named people judge too close to that member or to whoever raised
            the complaint. When safety is at risk, the people your group named
            to hear conflicts hear it first. The meeting hears their
            recommendation and the reasons they can share without exposing
            anyone, then votes. A removed member can appeal to a later meeting,
            and the Rule says when they may ask to return. In a worker co-op
            removal is also a firing. In a housing co-op it is an eviction, and
            only a court can order that. Call a lawyer before you write these
            steps into the bylaws.
          </p>
          <p>
            <ZineLink number="005">005 The Smallest Room</ZineLink> says who the
            named people are and who reviews an appeal after a safety conflict.
          </p>
        </div>
      </ZineGrid>

      <div className="mt-14 lg:mt-24">
        <StaffHeading>One page</StaffHeading>
      </div>
      <ZineGrid className="mt-[63px] mb-10 lg:mt-17 lg:mb-20">
        <h3
          className={`text-[length:calc(27*var(--px))] leading-[calc(32/27)] lg:col-span-9 lg:col-start-3 lg:text-[length:calc(32*var(--px))] lg:leading-[calc(38/32)] ${CASLON}`}
        >
          Answer these together on one page. That page is your Rule.
        </h3>
        <ol className="mt-8 border-t-2 border-black text-[18px] leading-[26px] lg:col-span-9 lg:col-start-3 lg:text-[20px]">
          {QUESTIONS.map((question, index) => (
            <li
              key={question}
              className="flex gap-0 border-b border-black pt-3.5 pb-[63px] lg:min-h-[81px] lg:pb-3.5"
            >
              <strong aria-hidden="true" className="w-8 shrink-0 lg:w-10">
                {index + 1}
              </strong>
              <span className="lg:max-w-[377px]">{question}</span>
              <span className="sr-only">
                <Blank />
              </span>
            </li>
          ))}
        </ol>
        <div
          aria-hidden="true"
          className={`mt-7 mb-14 flex gap-4 text-[22px] lg:col-span-9 lg:col-start-3 ${CASLON}`}
        >
          <DrawnButton className="w-[81px] bg-black text-white">
            Print
          </DrawnButton>
          <DrawnButton className="w-[86px] border border-black">
            Clear
          </DrawnButton>
        </div>
        <div className={COLUMN}>
          <p>
            Tape the page to the wall where the group meets, or pin it to the
            top of the thread. Read it aloud to the next person who joins, write
            the date beside question 12 and read it again whenever the Rule
            changes.
          </p>
          <p>
            If your group incorporates, its articles and bylaws are the legal
            documents, and state law decides anything they leave out. Write the
            Rule’s choices on voting, membership and removal into the bylaws. A
            co-op formed as a corporation usually must have a board. Unless the
            bylaws keep leases, hires and pay for the members, the board decides
            them. Say in the bylaws how members remove a director. A co-op
            formed as a limited liability company can be run by its members with
            no board.
          </p>
        </div>
      </ZineGrid>

      <div className={`pt-10 pb-11 lg:pt-18 lg:pb-20 ${BAND}`}>
        <div className="relative">
          <ZineArt
            name="001-new-britain"
            alt="The melody of New Britain in four shape notes, with a triangle, an oval and a square for its steps."
            size={[1280, 701]}
            phone={[390, 652]}
          />
          <Play className="bottom-0" />
        </div>
        <ZineGrid className="mt-[77px] gap-y-12 lg:mt-[18px]">
          <div className="lg:col-span-4">
            <h3 className={HEAD}>Read.</h3>
            <ul className={LIST}>
              <li>
                Jo Freeman, The Tyranny of Structurelessness. 1972. Free for
                anyone to read online.
              </li>
              <li>Seeds for Change, A Consensus Handbook. 2013.</li>
              <li>
                Ted Rau and Jerry Koch-Gonzalez, Many Voices One Song. 2018.
              </li>
              <li>Jessica Gordon Nembhard, Collective Courage. 2014.</li>
            </ul>
          </div>
          <div className="lg:col-span-4">
            <h3 className={HEAD}>Call.</h3>
            <ul className={LIST}>
              <li>
                U.S. Federation of Worker Cooperatives, the national group for
                worker co-ops,{" "}
                <a href="https://www.usworker.coop" className={LINK}>
                  usworker.coop
                </a>
              </li>
              <li>
                Democracy at Work Institute, training and research on worker
                ownership,{" "}
                <a href="https://institute.coop" className={LINK}>
                  institute.coop
                </a>
              </li>
            </ul>
          </div>
          <div className="lg:col-span-4">
            <h3 className={HEAD}>Sources.</h3>
            <ul className={LIST}>
              <li>Laws checked in December 2026. This is not legal advice.</li>
              <li>
                Jessica Gordon Nembhard, Collective Courage, on Ella Baker and
                the Young Negroes’ Cooperative League.
              </li>
            </ul>
          </div>
          <div className="lg:col-span-6">
            <AlsoInAnthology
              number="001"
              headingClassName={HEAD}
              listClassName="mt-2 flex flex-col gap-2 text-[17px] leading-[30px] lg:text-[18px]"
            />
          </div>
          <div className="lg:col-span-6">
            <p
              className={`text-[length:calc(32*var(--px))] leading-[1.125] ${CASLON}`}
            >
              Write your Rule at communityrule.info.
            </p>
            <h3 className={`mt-8 ${HEAD}`}>Colophon.</h3>
            <div className={LIST}>
              <p>CommunityRule Anthology 001</p>
              <p>Roles, Yes. Bosses, No</p>
              <p>By prefigure.coop. 2027</p>
              <p>Set in Libre Caslon Condensed and Old Standard.</p>
              <p>
                Free to copy, retype and translate. Licensed under CC BY-SA 4.0.
              </p>
              <p>
                The tune above is New Britain, named in The Southern Harmony,
                1835.
              </p>
            </div>
          </div>
        </ZineGrid>
      </div>
    </ZinePage>
  );
}
