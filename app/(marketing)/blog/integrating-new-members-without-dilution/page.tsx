import type { ReactNode } from "react";
import { hedvigLettersSans } from "../../../fonts/hedvig-letters-sans/hedvigLettersSans";
import { hedvigLettersSerif } from "../../../fonts/hedvig-letters-serif/hedvigLettersSerif";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import { TypedBox } from "../_components/TypedField";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import ListenFor from "./_components/ListenFor";
import Ring from "./_components/Ring";

export const metadata = zineMetadata("003");

const SERIF = "font-[family-name:var(--font-hedvig-serif)] font-normal";
const TITLE = `scroll-mt-8 text-[#ff5e1f] tracking-[-0.045em] ${SERIF}`;
const H2 = `text-[43px] leading-[42px] text-balance lg:text-[length:calc(68*var(--px))] lg:leading-[0.975] max-lg:large-text:text-[length:min(43px,9cqw)] max-lg:large-text:leading-none ${TITLE}`;
const HUGE = `leading-[0.88] lg:text-[length:calc(192*var(--px))] lg:leading-[0.86] max-lg:large-text:text-[11cqw] lg:large-text:text-[length:calc(96*var(--px))] ${TITLE}`;
const LARGE = `text-[25px] leading-[33px] tracking-[-0.015em] lg:text-[length:calc(36*var(--px))] lg:leading-[1.306] max-lg:large-text:text-[length:min(25px,6.6cqw)] ${SERIF}`;
const LABEL = `text-[21px] leading-[27px] lg:text-[28px] lg:leading-9 max-lg:large-text:text-[length:min(21px,5.4cqw)] ${SERIF}`;
const HEAD = `text-[22px] leading-[29px] large-text:text-[length:min(22px,4.8cqw)] ${SERIF}`;
const CAPTION = "text-[15px] leading-[22px] lg:text-[17px] lg:leading-[25px]";
const SECTION = "mt-16 md:mt-20 lg:mt-28";
/** Running text keeps a readable line between the phone and the columns. */
const MEASURE = "md:max-lg:max-w-[561px]";
const TEXT = `flex flex-col gap-[19.5px] lg:gap-[21px] ${MEASURE}`;
const TWO = "grid gap-x-12 gap-y-5 md:max-lg:*:max-w-[561px] lg:grid-cols-2";
/** The knitting beside a text ends where the text does, whatever the width. */
const CUT =
  "relative max-lg:[&>img]:absolute max-lg:[&>img]:h-full max-lg:[&>img]:object-cover max-lg:[&>img]:object-top max-md:large-text:hidden";
const ANSWER =
  "border-b border-current text-[18px] leading-7 font-[family-name:var(--font-hedvig-sans)]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const RING =
  "A closed ring of knitting in purple. Orange yarn is worked into it, one for each new person, and the ring stays closed.";

const COUNTER_WORDS = [
  "CLIENTS",
  "ELIGIBILITY",
  "THE PEOPLE WE SERVE",
  "LEADERSHIP TEAM",
  "TARGET POPULATION",
  "WHO REPORTS TO WHOM",
  "BEST PRACTICE",
  "EXECUTIVE DIRECTOR",
];

const QUESTIONS = [
  "What are we for in one sentence?",
  "What are three things we will not do even if a good person asks nicely?",
  "Who counts as everyone here?",
  "Who decides who gets what?",
  "Could someone who came for a box last week or was hired last month have a say in the Rule three months from now?",
  "Whose money do we run on and what do we owe for it?",
  "Do we call the people who come for a box or get hired by counter words or ladder words?",
  "Which of the last three suggestions from new people did we take, and did we say why?",
  "Who came once and did not come back, and what did they see?",
];

function Lead({ children }: { children: ReactNode }) {
  return (
    <span
      className={`text-[21.1px] leading-none tracking-[-0.015em] lg:text-[1.24em] ${SERIF}`}
    >
      {children}
    </span>
  );
}

export default function IntegratingNewMembersWithoutDilution() {
  return (
    <ZinePage
      number="003"
      className={`${hedvigLettersSerif.variable} ${hedvigLettersSans.variable} font-[family-name:var(--font-hedvig-sans)] text-[17px] leading-[26px] text-[#5b3f9e] max-lg:text-pretty lg:text-[18px] lg:leading-[28px] large-text:wrap-break-word large-text:[--spacing:4px]`}
    >
      <div className="relative flex flex-col [--u:calc(100cqw/1280)]">
        <div className="z-10 px-5 pt-7 md:px-8 lg:absolute lg:top-[calc(43.5*var(--u))] lg:left-[calc(64*var(--u))] lg:p-0 lg:large-text:static lg:large-text:px-10 lg:large-text:pt-12 lg2:large-text:px-16">
          <h1
            className={`text-[12cqw] leading-[1.04] text-balance lg:text-[length:calc(76.8*var(--u))] max-lg:large-text:text-[9cqw] lg:large-text:text-[length:calc(60*var(--u))] ${TITLE}`}
          >
            Integrating <br className="max-lg:hidden" />
            New Members <br className="max-lg:hidden" />
            Without Dilution
          </h1>
          <p
            className={`mt-[18px] w-[300px] max-w-full text-[24px] leading-[30px] tracking-[-0.02em] lg:mt-[calc(30*var(--u))] lg:w-[calc(360*var(--u))] lg:text-[length:calc(33*var(--u))] lg:leading-[1.245] large-text:w-auto ${SERIF}`}
          >
            If new people can water your group down, what was it made of?
          </p>
          <p
            className={`mt-3.5 text-[18px] leading-[25px] lg:mt-[calc(22*var(--u))] lg:text-[length:calc(21*var(--u))] lg:leading-[1.385] ${SERIF}`}
          >
            By prefigure.coop <br />
            CommunityRule Anthology 003
          </p>
        </div>
        <ZineArt
          name="003-cover"
          alt="A round piece of knitting grown out from its middle in purple. Orange yarn from a new ball joins at the edge and winds in toward the middle, turning a third, darker color where the two are held together."
          size={[1280, 640]}
          phone={[390, 403.8]}
          tablet="wide"
          className="md:max-lg:mt-1.5"
          first
        />
      </div>

      <ZineGrid className={SECTION}>
        <div
          className={`flex flex-col gap-7 lg:col-span-9 lg:col-start-3 lg:gap-[38px] ${LARGE}`}
        >
          <p>
            The fear of dilution often starts the week the neighborhood finally
            shows up at the door and the people who started the group do not
            know the faces. Test that fear first. Ask whether the newcomers are
            the neighbors the group was started for. If they are, nothing is
            being watered down. What the first members may be losing is the
            power they once had to decide alone.
          </p>
          <p>
            Dilution is what happens to syrup when you add water. A group is
            closer to a sourdough starter, a jar of wild yeast kept alive with
            flour and water. Each feeding changes what is in the jar.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full ${H2}`}>The counter and the ladder</h2>
        <div className={`mt-[26px] lg:col-span-full lg:mt-9 ${TWO}`}>
          <div className={TEXT}>
            <p>
              A new person often walks in knowing two ways to run an
              organization. One is the counter of a charity, where some give and
              others receive, and the other is the ladder of an ordinary
              company, where some decide and others do.
            </p>
            <p>
              Your group set out to be a third shape, a ring, where the people
              who eat from it or work in it also decide and nobody stands on
              top. A new person has shared a potluck as an equal but may never
              have seen equals run a pantry or a payroll. To them the group
              looks unfinished. A capable newcomer reaches for what they know.
              One who ran a food pantry suggests a sign-in sheet, and another
              who once managed a team suggests a manager.
            </p>
          </div>
          <p>
            This is one way mutual aid groups become charities and co-ops become
            ordinary companies. Funders, lenders and the law push the same way,
            because each wants one name on the paperwork to sign and answer for
            the money. Listen for that pressure in the suggestions members
            bring.
          </p>
        </div>
      </ZineGrid>
      <figure className="mt-[60px]">
        <ZineGrid>
          <p className={`lg:col-span-full ${LABEL}`}>CONCENTRATE</p>
        </ZineGrid>
        <ZineArt
          name="003-concentrate"
          alt="A strip of knitting whose yarn gets thinner stitch by stitch until only hairs are left."
          size={[1280, 95.8]}
          phone={[390, 60.7]}
          tablet="wide"
          className="mt-[26px] mb-11 lg:mt-3"
        />
        <ZineGrid>
          <p className={`lg:col-span-full ${LABEL}`}>CULTURE</p>
        </ZineGrid>
        <ZineArt
          name="003-culture"
          alt="A strip of knitting that gets deeper from left to right as orange yarn is worked in. It gets darker as it grows."
          size={[1280, 243.2]}
          phone={[390, 126.9]}
          tablet="wide"
          className="mt-[26px] lg:mt-3"
        />
        <ZineGrid>
          <figcaption className={`mt-[18px] lg:col-span-full ${CAPTION}`}>
            fig. 1. Syrup and starter as knitting. Water thins the syrup.
            Feeding grows the starter.
          </figcaption>
        </ZineGrid>
      </figure>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full ${H2}`}>
          Sort your culture before you defend it
        </h2>
        <figure className="mt-[26px] lg:col-span-full lg:mt-9">
          <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-[22px] max-lg:*:[p]:pb-9 min-[375px]:max-md:grid-rows-[minmax(218px,auto)_minmax(270px,auto)_minmax(192px,auto)] max-md:large-text:grid-cols-1 md:max-lg:*:max-w-[561px] lg:grid-cols-[300px_minmax(0,600px)] lg:grid-rows-3 lg:gap-x-18 lg:large-text:gap-y-6">
            <ZineArt
              name="003-scarf"
              alt="One scarf in three parts, a loose fringe, a patterned middle and a firm ribbed end."
              size={[300, 708]}
              phone={[84, 680]}
              tablet={[84, 368]}
              small={[84, 940]}
              className={`row-span-3 ${CUT}`}
            />
            <p className="lg:pt-2.5">
              <Lead>Habit.</Lead> Most of the culture is habit. The meeting
              night, the chat app, the jokes and who talks first all count.
              Nobody voted on any of it, so changing it takes no vote, only a
              word at the next meeting.
            </p>
            <p className="lg:pt-2.5">
              <Lead>The shop.</Lead> The shop is the daily work and its methods,
              roles, schedules and tools, and it belongs to whoever does the
              work, including a new person on day one. If ten people have joined
              and the shop runs exactly as before, ask what they were allowed to
              change.
            </p>
            <p className="lg:pt-2.5">
              <Lead>The Rule.</Lead> A little of the culture is what you are
              for, who decides and what you will not do. Those few lines are
              your Rule. They set whether you are a counter, a ladder or a ring.
            </p>
          </div>
          <figcaption className={`mt-[22px] ${CAPTION}`}>
            fig. 2. Habit, the shop and the Rule.
          </figcaption>
        </figure>
        <p className="mt-11 max-w-[680px] lg:col-span-9 lg:col-start-3">
          Longtime members stop seeing how the group really works. A newcomer in
          their first weeks sees who is missing from the room and whose idea
          gets taken up only after someone louder says it again. A few months
          later they have stopped noticing. Ask newcomers early what they see.
          Change one thing they named at the next meeting and tell the group
          why.
        </p>
      </ZineGrid>

      <div className={`relative lg:min-h-[calc(791*var(--px))] ${SECTION}`}>
        <ZineArt
          name="003-needle"
          alt="Stitches on a needle. The first ones carry finished cloth and the last ones are new orange loops just cast on."
          size={[537.6, 791]}
          phone={[390, 196]}
          tablet={[768, 196]}
          small={[320, 196]}
          className="lg:absolute lg:top-0 lg:right-0 lg:w-[min(42cqw,537.6px)]"
        />
        <ZineGrid className="mt-10 lg:mt-0">
          <h2
            id="who-counts-as-everyone"
            className={`lg:col-span-full lg:max-w-[564px] ${H2}`}
          >
            Who counts as everyone
          </h2>
          <div className={`mt-[26px] lg:col-span-6 lg:mt-9 ${TEXT}`}>
            <p>
              Habit and the shop change often, and newcomers do much of the
              changing. Longtime members will lose some habits they liked. Let
              go of the ones nobody can give a reason for.
            </p>
            <p>
              The Rule changes too, but slowly. Change it in writing, with
              everyone who has a say in it.
            </p>
            <p>
              Say who counts as everyone. The villagers of Törbel in the Swiss
              Alps set up an association in 1483 to run their common pasture.
              The right to graze it went with citizenship in the village, which
              outsiders could rarely get. Törbel drew the edge of its membership
              around grazing. Draw yours around who decides, and let anyone eat.
            </p>
            <p>
              Saying who decides means a hard talk about who is outside. Have
              that talk. If you skip it, then over a year of meetings the
              loudest people in the room will rewrite the Rule by habit. Write
              down how someone crosses the edge and put it where a newcomer can
              find it without asking. In a housing co-op the conditions for
              joining must also meet fair housing law.
            </p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className="mt-32 md:mt-40 lg:mt-28">
        <h2 className={`lg:col-span-full ${H2}`}>How the counter gets in</h2>
        <div className={`mt-[26px] lg:col-span-full lg:mt-9 ${TWO}`}>
          <div className={TEXT}>
            <p>
              A counter has two sides, with the people who give standing on one
              and the people who receive waiting in line on the other.
            </p>
            <p>
              Mutual aid works without one. Marcel Mauss argued in 1925 that a
              gift you can never return puts you below the giver. A charity
              counter makes that permanent. In mutual aid the people who eat
              from the pantry run it, or could learn to run it.
            </p>
          </div>
          <p>
            Sometimes the counter comes with the food. A food bank sends a sheet
            every neighbor must sign. Food from TEFAP, the federal emergency
            food program that stocks many food banks, needs a record of who got
            it. Federal rules do not require a signature but your state or food
            bank may, so ask for the shortest form. Other times a new member
            brings it, and it sounds like good sense. “Can we keep politics out
            of it?” “How do you know they really need it?” “Could we track who
            comes and show the funders the impact?”
          </p>
        </div>
      </ZineGrid>
      <figure className="mt-12">
        <ZineArt
          name="003-staff"
          alt="A few balls of yarn sit behind a flat band of knitting. One of them is orange. Many more balls of yarn wait in line on the other side."
          size={[1280, 142]}
          phone={[390, 90]}
          tablet={[768, 142]}
          small={[320, 90]}
        />
        <ul
          className={`flex flex-wrap gap-x-3.5 gap-y-3 bg-[url(/content/blog/zines/003-band.svg)] bg-size-[5%] px-5 py-[22px] text-[20px] leading-[26px] md:bg-size-[calc(100%/52)] lg:justify-center lg:gap-x-10 lg:gap-y-7 lg:px-[max(64px,calc((100cqw-1312px)/2))] lg:py-12 lg:text-[30px] lg:leading-[38px] max-lg:large-text:text-[length:min(20px,5.2cqw)] print:[print-color-adjust:exact] ${SERIF}`}
        >
          {COUNTER_WORDS.map((word) => (
            <li
              key={word}
              className="border-2 border-current bg-white px-3 pt-1 pb-1.5 whitespace-nowrap large-text:whitespace-normal lg:px-5 lg:pt-[7px] lg:pb-2.5"
            >
              {word}
            </li>
          ))}
        </ul>
        <ZineArt
          name="003-queue"
          alt=""
          size={[1280, 89.4]}
          phone={[390, 63.9]}
          tablet={[768, 60]}
          small={[320, 55.3]}
        />
        <ZineGrid>
          <figcaption
            className={`mt-3.5 text-[18.6px] leading-none tracking-[-0.015em] lg:col-span-full lg:text-[21.1px] ${SERIF}`}
          >
            A counter has two sides.
          </figcaption>
        </ZineGrid>
      </figure>

      <ZineGrid className="mt-[67px] md:mt-[83px] lg:mt-[116px]">
        <h2 className={`lg:col-span-full ${H2}`}>Listen for the counter</h2>
        <div className={`mt-[26px] lg:col-span-full lg:mt-9 ${TWO}`}>
          <p>
            Questions like these can put somebody on the far side of the
            counter, the side that waits in line for what others decide to give.
            Listen for the words clients and eligibility and the phrase the
            people we serve. The group has built a counter once it talks about
            the people who eat as them and the people who decide as us.
          </p>
          <p>
            Keep the skills a counter teaches. Ask the newcomer who ran a food
            pantry to teach the group about food safety and where the pallets
            come from.
          </p>
        </div>
      </ZineGrid>

      <section className={SECTION}>
        <figure>
          <Ring
            alt={RING}
            drawing={
              <ZineArt
                name="003-ring"
                alt={RING}
                size={[1280, 870]}
                phone={[390, 585]}
                tablet={[768, 1152]}
                small={[320, 480]}
              />
            }
          >
            <h2
              className={`absolute text-[52px] leading-[46px] pb-2.5 lg:text-[length:calc(112cqw/12.8)] lg:leading-[0.84] large-text:text-[length:min(9cqw,60px)] large-text:leading-[0.9] lg:large-text:text-[6.5cqw] ${TITLE}`}
            >
              Keep <br />
              the ring
            </h2>
          </Ring>
          <ZineGrid>
            <figcaption className={`mt-5 lg:col-span-full ${CAPTION}`}>
              fig. 3. The ring. A ring has no top and no far side.
            </figcaption>
          </ZineGrid>
        </figure>
        <ZineGrid className="mt-10">
          <div className={`lg:col-span-full ${TWO}`}>
            <div className={TEXT}>
              <p>
                <Lead>Whoever eats can join in deciding.</Lead> Send a food box
                home with everyone, whether they worked or not, and tell them
                which tasks are open and when the group meets to decide who gets
                what. Coming to that meeting is their first step toward having a
                say.
              </p>
              <p>
                <Lead>Take people at their word.</Lead> Ask what they need.
                Believe the answer. When food runs short, decide with the people
                who eat how to share it. Count the people waiting before you
                start so the last person still eats.
              </p>
            </div>
            <div className={TEXT}>
              <p>
                <Lead>Count what money costs.</Lead> Bargain over a grant’s
                conditions. Without tax-exempt status you can ask an existing
                nonprofit to hold the money as your fiscal sponsor. The price is
                control. Usually the sponsor owns the money in law, has the last
                word on spending and keeps a fee, often five to fifteen percent.
                Offer funders a count with no names, and refuse in writing to
                name neighbors to them. A sponsor that pays neighbors directly
                must keep its own record of who got aid and why, so ask who can
                read it. Walk away if a funder still wants names or a say in who
                eats, and expect emptier shelves some weeks.
              </p>
              <p>
                <Lead>Say why.</Lead> Put a flyer in the box that says why the
                need exists, naming the rent, the wages and the benefit cuts,
                with the date of the next meeting.
              </p>
            </div>
          </div>
        </ZineGrid>
      </section>

      <ZineGrid className="mt-16 md:mt-20 lg:mt-27">
        <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-5 max-lg:large-text:grid-cols-1 lg:col-span-full lg:grid-cols-[230px_minmax(0,421fr)_minmax(0,405fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12">
          <figure className="row-span-2 max-lg:large-text:row-auto max-lg:large-text:mb-6">
            <figcaption
              className={`text-[18.6px] leading-none tracking-[-0.015em] lg:mb-px lg:text-[21.1px] ${SERIF}`}
            >
              A ladder has a top.
            </figcaption>
            <ZineArt
              name="003-ladder"
              alt="Knitting with one dropped stitch. The loose strands left behind look like the rungs of a ladder, down to one loop still open at the foot."
              size={[230, 912]}
              phone={[100, 622]}
              className="max-lg:large-text:hidden"
            />
          </figure>
          <h2
            id="the-ladder"
            className={`max-lg:text-[16cqw] lg:col-span-2 lg:pl-4 ${HUGE}`}
          >
            The <br className="md:max-lg:hidden" />
            ladder
          </h2>
          <div className={`mt-[34px] lg:mt-[51px] lg:pl-4 ${TEXT}`}>
            <p>
              A co-op that cannot price a job or keep clean books will one day
              miss a payroll, and one missed payroll can close it. Co-ops need
              what ordinary companies know. The ladder comes with those skills.
              It says to put one person in charge so someone is accountable, to
              leave the books to professionals and to let a few people decide
              because meetings are slow. Each tip gets called best practice. It
              worked for some company, which had its own goals. Ask what those
              goals were, then take the practices you need.
            </p>
            <p>
              A ladder has a top. Somebody stands on it and can see farther than
              you, or says they can.
            </p>
          </div>
          <div
            className={`col-span-2 mt-[19.5px] max-lg:large-text:col-span-1 lg:col-span-1 lg:mt-[51px] ${TEXT}`}
          >
            <p>
              A group of equals has roles and no top. Members who pick a
              coordinator write down the job, how long it might last, when the
              coordinator reports back and how the group can recall the
              coordinator early. The coordinator usually does the job for a
              while and then goes back to the work, with no more say than any
              other member. Without a way to recall someone you can end up with
              a boss, and a written job and a report-back help prevent that. A
              role that rests on a skill, such as law or design, may never need
              an end.
            </p>
            <p>
              You have a ladder when the people being managed cannot remove
              their managers, either directly or through a board they elect and
              can recall.
            </p>
            <p>
              The goal is to take the ladder down. Most of the time that is not
              feasible or reasonable to expect. In truth most horizontalist
              groups are ladders. Recall may be in the Rule, but a few people
              have the keys, the history and the know-how, and in practice
              nobody can remove them.
            </p>
          </div>
        </div>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full ${H2}`}>In a co-op</h2>
        <div className={`mt-[26px] lg:col-span-6 lg:mt-9 ${TEXT}`}>
          <p>
            <Lead>Open the books and the pay.</Lead> Start with the books,
            because a member who cannot read them cannot check anyone, and
            budget the hours it takes to teach every member to read them. Open
            the pay too, even though it starts an argument.
          </p>
          <p>
            <Lead>Keep membership open.</Lead> The people who started the co-op
            get one vote each, like every other member. Every worker who is not
            yet a member gets a date to become one, written down when they are
            hired.
          </p>
          <p>
            <Lead>Choose your own measures.</Lead> Members decide what gets
            counted, starting with the pay ratio and the share of workers who
            are members.
          </p>
          <p>
            <Lead>Share the roles.</Lead> It helps to write down the four parts
            from{" "}
            <a href="#the-ladder" className={LINK}>
              The ladder
            </a>{" "}
            and to let someone else coordinate once they are ready. Keep
            training people and try to have more than one person in a role,
            because members are slow to recall a coordinator nobody else can
            replace. Plenty of roles never need an end. Your only attorney will
            probably always be in the legal or conflict group, and your only
            designer in the poster group.
          </p>
          <p>
            Co-ops tend to slide toward the ladder, often by hiring workers who
            never become members, as Olympia Veneer did in{" "}
            <ZineLink number="009">009 The Price of Leaving</ZineLink>.
            Researchers call the slide degeneration. Chris Cornforth studied
            four long-standing worker co-ops in Britain and argued in 1995 that
            the slide is not fate and a co-op can climb back.
          </p>
        </div>
        <figure className="mt-9 md:max-lg:mt-7 lg:col-span-5 lg:col-start-8">
          <dl
            className={`flex flex-col gap-[26px] text-[23px] leading-7 ${SERIF}`}
          >
            {["MANDATE", "TERM", "REPORT-BACK", "RECALL"].map((part) => (
              <div key={part}>
                <dt id={`part-${part}`}>{part}</dt>
                <dd className="mt-[9px]">
                  <TypedBox
                    part="zine-003"
                    name={part}
                    labelId={`part-${part}`}
                    className={`min-h-14 ${ANSWER}`}
                    textClassName="py-[13px]"
                  />
                </dd>
              </div>
            ))}
          </dl>
          <figcaption className={`mt-4 ${CAPTION}`}>
            fig. 4. The four parts from{" "}
            <a href="#the-ladder" className={LINK}>
              The ladder
            </a>
            . The job is the mandate, the term can be left open, and ending a
            role early is recall.
          </figcaption>
        </figure>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`max-lg:text-[19cqw] lg:col-span-full ${HUGE}`}>
          The five <br />
          minutes <br className="lg:hidden" />
          after
        </h2>
        <p
          className={`mt-[34px] lg:col-span-full lg:mt-[51px] lg:max-w-[966px] ${LARGE}`}
        >
          A newcomer learns how the group works from the five minutes after
          their first suggestion. The idea may come from a counter or a ladder.
          It may still fix a problem the group has.
        </p>
        <div className="mt-[34px] grid grid-cols-[76px_minmax(0,1fr)] gap-x-[22px] max-md:large-text:grid-cols-1 lg:col-span-full lg:mt-13 lg:grid-cols-[220px_minmax(0,680px)] lg:gap-x-18">
          <ZineArt
            name="003-hook"
            alt="A dropped stitch is picked up again with an orange crochet hook, one rung at a time."
            size={[220, 531]}
            phone={[76, 858]}
            tablet={[76, 442]}
            small={[76, 1144]}
            className={CUT}
          />
          <div
            className={`flex flex-col gap-[19.5px] lg:gap-8 lg:text-[20px] lg:leading-[31px] ${MEASURE}`}
          >
            <p>
              <Lead>Ask what it would fix.</Lead> Thank the person first. They
              noticed something and said so. Ask what problem they saw before
              you judge the fix.
            </p>
            <p>
              <Lead>Keep the tool.</Lead> A checklist, a ledger, a route sheet
              and a way to price a job are tools, and you want them all. A boss,
              a test of who is poor enough and closed books belong to a counter
              or a ladder.
            </p>
            <p>
              <Lead>Ask who decides after this.</Lead> Then ask whether anyone
              would end up on the far side of a counter. Could the group undo
              the change?
            </p>
            <p>
              <Lead>Try it.</Lead> If nobody ends up on the far side or under a
              boss, try the idea for three months and set a date to look again.
              If somebody does, find a fix that keeps the ring. If the fix
              creates a job, give it to two people for six months, with a report
              at the end and a written way to take it back.
            </p>
            <p>
              <Lead>Explain the no.</Lead> Tell the person why. Show them where
              the Rule says so and how to change it.
            </p>
          </div>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-15 md:mt-[73px] lg:mt-[102px]">
        <h2 className={`lg:col-span-full lg:max-w-[564px] ${H2}`}>
          When half the room wants the counter
        </h2>
        <div className={`mt-[26px] lg:col-span-6 lg:mt-9 ${TEXT}`}>
          <p>
            The Zapatista communities of Chiapas hold anyone with a role to
            seven principles. One is{" "}
            <span lang="es" className={`text-[1.16em] leading-none ${SERIF}`}>
              Proponer y no imponer
            </span>
            . Propose and do not impose. It binds the newcomer who brings an org
            chart and the longtime member who says the group has always done it
            this way.
          </p>
          <p>
            When half the room wants a counter, the whole group decides. Put it
            to everyone as a change to the Rule, slowly, in writing and by the
            method your Rule sets. Members who take part in the group chat get
            the same say as those in the room.
          </p>
          <p>
            Once the group decides, the decision stands until someone brings a
            new proposal by the same method. If the disagreement turns personal
            between two members, they can use the steps in{" "}
            <ZineLink number="005">005 The Smallest Room</ZineLink>.
          </p>
        </div>
        <div className="mt-9 lg:col-span-5 lg:col-start-8">
          <h3 className={H2}>Listen for</h3>
          <ListenFor
            words={COUNTER_WORDS}
            className={`mt-[26px] text-[21px] leading-6 lg:mt-9 ${SERIF}`}
          />
        </div>
      </ZineGrid>

      <figure className={SECTION}>
        <ZineArt
          name="003-doors"
          alt="Three open buttonholes in one piece of knitting, each with an orange button on its way through."
          size={[1280, 234.9]}
          phone={[390, 157.8]}
          tablet="wide"
        />
        <ul
          className={`mt-3.5 grid grid-cols-3 text-center text-[length:clamp(16px,4.4cqw,21px)] leading-[27px] lg:mt-5 lg:text-[34px] lg:leading-[42px] max-[375px]:large-text:text-[13px] lg:max-lg2:large-text:text-[28px] ${SERIF}`}
        >
          <li>THE WORK</li>
          <li>THE SHOP</li>
          <li>THE RULE</li>
        </ul>
        <ZineGrid>
          <figcaption className={`mt-3.5 lg:col-span-full ${CAPTION}`}>
            fig. 5. Three doors. The work, a say in the shop and a say in the
            Rule.
          </figcaption>
        </ZineGrid>
      </figure>

      <ZineGrid className="mt-14">
        <h2 className={`lg:col-span-full ${H2}`}>Bring people in together</h2>
        <div className={`mt-[26px] lg:col-span-full lg:mt-9 ${TWO}`}>
          <div className={TEXT}>
            <p>
              <Lead>Set intake dates.</Lead> Teach newcomers in small groups.
              Take only as many as you can pair with a companion who can explain
              why each line of the Rule is there, and hold some intakes by phone
              for people who cannot come in person. Someone eager can work a
              shift today and learn the rest at the next intake.
            </p>
            <p>
              <Lead>Pair everyone.</Lead> Each new person gets a companion for
              their first three months, and a member who joined at the last
              intake will do, because they still remember what confused them.
              The companion explains why things are done the way they are and
              who to ask when they are not done that way.
            </p>
          </div>
          <div className={TEXT}>
            <p>
              <Lead>Open three doors.</Lead> On the first day a newcomer gets
              the work and a say in how the shop runs, because people made to
              wait a year to speak learn to keep quiet. A say in the Rule
              follows at three months. In a co-op the door to the Rule is
              membership, and it opens when the bylaws say.
            </p>
            <p>
              <Lead>Give reasons.</Lead> Whatever the group does without saying
              why is the first thing a capable newcomer will try to fix. In
              their first month tell newcomers about the past fights over how
              the group works, what it tried and what each choice cost, leaving
              out names and gossip.
            </p>
            <p>
              <Lead>Read the Rule aloud.</Lead> Do it with every newcomer and
              ask what it left out.
            </p>
          </div>
        </div>
      </ZineGrid>

      <ZineGrid className="mt-[58px] md:mt-20 lg:mt-26">
        <h2 className={`lg:col-span-full ${H2}`}>
          Mutual aid groups and worker co-ops
        </h2>
        <div className={`mt-[26px] lg:col-span-full lg:mt-9 ${TWO}`}>
          <p>
            <Lead>In a mutual aid group.</Lead> Even without a member list, say
            who decides. Put one experienced member at the door for the first
            hour of each shift with nothing else to do. They ask each newcomer
            what brought them in and what they need to take part, then send them
            home with one task and the date of the next intake. When meetings
            get too big for everyone to speak, form circles with written
            mandates, as shown in{" "}
            <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. Mix
            old and new members in each.
          </p>
          <div className={TEXT}>
            <p>
              <Lead>In a worker co-op.</Lead> Here the fear comes up when you
              hire. Hire the stranger with the skills over the friend who only
              seems a better fit, because a co-op that hires only friends can
              turn into one clique. Pay for the hours to teach the new hire how
              the ring works. During a trial term the bylaws set, a candidate
              can read the books. Then the members vote on the candidate against
              criteria written in advance. A new member can pay the buy-in,
              their share in the co-op, out of wages. They must agree in writing
              and can stop the deductions at any time. Keep take-home pay at or
              above minimum wage. Check your state’s wage law, because some
              states also limit such deductions.
            </p>
            <p>
              A co-op can also help start another, the way the first Arizmendi
              bakery opened in Oakland in 1997 with the Cheese Board
              Collective’s help. Workers own each bakery and their association
              helps start the next one.
            </p>
          </div>
        </div>
      </ZineGrid>
      <ZineArt
        name="003-one-yarn"
        alt="One purple strand and one orange strand twisted into a single yarn. Where they cross they make a third color."
        size={[1280, 130.8]}
        phone={[390, 93.4]}
        tablet="wide"
        className="max-lg:[&>img]:h-[93.4px] max-lg:[&>img]:object-cover max-lg:[&>img]:object-left md:max-lg:[&>img]:h-[130.8px]"
      />

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full ${H2}`}>
          Put these to the newest people first.
        </h2>
        <ol className="mt-[26px] flex flex-col gap-[26px] text-[19px] leading-[27px] lg:col-span-full lg:mt-9 lg:gap-[18px]">
          {QUESTIONS.map((question, index) => (
            <li
              key={question}
              className="grid grid-cols-[36px_minmax(0,1fr)] lg:grid-cols-[36px_minmax(0,1fr)_minmax(0,552px)] lg:gap-y-0"
            >
              <span
                aria-hidden="true"
                className={`text-[24px] tracking-[-0.015em] lg:pt-[13px] ${SERIF}`}
              >
                {index + 1}
              </span>
              <span
                id={`question-${index + 1}`}
                className="lg:pt-[13px] lg:pr-12"
              >
                {question}
              </span>
              <TypedBox
                part="zine-003"
                name={`question-${index + 1}`}
                labelId={`question-${index + 1}`}
                className={`col-span-2 mt-[9px] min-h-14 lg:col-span-1 lg:mt-0 lg:min-h-18 ${ANSWER}`}
                textClassName="py-[13px]"
              />
            </li>
          ))}
        </ol>
        <p className={`mt-7 text-[23px] leading-[31px] lg:col-span-6 ${SERIF}`}>
          Keep the answers beside the Rule. Ask the nine questions again next
          year with whoever has joined, and change the Rule wherever it could
          not answer a newcomer.
        </p>
      </ZineGrid>

      <ZineGrid className={`mb-16 lg:mb-28 ${SECTION}`}>
        <div className="grid gap-x-10 gap-y-[26px] text-[17px] leading-[26px] md:max-lg:*:max-w-[561px] lg:col-span-full lg:grid-cols-3 large-text:grid-cols-1">
          <div className="flex flex-col gap-[22px]">
            <div>
              <h3 className={HEAD}>Read.</h3>
              <ul>
                <li>Marcel Mauss, The Gift. 1925.</li>
                <li>Elinor Ostrom, Governing the Commons. 1990.</li>
                <li>
                  Chris Cornforth, Patterns of Cooperative Management: Beyond
                  the Degeneration Thesis. Economic and Industrial Democracy.
                  1995.
                </li>
              </ul>
            </div>
            <div>
              <h3 className={HEAD}>Sources.</h3>
              <ul>
                <li>
                  Laws checked in December 2026. This is not legal advice.
                </li>
                <li>
                  Chris Cornforth, the 1995 article above, on the four co-ops.
                </li>
                <li>
                  IRS Revenue Ruling 56-304, on the records a charity keeps when
                  it gives aid to people.
                </li>
                <li>
                  USDA Food and Nutrition Service, TEFAP record keeping memo
                  FD-036, 30 June 2017.
                </li>
              </ul>
            </div>
          </div>
          <div>
            <AlsoInAnthology number="003" headingClassName={HEAD} />
          </div>
          <div className="flex flex-col gap-[22px]">
            <div>
              <h3 className={HEAD}>Colophon.</h3>
              <p>CommunityRule Anthology 003</p>
              <p>Integrating New Members Without Dilution</p>
              <p>By prefigure.coop. 2027</p>
              <p>Set in Hedvig Letters Serif and Hedvig Letters Sans.</p>
              <p>
                Free for anyone to copy, retype and translate. Licensed under CC
                BY-SA 4.0.
              </p>
            </div>
            <p className={HEAD}>
              Write your Rule at{" "}
              <a href="https://communityrule.info" className={LINK}>
                communityrule.info
              </a>
              .
            </p>
          </div>
        </div>
      </ZineGrid>
    </ZinePage>
  );
}
