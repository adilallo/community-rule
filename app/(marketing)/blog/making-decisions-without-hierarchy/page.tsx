import localFont from "next/font/local";
import type { ReactNode } from "react";
import { oldStandard } from "../../../fonts/old-standard/oldStandard";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import ClearPart from "../_components/ClearPart";
import PrintPart from "../_components/PrintPart";
import { FOCUS } from "../_components/focus";
import { TypedBlank, TypedBox, TypedDate } from "../_components/TypedField";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import { CASLON, OUTLINED, SOLID } from "./_components/buttons";
import DecisionLog from "./_components/DecisionLog";
import PlayedDrawing from "./_components/PlayedDrawing";
import SortADecision, { type Way } from "./_components/SortADecision";

const caslon = localFont({
  src: "../../../fonts/libre-caslon-condensed-latin.woff2",
  weight: "400 700",
  variable: "--font-libre-caslon-condensed",
});
export const metadata = zineMetadata("001");

const H2 = `${CASLON} text-[length:max(68px,11.4cqw)] leading-[0.86] max-lg:text-balance lg:text-[length:calc(145.9*var(--px))] max-md:large-text:text-[10.4cqw] md:large-text:text-[8cqw] lg:large-text:text-[length:calc(100*var(--px))]`;
const COLUMN =
  "flex flex-col gap-4 md:gap-5 lg:col-span-7 lg:col-start-3 lg:gap-5";
const BAND = "bg-[#ffe800]";
const FORM = `${CASLON} text-[28px] leading-[48px] md:text-[34px] md:leading-[54px] lg:text-[length:calc(40*var(--px))] lg:leading-[1.5] max-md:large-text:text-[22px]`;
const HEAD =
  "text-[20px] leading-[26px] font-bold max-md:large-text:text-[17px]";
const LIST =
  "mt-2 flex flex-col gap-2 text-[17px] leading-[26px] md:text-[18px]";
/** From the foot of a heading that stands on a staff to the words under it. */
const UNDER_STAFF = "mt-[39px] md:mt-[calc(44px+2.23cqw)] lg:mt-11";

const LINK = `underline decoration-1 underline-offset-[0.2em] ${FOCUS}`;

/** What people write in the forms, in this browser. */
const PART = "zine-001";
const ANSWERS = "zine-001-questions";
const LINE = "h-10 md:h-11 large-text:h-auto";
/** The words of a drawing, which cannot grow with the text. */
const DRAWN = `sr-only large-text:not-sr-only large-text:mt-4! large-text:mx-5! md:large-text:mx-8! lg:large-text:mx-10! lg2:large-text:mx-16!`;

function Dollars({ name, label }: { name: string; label: string }) {
  return (
    <span className="whitespace-nowrap">
      $
      <TypedBlank
        part={PART}
        name={name}
        label={label}
        inputMode="decimal"
        className={`w-[4em] ${LINE}`}
      />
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
        tablet={[768, 60]}
        small={[320, 48]}
        className="absolute inset-x-0 bottom-0 max-[375px]:-bottom-[11px] md:max-lg:-bottom-[2.23cqw]"
      />
      <ZineGrid>
        <h2 id={id} className={`relative scroll-mt-8 lg:col-span-full ${H2}`}>
          {children}
        </h2>
      </ZineGrid>
    </div>
  );
}

function Method({
  art,
  children,
  className = "mt-11",
}: {
  art: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {art}
      <ZineGrid className="mt-8 lg:mt-0 lg:large-text:mt-6">
        <div className={COLUMN}>{children}</div>
      </ZineGrid>
    </div>
  );
}

const WAYS: Way[] = [
  {
    name: "Just do it",
    file: "just-do-it",
    lines: ["Just do it"],
    text: "Reversible and mostly yours. Restock the shelf or answer the email without asking.",
  },
  {
    name: "Do it and tell",
    file: "do-it-and-tell",
    lines: ["Do it", "and tell"],
    text: "Reversible but it affects everyone. Rearrange the storage room or move the pickup by half an hour, then post the change where everyone sees it before the next shift.",
  },
  {
    name: "Ask first",
    file: "ask-first",
    lines: ["Ask first"],
    text: "Hard to undo but it falls mostly on you or your working group, like spending that group’s budget or promising to staff a table at a partner’s event. Post what you intend and wait a few days for objections.",
  },
  {
    name: "Decide together",
    file: "decide-together",
    lines: ["Decide together"],
    text: "Leases, hires, pay, the conditions for joining, removing a member and taking the city’s grant. These are hard to undo and affect everyone. Any change to the Rule belongs here too, and so does splitting a month’s aid money when more people ask than the group can cover.",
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
    text: "If it takes four meetings to pick a logo, the group never sorted the decision first. A logo is Do it and tell for whoever offered to draw it.",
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
        steps for when someone does not do what they said, like a new member who
        keeps missing shifts.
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
      className={`${caslon.variable} ${oldStandard.variable} font-[family-name:var(--font-old-standard)] text-[18px] leading-[27px] text-black max-lg:text-pretty md:text-[20px] md:leading-[29px] large-text:wrap-break-word large-text:[--spacing:4px]`}
    >
      {/* The words stand on the drawing, so they grow with it. */}
      <div
        className={`relative [--u:calc(100cqw/320)] min-[375px]:[--u:calc(100cqw/390)] md:[--u:calc(100cqw/768)] lg:[--u:calc(100cqw/1280)] large-text:pb-8 large-text:[&>:not(picture)]:mt-6 large-text:[&>:not(picture)]:mx-5 md:large-text:[&>:not(picture)]:mx-8 lg:large-text:[&>:not(picture)]:mx-16 ${BAND}`}
      >
        <ZineArt
          name="001-cover"
          alt="On yellow, five staff lines run across the page. Four large notes climb them, a black triangle, a white oval, a blue square and a green diamond."
          size={[1280, 756]}
          phone={[390, 576]}
          tablet={[768, 438]}
          small={[320, 531]}
          first
        />
        <h1
          className={`absolute top-[calc(14*var(--u))] left-[calc(18.3*var(--u))] text-[length:calc(86.4*var(--u))] leading-[0.97] max-[375px]:text-[length:calc(69.14*var(--u))] md:max-lg:top-[calc(12*var(--u))] md:max-lg:left-[calc(29.9*var(--u))] md:max-lg:text-[length:calc(103.2*var(--u))] md:max-lg:leading-[0.93] lg:top-[calc(20*var(--u))] lg:left-[calc(60.5*var(--u))] lg:text-[length:calc(172*var(--u))] lg:leading-[0.93] large-text:static max-lg:large-text:text-[10cqw] lg:large-text:text-[length:calc(110*var(--u))] ${CASLON}`}
        >
          Roles, Yes. <br />
          Bosses, No
        </h1>
        <p
          className={`absolute top-[calc(197.6*var(--u))] left-[calc(20*var(--u))] w-[calc(350*var(--u))] text-[length:calc(25*var(--u))] leading-[1.12] max-[375px]:top-[calc(164.1*var(--u))] max-[375px]:w-[calc(280*var(--u))] md:max-lg:top-[calc(382.4*var(--u))] md:max-lg:left-[calc(32*var(--u))] md:max-lg:w-[calc(430*var(--u))] md:max-lg:text-[length:calc(22*var(--u))] md:max-lg:leading-[calc(24/22)] lg:top-[calc(654*var(--u))] lg:left-[calc(64*var(--u))] lg:w-[calc(480*var(--u))] lg:text-[length:calc(30*var(--u))] lg:leading-[calc(34/30)] large-text:static large-text:w-auto ${CASLON}`}
        >
          Somebody in your group already decides. Write down who.
        </p>
        <div className="absolute right-[calc(20*var(--u))] bottom-[calc(24*var(--u))] text-right text-[length:calc(16*var(--u))] leading-[calc(21/16)] font-bold md:max-lg:right-[calc(32*var(--u))] md:max-lg:bottom-[calc(28*var(--u))] lg:right-[calc(64*var(--u))] lg:bottom-[calc(46*var(--u))] large-text:static large-text:text-left">
          <p>By prefigure.coop</p>
          <p>CommunityRule Anthology 001</p>
        </div>
      </div>

      <ZineGrid className="mt-10 md:mt-16 lg:mt-20">
        <h2 id="who-decides" className={`scroll-mt-8 lg:col-span-full ${H2}`}>
          Who decides
        </h2>
      </ZineGrid>
      <ZineArt
        name="001-one-note"
        alt="One huge black note stands alone on an empty staff with no name beside it."
        size={[1280, 326]}
        phone={[390, 174]}
        tablet={[768, 326]}
        small={[320, 174]}
      />
      <ZineGrid className="mt-12 md:mt-16">
        <p
          className={`text-[34px] leading-[39px] max-lg:text-balance md:text-[46px] md:leading-[54px] lg:col-span-full lg:max-w-[1082px] lg:text-[length:calc(60*var(--px))] lg:leading-[calc(68/60)] max-md:large-text:text-[27px] ${CASLON}`}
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
        tablet={[768, 140]}
        small={[320, 140]}
        className="mt-19 md:mt-25"
      />
      <p
        aria-hidden="true"
        className="hidden large-text:mt-4 large-text:block large-text:mx-5 md:large-text:mx-8 lg:large-text:mx-10 lg2:large-text:mx-16"
      >
        Roles that answer to the members
      </p>
      <ZineGrid className="mt-8 mb-10 md:mb-16 lg:mb-20">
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

      <div className={`pt-10 pb-11 md:pt-18 md:pb-20 ${BAND}`}>
        <ZineGrid>
          <h2 className={`lg:col-span-full ${H2}`}>Four speeds</h2>
        </ZineGrid>
        <ZineArt
          name="001-four-speeds"
          alt="Four note shapes climb a staff, a black triangle for Just do it, a yellow oval for Do it and tell, a blue square for Ask first and a green diamond for Decide together."
          size={[1280, 115.5]}
          phone={[390, 69.3]}
          tablet={[768, 92.4]}
          small={[320, 69.3]}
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
              bank account is hard to take back. Then ask who it affects. Fewer
              people need a say in moving one person’s shift than in changing
              everyone’s pay.
            </p>
          </div>
        </ZineGrid>
      </div>
      <SortADecision
        ways={WAYS}
        answers={{
          undo: ["REVERSIBLE", "HARD TO UNDO"],
          who: ["MOSTLY YOURS", "AFFECTS EVERYONE"],
        }}
        alt="A grid of four fields sorts a decision by how hard it is to undo and who it affects. Just do it holds one note, Ask first holds three, Do it and tell holds five and Decide together holds a tall stem crowded with notes."
        clear="Clear"
        className="mt-9 md:mt-18 lg:mt-[82px]"
      />

      <ZineGrid className="mt-14 md:mt-20 lg:mt-24">
        <h2 className={`max-md:max-w-[4.6em] lg:col-span-10 ${H2}`}>
          In an emergency anyone acts
        </h2>
      </ZineGrid>
      <ZineArt
        name="001-emergency"
        alt="A black triangle marks the moment someone acts, then a slur leads to a yellow oval within a day and another to a green diamond at the next meeting."
        size={[1280, 266]}
        phone={[390, 198]}
        tablet={[768, 274]}
        small={[320, 198]}
      />
      <dl className={DRAWN}>
        <dt>0 H</dt>
        <dd>Act to prevent harm.</dd>
        <dt>24 H</dt>
        <dd>Tell the group within a day.</dd>
        <dt>NEXT MEETING</dt>
        <dd>Review what happened.</dd>
      </dl>
      <ZineGrid className="mt-8 md:max-lg:mt-3">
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
            long as they keep the receipt. Spending up to five hundred dollars
            needs two other members to agree in the group’s chat thread, and
            anything over five hundred goes to the full meeting. Read the
            numbers aloud once a year and raise them when prices rise.
          </p>
        </div>
        <div className="mt-12 mb-10 md:mb-16 lg:col-span-9 lg:col-start-3 lg:mb-20">
          <h3
            className={`text-[52px] leading-[56px] md:text-[64px] md:leading-[72px] lg:text-[length:calc(64*var(--px))] lg:leading-[1.125] max-md:large-text:text-[36px] ${CASLON}`}
          >
            Our numbers
          </h3>
          <div className={`mt-[7px] ${FORM}`}>
            <p>
              Anyone can spend up to{" "}
              <Dollars name="petty-cash" label="Dollars from petty cash" /> from
              petty cash.
            </p>
            <p>
              Up to <Dollars name="agreement" label="Dollars with agreement" />{" "}
              takes{" "}
              <TypedBlank
                part={PART}
                name="members"
                label="How many members"
                inputMode="numeric"
                className={`w-[2em] ${LINE}`}
              />{" "}
              members agreeing in the thread.
            </p>
            <p>
              Over{" "}
              <Dollars
                name="full-meeting"
                label="Dollars before the full meeting"
              />{" "}
              goes to the full meeting.
            </p>
            <p>
              In an emergency anyone can spend up to{" "}
              <Dollars name="emergency" label="Dollars in an emergency" /> and
              must tell the group within{" "}
              <TypedBlank
                part={PART}
                name="hours"
                label="Hours"
                inputMode="numeric"
                className={`w-[2em] ${LINE}`}
              />{" "}
              hours.
            </p>
            <p className="max-md:large-text:text-[16px]">
              Agreed{" "}
              <TypedDate
                part={PART}
                name="agreed"
                label="Agreed"
                className={LINE}
              />
            </p>
          </div>
        </div>
      </ZineGrid>

      <div className={`pt-10 pb-11 md:pt-18 md:pb-20 ${BAND}`}>
        <StaffHeading>
          <span className="block max-md:max-w-[3.4em]">
            Ways to decide <br className="max-md:hidden" />
            together
          </span>
        </StaffHeading>
        <ZineGrid className={UNDER_STAFF}>
          <p className="lg:col-span-7 lg:col-start-3">
            Most groups mix these. Write down which one you use for what.
          </p>
        </ZineGrid>
        <Method
          art={
            <PlayedDrawing
              name="consensus"
              alt="Green diamonds start far apart on the staff and draw closer in each repeat until four share one line and one rests to stand aside."
              play="Play"
              title="Consensus"
              labels={[
                "Someone brings a proposal.",
                "amend until everyone can live with it",
                "stand aside",
                "Everyone can live with it. One stands aside.",
              ]}
            />
          }
        >
          <p>
            <strong>Consensus.</strong> Someone brings a proposal and the group
            amends it until everyone can live with it, though a member who still
            disagrees can stand aside or block. Standing aside says “I will not
            help and I will not stop you,” while a block says “This crosses a
            line for the whole group.” With consensus nobody gets outvoted. Keep
            it for decisions that only work when everyone is behind them, such
            as the group’s purpose and its name. Joining follows the conditions
            written in the Rule, so one block cannot keep a newcomer out.
            Removing a member takes a separate vote, explained under{" "}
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
        className="mt-10 md:mt-16"
        art={
          <PlayedDrawing
            name="consent"
            alt="A proposal starts as a yellow oval, an objection lifts it to a blue square and it lands as a green diamond, with a dashed line ahead for the review date."
            play="Play"
            title="Consent"
            labels={[
              "good enough for now",
              "safe enough to try",
              "REVIEW DATE",
              "an objection improves it",
              "The test, in writing.",
            ]}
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
        art={
          <PlayedDrawing
            name="do-ocracy"
            alt="One note says what someone plans to do, a pause leaves room for a concern and then seven notes run upward without stopping."
            play="Play"
            title="Do-ocracy"
            labels={[
              "say it where everyone can see it",
              "anyone can raise a concern",
              "if nobody does, go ahead",
            ]}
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
        art={
          <PlayedDrawing
            name="circles"
            alt="Notes from the whole group run along a staff that loops into three circles, each with its own notes, and three notes report back at the end."
            play="Play"
            title="Delegating to circles"
            labels={["the whole group", "a circle", "a circle", "report back"]}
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
          landlord. Send two members to the landlord, because a member who goes
          alone becomes the one the landlord pressures. The two agree to nothing
          on the spot and report back to the members.
        </p>
      </Method>
      <Method
        art={
          <PlayedDrawing
            name="voting"
            alt="Eight filled squares stand high on the staff for yes and four empty squares sit low for no."
            play="Play"
            title="Voting"
            labels={[
              "yes",
              "a majority or a two-thirds share carries it",
              "no",
            ]}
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
          <PlayedDrawing
            name="rotation"
            alt="The same four shapes play in four bars and each bar starts with a different shape."
            play="Play"
            title="Rotation and lot"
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
          <ul className={FORM}>
            {Array.from({ length: 6 }, (_, line) => (
              <li
                key={line}
                className="flex items-baseline gap-[0.3em] max-lg:large-text:block"
              >
                <span className="shrink-0">We use</span>
                <TypedBox
                  part={PART}
                  name={`method-${line}`}
                  label={`Method ${line + 1}`}
                  className="w-0 grow-2 border-b-[1.5px] border-black max-lg:large-text:w-auto"
                  textClassName="px-1.5 pt-[0.2em] leading-[1.1]"
                />
                <span>for</span>
                <TypedBox
                  part={PART}
                  name={`decision-${line}`}
                  label={`Kind of decision ${line + 1}`}
                  className="w-0 grow-3 border-b-[1.5px] border-black max-lg:large-text:w-auto"
                  textClassName="px-1.5 pt-[0.2em] leading-[1.1]"
                />
              </li>
            ))}
          </ul>
          <div className="mt-[18px] flex flex-col text-[17px] leading-[44px] md:flex-row md:gap-11 max-md:large-text:text-[15px]">
            <p>
              WRITTEN{" "}
              <TypedDate
                part={PART}
                name="written"
                label="Written"
                className="h-[26px] large-text:h-auto"
              />
            </p>
            <p>
              REVIEWED{" "}
              <TypedDate
                part={PART}
                name="reviewed"
                label="Reviewed"
                className="h-[26px] large-text:h-auto"
              />
            </p>
          </div>
        </div>
      </ZineGrid>

      <div className="mt-13 md:mt-20 lg:mt-24">
        <StaffHeading>The meeting</StaffHeading>
      </div>
      <ZineGrid className={UNDER_STAFF}>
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
          <ol className="grid grid-cols-2 gap-y-7 text-[17px] leading-[22px] md:max-lg:grid-cols-[44fr_40fr_58fr] md:text-[18px] md:leading-[24px] lg:grid-cols-[168fr_153fr_221fr_160fr_267fr_183fr] max-md:large-text:grid-cols-1 md:large-text:grid-cols-2 md:large-text:[&_img]:h-[143px] md:large-text:[&_img]:w-auto">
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
                  tablet={
                    (
                      [
                        [218, 143],
                        [198, 143],
                        [288, 143],
                      ] as const
                    )[index % 3]
                  }
                  small={[140, 99]}
                />
                <p className="mt-3 pr-3.5">
                  <strong aria-hidden="true">{index + 1}</strong> {round}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-14 md:mt-19 lg:mt-12">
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
      <ZineGrid className="mt-12 md:mt-16">
        <h3 className="font-bold lg:col-span-full">Signals for the thread.</h3>
        <ul className="mt-2 grid grid-cols-2 gap-y-8 text-[16px] leading-[20px] max-lg:text-wrap max-[375px]:large-text:grid-cols-1 md:mt-3 md:grid-cols-3 md:gap-y-12 md:text-[18px] md:leading-[24px] lg:col-span-full">
          {SIGNALS.map(({ art, alt, name, rest }) => (
            <li key={art}>
              <ZineArt
                name={`001-signal-${art}`}
                alt={alt}
                size={[384, 180]}
                phone={[175, 120]}
                tablet={[235, 180]}
                small={[140, 120]}
              />
              <p className="mt-0.5 max-w-[300px] pr-3 md:mt-1">
                <strong>{name}</strong>
                {rest}
              </p>
            </li>
          ))}
        </ul>
      </ZineGrid>
      <ZineGrid className="mt-12 md:mt-18">
        <p className="lg:col-span-7 lg:col-start-3">
          <strong>Keep a decision log.</strong> Give each decision one line in a
          shared document, with the date, what the group decided and why, who
          does it, who checks and the review date. Without a log, settled
          questions come back. A decision about one person’s aid or legal
          situation goes to two or three members your Rule names. They are never
          the people named to hear conflicts. The log records only that they
          decided.
        </p>
        <DecisionLog
          columns={LOG}
          add="Add a line"
          className="mt-12 mb-10 md:mb-16 lg:col-span-full lg:mb-20"
        />
      </ZineGrid>

      <div className={`pt-10 pb-11 md:pt-18 md:pb-20 ${BAND}`}>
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
          tablet={[768, 93.6]}
          small={[320, 70.2]}
        />
        <ZineGrid className="mt-8 gap-y-4 md:gap-y-5 lg:gap-y-11">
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
        tablet={[768, 460]}
        small={[320, 464]}
        className="mt-10 md:mt-16"
      />
      <ol className={`${DRAWN} large-text:list-inside large-text:list-decimal`}>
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

      <div className="mt-14 md:mt-20 lg:mt-24">
        <StaffHeading>One page</StaffHeading>
      </div>
      <ZineGrid className="mt-[63px] mb-10 md:mt-[calc(68px+2.23cqw)] md:mb-16 lg:mt-17 lg:mb-20">
        <div id="one-page" className="lg:col-span-9 lg:col-start-3">
          <h3
            className={`text-[27px] leading-[32px] md:text-[32px] md:leading-[38px] lg:text-[length:calc(32*var(--px))] lg:leading-[calc(38/32)] ${CASLON}`}
          >
            Answer these together on one page. That page is your Rule.
          </h3>
          <ol className="mt-8 border-t-2 border-black leading-[26px]">
            {QUESTIONS.map((question, index) => (
              <li
                key={question}
                className="border-b border-black md:grid md:grid-cols-2 md:gap-x-6"
              >
                <label
                  htmlFor={`question-${index + 1}`}
                  className="flex pt-3 md:py-3.5"
                >
                  <strong
                    aria-hidden="true"
                    className="w-8 shrink-0 md:w-10 large-text:w-[1.6em]"
                  >
                    {index + 1}
                  </strong>
                  {question}
                </label>
                <TypedBox
                  part={ANSWERS}
                  name={String(index + 1)}
                  id={`question-${index + 1}`}
                  className="min-h-16 md:min-h-[70px]"
                  textClassName="pt-1.5 pb-1.5 pl-8 md:px-1.5 md:py-3.5"
                />
              </li>
            ))}
          </ol>
          <div className="mt-7 flex gap-4 print:hidden">
            <PrintPart target="one-page" className={SOLID}>
              Print
            </PrintPart>
            <ClearPart part={ANSWERS} target="one-page" className={OUTLINED}>
              Clear
            </ClearPart>
          </div>
        </div>
        <div className={`mt-14 ${COLUMN}`}>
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

      <div className={`pt-10 pb-11 md:pt-18 md:pb-20 ${BAND}`}>
        <ZineArt
          name="001-ending"
          alt="The four note shapes stand on one line one after another, then all four share one stem before the final bar."
          size={[1280, 295]}
          phone={[390, 183]}
          tablet={[768, 274]}
          small={[320, 183]}
        />
        <PlayedDrawing
          name="new-britain"
          alt="The melody of New Britain in four shape notes, with a triangle, an oval and a square for its steps."
          play="Play"
          title="New Britain"
          className="mt-14"
        />
        <ZineGrid className="mt-14 gap-y-12 md:max-lg:grid-cols-2 md:max-lg:gap-x-6 md:max-lg:large-text:grid-cols-1">
          <div className="lg:col-span-4 lg:large-text:col-span-6">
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
          <div className="lg:col-span-4 lg:large-text:col-span-6">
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
          <div className="lg:col-span-4 lg:large-text:col-span-6">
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
              listClassName="mt-2 flex flex-col gap-2 text-[17px] leading-[30px] md:text-[18px]"
            />
          </div>
          <div className="lg:col-span-6">
            <p
              className={`text-[32px] leading-[36px] lg:text-[length:calc(32*var(--px))] lg:leading-[1.125] max-md:large-text:text-[17px] ${CASLON}`}
            >
              Write your Rule at{" "}
              <a href="https://communityrule.info" className={LINK}>
                communityrule.info
              </a>
              .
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
