import { archivo } from "../../../fonts/archivo/archivo";
import { stixTwoText } from "../../../fonts/stix-two-text/stixTwoText";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import PrintPart from "../_components/PrintPart";
import { TypedBox } from "../_components/TypedField";
import TypedTable from "../_components/TypedTable";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import PeopleMap from "./_components/PeopleMap";

export const metadata = zineMetadata("007");

const SANS = "font-[family-name:var(--font-archivo)]";
const TITLE = `font-extrabold tracking-[-0.04em] large-text:text-[min(5.8cqw,80px)] ${SANS}`;
const H2 = `text-[17cqw] leading-[0.92] md:text-[11cqw] lg:text-[length:calc(140.8*var(--px))] ${TITLE}`;
const H3 = `text-[26px] leading-8 font-bold tracking-[-0.01em] md:text-[30px] md:leading-9 large-text:text-[min(26px,6.5cqw)] ${SANS}`;
const TEST = `text-[23px] leading-[29px] font-bold tracking-[-0.01em] md:text-[26px] md:leading-8 ${SANS}`;
const CAPTION = `mt-5 text-[15px] leading-[21px] font-medium ${SANS}`;
const COST =
  "relative pl-[calc(58*var(--u)-20px)] text-[17px] leading-[27px] md:pl-[calc(76*var(--u)-32px)] md:text-[18px] md:leading-7 lg:col-span-4 lg:pl-0";
const COST_HEAD = `mb-3 large-text:text-[min(28px,5.4cqw)] large-text:leading-[1.1] ${SANS}`;
const BAND = "bg-[#121212] text-[#deded8]";
const ON_BAND =
  "absolute whitespace-nowrap large-text:static large-text:whitespace-normal";
/** Larger lettering finds no room in its drawing, so it stands above it. */
const DRAWN =
  "large-text:flex large-text:flex-col large-text:gap-6 large-text:pt-11 large-text:[&>picture]:order-last large-text:[&>:is(h1,h2,p)]:mx-5 md:large-text:[&>:is(h1,h2,p)]:mx-8 lg2:large-text:[&>:is(h1,h2,p)]:mx-16";
const DRAWN_LEAD =
  "absolute large-text:static large-text:w-auto! large-text:max-w-[34em] large-text:text-[18px] md:large-text:text-[20px]";
const SCALED =
  "relative [--u:calc(100cqw/390)] max-[375px]:[--u:calc(100cqw/320)] md:[--u:calc(100cqw/768)] lg:[--u:calc(100cqw/1280)]";
const ROW = "mt-11 gap-y-8 md:mt-16 lg:mt-20 lg:items-center";
/** A drawing that stands beside its text on a wide screen, and under it before. */
const BESIDE = "md:max-lg:max-w-[600px]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const PART = "zine-007";
const FIELD = "min-h-11 border-b-2";
/** The first column of the table above the other two, on a phone. */
const LARGE_TABLE =
  "max-md:large-text:[&_:is(table,thead,tbody)]:block max-md:large-text:[&_tr]:grid max-md:large-text:[&_tr]:grid-cols-2 max-md:large-text:[&_:is(th,td)]:w-auto! max-md:large-text:[&_:is(th,td):first-child]:col-span-2";
const WRITING = `px-0.5 pt-3.5 pb-1 text-[19px] leading-6 font-medium ${SANS}`;

/** Lines that run on from the bottom of a picture to the text it leads to. */
const LEAD = "pointer-events-none absolute top-full hidden";
const RED_LEAD = `${LEAD} bg-[#c94355] after:absolute after:-bottom-[6.5px] after:left-1/2 after:-translate-x-1/2 after:bg-[#c94355]`;
const BLACK_LEAD = `${LEAD} bg-[#121212] lg:block`;

/** Below 1024 the three lines out of M2 run down beside the costs instead. */
const COST_LINE = "absolute top-0 -bottom-10 bg-[#121212] lg:hidden";
const COST_TURN = "absolute fill-none stroke-[#121212] lg:hidden";

const PRINCIPLES = [
  {
    word: "NAME",
    rule: (
      <>
        <strong>Name the job and the person.</strong> Work left to anyone gets
        done by nobody or by the same person forever. The members decide what
        the job is, who holds it and until when.
      </>
    ),
  },
  {
    word: "ANSWER",
    rule: (
      <>
        <strong>Make each role answer to the members.</strong> Ask for a report
        at every meeting and write down how members can recall the holder.
      </>
    ),
  },
  {
    word: "SPREAD",
    rule: (
      <>
        <strong>Spread the jobs.</strong> No job should stop because one member
        is away.
      </>
    ),
  },
  {
    word: "ROTATE",
    rule: (
      <>
        <strong>Rotate and review.</strong> Rotate the facilitator and the note
        taker on a fixed schedule. Freeman’s reason is that a job one person
        holds too long, formally or not, comes to be seen as theirs. Payroll and
        the books need experience, so their holders keep long terms while the
        members take turns checking the work.
      </>
    ),
  },
  {
    word: "MATCH",
    rule: (
      <>
        <strong>Match the job to the person.</strong> Freeman’s tests are
        ability, interest and responsibility. Add the time each person has. Ask
        who can do the job and who wants to learn it before anyone asks who was
        here first, then teach it to the members who asked.
      </>
    ),
  },
  {
    word: "TELL",
    rule: (
      <>
        <strong>Tell every member, and tell them often.</strong> Write every
        decision in a log that all members can read. Keeping the log takes
        someone a little time every week, and the job should rotate like the
        facilitator’s. Decide together what stays inside the group, and write
        that down too.
      </>
    ),
  },
  {
    word: "SHARE",
    rule: (
      <>
        <strong>Share the keys.</strong> Give every password and account to two
        people, each with their own login wherever the service allows it, as{" "}
        <ZineLink number="002">002 Who Holds the Keys</ZineLink> shows. At the
        bank, add a second signer. Make sure two members know every outside
        contact. A second holder is a second way to lose a key, so choose both
        with care. The books are a key. If members cannot read the books, the
        bookkeeper runs the money.
      </>
    ),
  },
];

/** From the ring to the first test. It gets longer with the ring, not taller. */
function RingLead({
  viewBox,
  line,
  end,
  className,
}: {
  viewBox: string;
  line: string;
  end: string;
  className: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute hidden overflow-visible fill-none stroke-[#c94355] [&>path]:[vector-effect:non-scaling-stroke] ${className}`}
    >
      <path d={line} strokeWidth="3.4" />
      <path d={end} strokeWidth="9" />
    </svg>
  );
}

export default function HowChaosConcentratesControl() {
  return (
    <ZinePage
      number="007"
      className={`${archivo.variable} ${stixTwoText.variable} font-[family-name:var(--font-stix)] text-[17px] leading-[27px] text-[#121212] max-lg:text-pretty md:text-[19px] md:leading-[30px] [&_p+p]:mt-[15px] large-text:wrap-break-word large-text:[--spacing:4px]`}
    >
      <div className={`${SCALED} ${DRAWN}`}>
        <ZineArt
          name="007-cover"
          alt="Red lines start at the edges of the page and run round and round, closer each time, until they end at the title."
          size={[1280, 780]}
          phone={[390, 640]}
          tablet={[768, 780]}
          small={[320, 640]}
          first
        />
        <h1
          className={`top-[calc(342.8*var(--u))] left-[calc(83.8*var(--u))] text-[length:calc(45*var(--u))] leading-[0.92] max-[375px]:top-[calc(364*var(--u))] max-[375px]:left-[calc(42.1*var(--u))] max-[375px]:text-[11.6cqw] md:top-[calc(294.2*var(--u))] md:left-[calc(111.8*var(--u))] md:text-[length:calc(84*var(--u))] lg:left-[calc(623.8*var(--u))] ${ON_BAND} ${TITLE}`}
        >
          How Chaos <br />
          Concentrates <br />
          Control
        </h1>
        <p
          className={`${DRAWN_LEAD} top-[calc(479.8*var(--u))] left-[calc(86*var(--u))] w-[calc(262*var(--u))] text-[length:calc(16.5*var(--u))] leading-[1.27] font-semibold max-[375px]:left-[calc(44*var(--u))] max-[375px]:w-[calc(232*var(--u))] md:top-[calc(548.2*var(--u))] md:left-[calc(116*var(--u))] md:w-[calc(440*var(--u))] md:text-[length:calc(23*var(--u))] md:leading-[1.304] lg:left-[calc(628*var(--u))] lg:w-[calc(442*var(--u))] ${SANS}`}
        >
          Tell people nobody is in charge and somebody still ends up holding the
          keys.
        </p>
        <p
          className={`top-[calc(564.8*var(--u))] right-[calc(44*var(--u))] mt-0! text-right text-[length:calc(13.4*var(--u))] leading-[1.343] font-bold md:top-[calc(652.2*var(--u))] md:right-[calc(124*var(--u))] md:text-[length:calc(16*var(--u))] md:leading-[1.375] large-text:text-left large-text:text-[15px] ${ON_BAND} ${SANS}`}
        >
          By prefigure.coop <br />
          CommunityRule Anthology 007
        </p>
      </div>

      <div className={`${SCALED} ${DRAWN} ${BAND}`}>
        <ZineArt
          name="007-open-door"
          alt="A door in a plan drawing stands open. Behind the wall nine loose chips lie about, joined to nothing. The edge of the door runs on as a line to the text below."
          size={[1280, 900]}
          phone={[390, 660]}
          tablet={[768, 900]}
          small={[320, 700]}
        />
        <h2
          className={`top-[calc(44*var(--u))] left-[calc(16.7*var(--u))] text-[17cqw] leading-[0.92] max-[375px]:left-[calc(17.3*var(--u))] md:top-[calc(72*var(--u))] md:left-[calc(27.8*var(--u))] md:text-[11cqw] lg:left-[calc(57*var(--u))] lg:text-[length:calc(140.8*var(--u))] ${ON_BAND} ${TITLE}`}
        >
          The door <br />
          is open
        </h2>
        <p
          className={`${DRAWN_LEAD} top-[calc(528*var(--u))] left-[calc(92*var(--u))] w-[calc(280*var(--u))] text-[length:calc(21*var(--u))] leading-[1.381] font-medium tracking-[-0.007em] max-[375px]:w-[calc(208*var(--u))] md:top-[calc(744*var(--u))] md:left-[calc(300*var(--u))] md:w-[calc(436*var(--u))] md:text-[length:calc(24*var(--u))] md:leading-[1.375] lg:left-[calc(340*var(--u))] lg:w-[calc(700*var(--u))] lg:text-[length:calc(30*var(--u))] lg:leading-[1.333] ${SANS}`}
        >
          A group that will not look at its own structure still has{" "}
          <br className="max-lg:hidden" />
          bosses, and nobody can check them.
        </p>
        <svg
          viewBox="0 0 47 42"
          aria-hidden="true"
          className="absolute top-full left-[calc(64.1*var(--u)-45.5px)] w-[47px] md:hidden"
        >
          <path
            d="M45.5 0v10l-8 8h-25l-8 8v10"
            className="fill-none stroke-[#c94355] stroke-3"
          />
          <path d="M0 32.5h9v9H0z" className="fill-[#c94355]" />
        </svg>
        <span
          className={`left-[calc(40*var(--u)-2.25px)] h-[54px] w-[4.5px] after:size-[13px] md:block lg:left-[calc(265.8*var(--u))] lg:h-[70px] ${RED_LEAD}`}
        />
      </div>

      <ZineGrid className="mt-11 gap-y-8 md:mt-16 lg:mt-20">
        <div className="md:max-lg:max-w-[34em] lg:col-span-6 lg:col-start-3">
          <p>
            Mutual aid groups and co-ops often refuse an executive director or a
            boss and tell each new member that nobody is in charge.
          </p>
          <p>
            In 1970 Jo Freeman gave a talk in Beulah, Mississippi, about women’s
            liberation groups that called themselves leaderless and
            structureless. The magazine The Second Wave printed it in 1972 as
            The Tyranny of Structurelessness. She argued that no group is
            structureless, because any group that meets for long enough will
            structure itself. Some members talk and some listen. Some know the
            answers. Others have to ask the ones who know, and over time the
            patterns harden. What a group can still choose is whether its
            members can see that structure and change it.
          </p>
        </div>
        <figure className="md:max-lg:max-w-[560px] lg:col-span-4">
          <ZineArt
            name="007-org-chart"
            alt="Nine labeled chips stand apart with no lines between them. In the middle a dashed org chart puts nine boxes in three rows of one, two and six."
            size={[368, 369.8]}
            small={[280, 281.3]}
          />
          <figcaption className={CAPTION}>
            fig. 1. Nine members and no lines. The dashed org chart shows the
            same nine.
          </figcaption>
        </figure>
      </ZineGrid>
      <ZineGrid className={ROW}>
        <div className="md:max-lg:max-w-[34em] lg:order-last lg:col-span-5 lg:col-start-8">
          <p>
            Written rules can hide a structure too. A co-op’s bylaws can sit
            untouched for years after the lawyer sends them, while the members
            elect a board that signs whatever the founders hand it.
          </p>
          <p>
            A hidden structure is often the stronger one. Its limits are written
            nowhere. A treasurer has a job description and a term, and the
            member who happens to hold the group’s payment app login has
            neither. Members can recall a coordinator they elected, but not the
            friend everyone texts at night when something needs deciding before
            the next meeting. Nobody elected her to anything. She just answers
            her phone.
          </p>
          <p>
            Power settles on whoever can stand the chaos longest, usually the
            members with the most spare hours and the most friends in the room.
            Then it hides behind the story the group tells about itself. We are
            all equal here. Anyone can step up. The door is open.
          </p>
        </div>
        <ZineArt
          name="007-the-map"
          alt="Thin red lines join the nine members. Most of them run to M2, who has the longest row of pins and holds the keys."
          size={[564, 574.7]}
          small={[280, 281.3]}
          className="md:max-lg:max-w-[600px] lg:col-span-6 lg:col-start-1 lg:row-start-1"
        />
      </ZineGrid>
      <ZineGrid className="mt-11 md:mt-[88px] lg:mt-20">
        <p
          className={`-mt-1 -ml-[3px] text-[17cqw] leading-[0.92] md:mt-0 md:-ml-1 md:text-[10.4cqw] lg:-mt-1 lg:col-span-full lg:-ml-[7px] lg:text-[length:calc(133.1*var(--px))] ${TITLE}`}
        >
          The door <br className="md:hidden" />
          is open. <br />
          The map <br className="md:hidden" />
          is not.
        </p>
        <PeopleMap
          id="blank-board"
          alt="A board of chips you can move and join, where whoever the lines run through grows large and red."
          labels={{
            hint: "Tap two people to join them. Tap the same two again to take the line away. Drag to move.",
            initials: "Initials",
            add: "Add a person",
            away: "Two weeks away",
            back: "Back again",
            remove: "Remove",
            clear: "Clear",
            nine: "Show the nine",
            print: "Print",
          }}
        >
          <figcaption className={CAPTION}>
            fig. 2. The blank board. Each person draws their own lines.
          </figcaption>
        </PeopleMap>
      </ZineGrid>

      <div className={`mt-11 md:mt-16 lg:mt-20 ${SCALED} ${DRAWN} ${BAND}`}>
        <ZineArt
          name="007-friends-talk"
          alt="Two thick white lines come in from the right, twist round each other and close into one line that runs down to the text."
          size={[1280, 880]}
          phone={[390, 620]}
          tablet={[768, 900]}
          small={[320, 700]}
        />
        <h2
          className={`inset-0 text-[23cqw] leading-[0.9] md:text-[17cqw] lg:text-[length:calc(217.6*var(--u))] ${ON_BAND} ${TITLE}`}
        >
          <span className="absolute large-text:static top-[calc(44*var(--u))] left-[calc(15.5*var(--u))] max-[375px]:left-[calc(16.3*var(--u))] md:top-[calc(72*var(--u))] md:left-[calc(25.5*var(--u))] lg:left-[calc(53.1*var(--u))]">
            Friends
          </span>{" "}
          <span className="absolute large-text:static top-[calc(373.3*var(--u))] left-[calc(107.5*var(--u))] max-[375px]:top-[calc(393*var(--u))] md:top-[calc(496*var(--u))] md:left-[calc(409.5*var(--u))] lg:left-[calc(693.1*var(--u))]">
            talk
          </span>
        </h2>
        <p
          className={`${DRAWN_LEAD} top-[calc(466*var(--u))] left-[calc(96*var(--u))] w-[calc(276*var(--u))] text-[length:calc(20*var(--u))] leading-[1.35] font-medium tracking-[-0.007em] max-[375px]:w-[calc(204*var(--u))] md:top-[calc(716*var(--u))] md:left-[calc(416*var(--u))] md:w-[calc(320*var(--u))] md:text-[length:calc(24*var(--u))] md:leading-[1.375] lg:left-[calc(704*var(--u))] lg:w-[calc(514*var(--u))] ${SANS}`}
        >
          Hidden structures grow out of friendship and out of who happened to be
          standing in the room first when a job needed doing.
        </p>
        <span
          className={`left-[calc(21.5*var(--u))] h-8 w-[calc(5*var(--u))] after:size-3 max-lg:block md:left-[calc(40*var(--u)-4px)] md:h-[52px] md:w-2 md:after:size-[18px] lg:left-[calc(68*var(--u))] lg:h-[253px] lg2:block lg:large-text:hidden ${RED_LEAD}`}
        />
      </div>
      <ZineGrid className={ROW}>
        <p className="md:max-lg:max-w-[34em] lg:col-span-5">
          Ask each member to draw a line to everyone they discussed group
          business with outside meetings in the last month. The steps are under{" "}
          <a href="#draw-it" className={LINK}>
            Draw it
          </a>
          . The lines clump into tight knots. They gather around the people who
          started the group or already knew each other, and those members text
          each other the night before. By the time the meeting opens the
          decision is already half made. The meeting approves what the side chat
          decided, and the people outside the chat go home thinking they took
          part.
        </p>
        <figure className={`lg:col-span-6 lg:col-start-7 ${BESIDE}`}>
          <ZineArt
            name="007-a-month-later"
            alt="The same nine a month later. Bundles of red lines tie M1, M2, M3 and M9 together, and one thin line trails round the rest."
            size={[564, 599.4]}
            small={[280, 297.6]}
          />
          <figcaption className={CAPTION}>
            fig. 3. The same nine a month later.
          </figcaption>
        </figure>
      </ZineGrid>
      <ZineGrid className="mt-11 md:mt-16 lg:mt-20">
        <div className="relative pl-[26px] max-lg:text-wrap lg:col-span-7 lg:col-start-3 md:pl-11 [&>p]:relative [&>p]:after:absolute [&>p]:after:top-[8.5px] [&>p]:after:-left-[12.5px] [&>p]:after:size-[9px] [&>p]:after:bg-[#c94355] md:[&>p]:after:top-2 md:[&>p]:after:-left-[18.5px] md:[&>p]:after:size-[13px] [&>p+p]:mt-7 md:[&>p+p]:mt-12 [&>p+p]:before:absolute [&>p+p]:before:top-[11.5px] [&>p+p]:before:-left-[22px] [&>p+p]:before:h-[3px] [&>p+p]:before:w-3.5 [&>p+p]:before:bg-[#c94355] md:[&>p+p]:before:top-[12.5px] md:[&>p+p]:before:-left-9.5 md:[&>p+p]:before:h-[4.5px] md:[&>p+p]:before:w-7">
          <svg
            viewBox="0 0 30 14"
            aria-hidden="true"
            className="absolute top-[12.5px] left-[3.75px] hidden h-3.5 w-[30px] fill-none stroke-[#c94355] stroke-[4.5] md:block"
          >
            <path d="M30 2.25H12.25L2.25 12.25V14" />
          </svg>
          <svg
            viewBox="0 0 16 9"
            aria-hidden="true"
            className="absolute top-[11.5px] left-[2.5px] h-[9px] w-4 fill-none stroke-[#c94355] stroke-3 md:hidden"
          >
            <path d="M15.5 1.5h-7l-7 7V9" />
          </svg>
          <span className="absolute top-5 -bottom-24 left-[2.5px] w-[3px] bg-[#c94355] md:top-[26px] md:left-[3.75px] md:w-[4.5px]" />
          <p>
            Friends will always talk about the group. A clump of friends that
            settles the group’s business between meetings has become a
            committee, and the only way onto it is to be liked by the people
            already inside. Nobody can bring a proposal to the side chat, ask it
            for notes or run for a seat in it.
          </p>
          <p>
            Keys feed the same structure. In this zine a key is anything only
            one person holds, such as the bank login, the van or the lawyer’s
            number. Each key stayed with the member who got it first, because
            the group never decided otherwise.
          </p>
          <p>
            Freeman called a group of friends with this kind of power an elite,
            by which she meant a few people whose power the rest never chose and
            cannot take away. A clump becomes an elite when it holds a key the
            rest of the group cannot copy or get around. If this page sounds
            like you, count your keys.
          </p>
        </div>
        <figure className="mt-[95px] md:mt-[88px] lg:col-span-full lg:mt-20">
          <ZineArt
            name="007-keyring"
            alt="A chip labeled M2 with seven pins along its lower edge. A red key hangs from every pin."
            size={[1152, 670]}
            phone={[350, 507]}
            tablet="wide"
            small={[280, 426.7]}
            className="md:[&>img]:-mb-[1.2%]"
          />
          <ul aria-label="Keys on the ring" className="sr-only">
            <li>Bank login</li>
            <li>Signal group</li>
            <li>Storage unit</li>
            <li>Van</li>
            <li>Books</li>
            <li>Lawyer’s number</li>
            <li>Biggest customer</li>
          </ul>
          <figcaption className={`min-[375px]:max-md:mt-[15px]! ${CAPTION}`}>
            fig. 4. The keyring. Seven keys and one holder.
          </figcaption>
        </figure>
      </ZineGrid>

      <div className={`mt-11 md:mt-16 lg:mt-20 ${SCALED} ${DRAWN} ${BAND}`}>
        <ZineArt
          name="007-four-lines"
          alt="Four white lines labeled time, memory, outsiders and look of consensus. They turn together and run into M2."
          size={[1280, 935.1]}
          phone={[390, 621.9]}
          tablet={[768, 713.4]}
          small={[320, 659.8]}
        />
        <h2
          className={`top-[calc(330*var(--u))] left-[calc(17*var(--u))] text-[15.6cqw] leading-[0.92] md:top-[calc(400*var(--u))] md:left-[calc(27.8*var(--u))] md:text-[11cqw] lg:top-[calc(500*var(--u))] lg:left-[calc(57*var(--u))] lg:text-[length:calc(140.8*var(--u))] ${ON_BAND} ${TITLE}`}
        >
          What <br />
          drives it
        </h2>
        <p
          className={`${DRAWN_LEAD} top-[calc(461.9*var(--u))] left-[calc(20*var(--u))] w-[calc(236*var(--u))] text-[length:calc(21*var(--u))] leading-[1.381] font-medium tracking-[-0.007em] max-[375px]:top-[calc(441.9*var(--u))] max-[375px]:w-[calc(164*var(--u))] md:top-[calc(575.5*var(--u))] md:left-[calc(32*var(--u))] md:w-[calc(554*var(--u))] md:text-[length:calc(24*var(--u))] md:leading-[1.375] lg:top-[calc(783.1*var(--u))] lg:left-[calc(64*var(--u))] lg:w-[calc(700*var(--u))] lg:text-[length:calc(30*var(--u))] lg:leading-[1.333] ${SANS}`}
        >
          Four things drive power into a few hands, even{" "}
          <br className="max-lg:hidden" />
          when nobody does anything wrong.
        </p>
      </div>
      <div className="relative [--u:calc(100cqw/1280)]">
        <ZineArt
          name="007-wiring"
          alt="The red lines of all the other members run up both sides of the text, thicken into solid bars and end in M2, a big red chip."
          size={[1280, 1240]}
          phone={[390, 130]}
          tablet={[768, 170]}
          small={[320, 150]}
          className="lg:large-text:hidden"
        />
        <div className="mt-5 px-5 max-[375px]:mt-0 max-lg:text-wrap md:mt-0 md:px-8 md:max-lg:[&>p]:max-w-[34em] lg:absolute lg:top-[calc(190*var(--u))] lg:left-1/2 lg:w-[700px] lg:-translate-x-1/2 lg:px-0 lg:max-lg2:text-[17px] lg:max-lg2:leading-[27px] lg2:left-[calc(260*var(--u))] lg2:w-[662px] lg2:translate-x-0 large-text:static large-text:w-auto large-text:max-w-[36em] large-text:translate-x-0 lg:large-text:px-10 lg:large-text:pt-20 lg2:large-text:px-16 [&_h3+p]:mt-1.5 [&_p+h3]:mt-7">
          <h3 className={H3}>Time.</h3>
          <p>
            Work goes to whoever is around. Without written roles, the member
            who can come to every meeting and answer every message within the
            hour ends up running the group just by being there. Spare hours
            often go with money, or with a job that lets a person check a phone
            all day. Retired members and members between jobs have them too.
          </p>
          <h3 className={H3}>Memory.</h3>
          <p>
            With no decision log, power goes to the member who remembers.
            Everyone else has to ask that member what the group decided in
            March, where the supplies went and who has which key. Each time
            someone asks, that member’s word counts for a little more, until
            after a year one member knows and everyone else asks. To get what
            that member knows onto paper, use the binder and cards in{" "}
            <ZineLink number="004">004 The Person Who Knew</ZineLink>.
          </p>
          <h3 className={H3}>Outsiders.</h3>
          <p>
            The reporter, the funder, the landlord, the bank and the county each
            want one name to call. They pick the member who answered the email
            first or sounded most sure, and from then on they treat that member
            as the one in charge. Freeman watched reporters do this in the
            women’s movement, picking stars and treating them as the movement’s
            leaders. She called it the star system. The group never chose its
            star and often resents the attention, but it cannot remove someone
            who holds no office.
          </p>
          <h3 className={H3}>The look of consensus.</h3>
          <p>
            With no written way to disagree, objections turn into silence and
            the clump reads the silence as agreement. From inside the clump, the
            group feels harmonious. Members outside the clump find that their
            opinion does not count, and they cannot say why. So they stop
            coming. The clump takes their leaving as a lack of commitment.
          </p>
        </div>
      </div>
      <div className={`mt-[58px] lg:mt-0 ${SCALED}`}>
        <ZineArt
          name="007-the-loop"
          alt="Red and black lines run round and round the whole frame, tighter each time, and end on two chips. The red ones end on M2 and the black ones on M9. The other seven members are small chips among the lines."
          size={[1280, 900]}
          phone={[390, 516]}
          tablet={[768, 1003]}
          small={[320, 442]}
        />
        <p
          className={`mt-[26px] px-5 text-[22px] leading-[29px] font-bold tracking-[-0.007em] max-[375px]:mt-0 md:px-8 md:text-[24px] md:leading-8 lg:absolute lg:bottom-[calc(64*var(--u))] lg:left-[calc(64*var(--u))] lg:mt-0 lg:px-0 lg:text-[length:calc(30*var(--u))] lg:leading-[1.3] lg:whitespace-nowrap large-text:static large-text:my-8 large-text:text-[min(22px,6cqw)] large-text:whitespace-normal lg:large-text:px-10 lg2:large-text:px-16 ${SANS}`}
        >
          The member with the most time <br className="max-lg:hidden" />
          ends up remembering what was <br className="max-lg:hidden" />
          decided, and outsiders who want <br className="max-lg:hidden" />
          one name make that member a <br className="max-lg:hidden" />
          star. Doubters go quiet. The <br className="max-lg:hidden" />
          clump counts quiet as <br className="max-lg:hidden" />
          consensus. Each round, fewer <br className="max-lg:hidden" />
          people decide.
        </p>
      </div>

      <div className={`mt-11 md:mt-14 lg:mt-0 ${SCALED} ${DRAWN} ${BAND}`}>
        <ZineArt
          name="007-who-pays"
          alt="Three lines leave M2, each wider than the one before. They read the group pays first, the elite pays second, and neighbors and customers pay last and most."
          size={[1280, 770]}
          phone={[390, 480]}
          tablet={[768, 560]}
          small={[320, 480]}
        />
        <h2
          className={`top-[calc(44*var(--u))] left-[calc(16.7*var(--u))] text-[17cqw] leading-[0.92] max-[375px]:left-[calc(17.3*var(--u))] md:top-[calc(72*var(--u))] md:left-[calc(27.8*var(--u))] md:text-[11cqw] lg:left-[calc(57*var(--u))] lg:text-[length:calc(140.8*var(--u))] ${ON_BAND} ${TITLE}`}
        >
          Who pays
        </h2>
        <p
          className={`${DRAWN_LEAD} top-[calc(119*var(--u))] left-[calc(20*var(--u))] w-[calc(352*var(--u))] text-[length:calc(21*var(--u))] leading-[1.381] font-medium tracking-[-0.007em] max-[375px]:top-[calc(109*var(--u))] max-[375px]:w-[calc(280*var(--u))] md:top-[calc(166*var(--u))] md:left-[calc(32*var(--u))] md:w-[calc(704*var(--u))] md:text-[length:calc(23*var(--u))] md:leading-[1.391] lg:top-[calc(217.5*var(--u))] lg:left-[calc(64*var(--u))] lg:w-[calc(370*var(--u))] ${SANS}`}
        >
          A hidden structure sends a bill to the group, to the few who run it
          and to the neighbors and customers who count on it.
        </p>
        <span
          className={`left-[calc(64.5*var(--u))] h-[26px] w-[calc(5*var(--u))] ${BLACK_LEAD}`}
        />
        <span
          className={`left-[calc(456*var(--u))] h-[136px] w-[calc(16*var(--u))] ${BLACK_LEAD}`}
        />
        <span
          className={`left-[calc(848*var(--u))] h-[246px] w-[calc(44*var(--u))] ${BLACK_LEAD}`}
        />
      </div>
      <ZineGrid className={`gap-y-10 ${SCALED}`}>
        <div className={`lg:mt-10 ${COST}`}>
          <span
            className={`left-[calc(7*var(--u)-20px)] w-[calc(14*var(--u))] md:left-[calc(24*var(--u)-32px)] md:w-[calc(20*var(--u))] ${COST_LINE}`}
          />
          <span
            className={`left-[calc(24*var(--u)-20px)] w-[calc(6*var(--u))] md:left-[calc(48*var(--u)-32px)] md:w-[calc(8*var(--u))] ${COST_LINE}`}
          />
          <svg
            viewBox="0 0 16.2 16.2"
            aria-hidden="true"
            className={`top-0 left-[calc(33.8*var(--u)-20px)] w-[calc(16.2*var(--u))] stroke-[2.4] md:hidden ${COST_TURN}`}
          >
            <path d="M1.2 0v7.5l7.5 7.5h7.5" />
          </svg>
          <svg
            viewBox="0 0 6.5 16.5"
            aria-hidden="true"
            className={`top-0 left-[calc(61.5*var(--u)-32px)] hidden w-[calc(6.5*var(--u))] stroke-3 md:block ${COST_TURN}`}
          >
            <path d="M1.5 0v12.5l2.5 2.5h2.5" />
          </svg>
          <h3
            className={`text-[24px] leading-7 font-bold tracking-[-0.015em] md:text-[28px] md:leading-8 lg:text-[28px] lg:leading-8 ${COST_HEAD}`}
          >
            The group pays first.
          </h3>
          <p>
            A hidden structure runs on the attention of a few people, and the
            group cannot grow past what those few can keep track of. With no
            agreed way to work through a conflict, every disagreement becomes a
            test of a friendship.
          </p>
          <p className="mt-3.5!">
            When those few burn out or move away, they take the keys with them
            and nobody else knows what was decided. The members left behind find
            out they were never inside the group that decided. A mutual aid
            network can feed a neighborhood through a winter and then shrink to
            a few tired people and a social media page nobody posts to. A co-op
            can stop growing because new members cannot learn jobs that live in
            one person’s head.
          </p>
        </div>
        <div className={`lg:mt-[150px] ${COST}`}>
          <span
            className={`left-[calc(7*var(--u)-20px)] w-[calc(14*var(--u))] md:left-[calc(24*var(--u)-32px)] md:w-[calc(20*var(--u))] ${COST_LINE}`}
          />
          <svg
            viewBox="0 0 26 18"
            aria-hidden="true"
            className={`top-[calc(15px-15*var(--u))] left-[calc(24*var(--u)-20px)] w-[calc(26*var(--u))] stroke-6 md:hidden ${COST_TURN}`}
          >
            <path d="M3 0v7l8 8h15" />
          </svg>
          <svg
            viewBox="0 0 20 19"
            aria-hidden="true"
            className={`top-[calc(15px-15*var(--u))] left-[calc(48*var(--u)-32px)] hidden w-[calc(20*var(--u))] stroke-8 md:block ${COST_TURN}`}
          >
            <path d="M4 0v7l8 8h8" />
          </svg>
          <h3
            className={`text-[29px] leading-[33px] font-bold tracking-[-0.015em] max-lg:text-balance md:text-[36px] md:leading-10 lg:text-[36px] lg:leading-10 ${COST_HEAD}`}
          >
            The elite <br className="max-lg:hidden" />
            pays second.
          </h3>
          <p>
            Its members rarely see the cost coming. They work more hours than
            anyone and take the blame when things go wrong, because with no
            written roles a failure can only land on a person. Nobody handed
            them their power, which leaves them no agreed way to give it back.
          </p>
        </div>
        <div className={`lg:mt-[260px] ${COST}`}>
          <svg
            viewBox="0 0 43 22"
            aria-hidden="true"
            className={`top-[calc(15px-15*var(--u))] left-[calc(7*var(--u)-20px)] w-[calc(43*var(--u))] stroke-14 md:hidden ${COST_TURN}`}
          >
            <path d="M7 0v7l8 8h28" />
          </svg>
          <svg
            viewBox="0 0 44 25"
            aria-hidden="true"
            className={`top-[calc(15px-15*var(--u))] left-[calc(24*var(--u)-32px)] hidden w-[calc(44*var(--u))] stroke-20 md:block ${COST_TURN}`}
          >
            <path d="M10 0v7l8 8h26" />
          </svg>
          <h3
            className={`text-[37px] leading-[39px] font-extrabold tracking-[-0.024em] max-lg:text-balance md:text-[46px] md:leading-12 lg:text-[46px] lg:leading-12 ${COST_HEAD}`}
          >
            Neighbors and <br className="max-lg:hidden" />
            customers pay <br className="max-lg:hidden" />
            last and most.
          </h3>
          <p>
            The group promises a neighbor groceries and a customer a finished
            job, and both rely on a structure they cannot see or question. A
            neighbor with a complaint can only call the member who answers the
            phone, because there is no role to write to and no meeting to come
            to. A customer can go elsewhere, but a neighbor who needs the food
            often cannot.
          </p>
        </div>
      </ZineGrid>
      <ZineGrid className="mt-21 gap-y-8 md:mt-26 lg:mt-20 lg:items-center">
        <p
          className={`text-[22px] leading-8 font-medium tracking-[-0.012em] md:text-[29px] md:leading-[41px] md:tracking-[-0.007em] lg:order-last lg:col-span-5 lg:col-start-8 lg:text-[29px] lg:leading-[41px] lg:tracking-[-0.007em] large-text:text-[20px] large-text:leading-[1.4] ${SANS}`}
        >
          A structure members can see is fairer, and it lets a group hand work
          over and keep going when one member moves away or quits. A group with
          a hidden structure can do neither. Start with that when you talk to
          the key holders. Ask them how many more pickups could run if two more
          people could open the van, and how much less work would land on them.
        </p>
        <ZineArt
          name="007-m2-missing"
          alt="M2 is gone. The thick red bars that ran to M2 end at an empty place, and the other eight are left holding them."
          size={[564, 566.7]}
          small={[280, 281.3]}
          className="md:max-lg:max-w-[600px] lg:col-span-6 lg:col-start-1 lg:row-start-1"
        />
      </ZineGrid>

      <div className={`mt-11 pb-11 md:mt-16 md:pb-18 lg:mt-20 ${BAND}`}>
        <ZineArt
          name="007-seven-tags"
          alt="Seven tags hang from a line between two chips. Each tag carries a number and one of the words below, and leads to that principle."
          size={[1280, 610]}
          phone={[390, 340]}
          tablet={[768, 480]}
          small={[320, 340]}
        />
        <ZineGrid className="gap-y-[15px] font-medium max-lg:text-wrap">
          <h2
            className={`-ml-0.5 text-[10.6cqw] leading-[0.92] md:-ml-1 lg:col-span-full lg:-ml-[7px] lg:text-[length:calc(135.7*var(--px))] ${TITLE}`}
          >
            Seven principles
          </h2>
          <div className="mt-1.5 md:mt-6 lg:col-span-6">
            <p>
              The fix is a few written rules that every member can read and the
              members together can change.
            </p>
            <p>
              Some decisions are about what the group is for. Others are about
              the daily work. Members keep the first kind for themselves and
              hand the second to roles that answer to them.
            </p>
          </div>
          <p className="lg:col-span-6 lg:mt-6">
            Freeman’s essay closes with seven principles for democratic
            structure. A small group can keep all seven with everyone in one
            room, and a group of thirty can keep them through smaller circles
            that report back to everyone.
          </p>
        </ZineGrid>
      </div>
      <ZineGrid className="mt-10 md:mt-18 lg:mt-[86px]">
        <ol className="flex flex-col gap-7 md:gap-13 lg:col-span-9 lg:col-start-2 lg:gap-[52px]">
          {PRINCIPLES.map(({ word, rule }, index) => (
            <li
              key={word}
              className="grid gap-3 md:grid-cols-[242px_minmax(0,616px)] md:gap-x-0 lg:min-h-11 large-text:grid-cols-1"
            >
              <span
                aria-hidden="true"
                className={`relative flex h-[46px] items-center pt-[9px] pl-[38px] text-[18.5px] font-bold md:max-lg:-mt-px md:h-11 lg:-mt-1.5 md:pt-0 md:pl-[47px] md:text-[22.9px] large-text:h-auto large-text:p-0 ${SANS}`}
              >
                <svg
                  viewBox="-2 -2 188.6 50.8"
                  className="absolute left-0 h-[41px] w-[152.4px] fill-none stroke-current stroke-[3.1] max-md:top-[8.6px] md:left-px md:h-[50.8px] md:w-[188.6px] large-text:hidden"
                >
                  <path d="M0 23.4 20.8 0h163.8v46.8H20.8z" />
                  <circle cx="26" cy="23.4" r="5.2" strokeWidth="2.6" />
                </svg>
                {index + 1} {word}
              </span>
              <p>{rule}</p>
            </li>
          ))}
        </ol>
      </ZineGrid>
      <ZineGrid className={`max-lg:mt-17! md:max-lg:mt-20! ${ROW}`}>
        <p className="md:max-lg:max-w-[34em] lg:order-last lg:col-span-5 lg:col-start-8">
          For sorting decisions and ways to make them, see{" "}
          <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. A
          coordinator whom the members elect for a set term and can recall is
          not a boss. That coordinator can keep the log and the key list current
          for the group.
        </p>
        <figure
          className={`lg:col-span-6 lg:col-start-1 lg:row-start-1 ${BESIDE}`}
        >
          <ZineArt
            name="007-even-lines"
            alt="The nine members joined by seven even black lines. Each line carries a key and has a holder at both ends."
            size={[564, 566.7]}
            small={[280, 281.3]}
          />
          <figcaption className={CAPTION}>
            fig. 5. The same nine rewired. Seven keys with two holders each.
          </figcaption>
        </figure>
      </ZineGrid>

      <div
        id="draw-it"
        className={`mt-11 pt-11 font-medium md:mt-16 md:pt-18 lg:mt-20 lg:pb-18 ${BAND}`}
      >
        <ZineGrid className="relative gap-y-7 lg:min-h-[616px]">
          <div className="lg:col-span-5">
            <h2 className={`-ml-[3px] md:-ml-1 lg:-ml-[7px] ${H2}`}>
              Draw <br />
              it
            </h2>
            <p className="mt-[18px] max-lg:text-wrap md:mt-9">
              First say who the group is. If nobody can list the members, start
              with the people who show up. Talk first with the members who seem
              to hold the most keys, so they do not walk in feeling ambushed.
              Bring everyone you can. Bring pencils and big paper. Agree that
              the map is about structure and blames nobody. A complaint about
              how someone treated you stays off this paper. It goes to the
              people your group named to hear conflicts, as{" "}
              <ZineLink number="005">005 The Smallest Room</ZineLink> explains.
            </p>
          </div>
          <ZineArt
            name="007-the-ring"
            alt="A line joins the nine members one by one into a ring. The last stretch, from M9 back to M1, is still dashed."
            size={[564, 616]}
            phone={[350, 400]}
            tablet={[768, 720]}
            small={[320, 391.2]}
            className="mt-[46px] max-[375px]:-mx-5 max-[375px]:-mt-7 max-[375px]:w-[calc(100%+40px)] md:-mt-7 md:max-lg:-mx-8 md:max-lg:w-[calc(100%+64px)] lg:col-span-6 lg:col-start-7 lg:mt-0"
          />
          <span className="absolute top-full left-[calc(50%+215.7px)] hidden h-18 w-[5px] bg-[#deded8] lg2:block large-text:hidden" />
        </ZineGrid>
      </div>
      <ZineGrid className="relative mt-11 gap-y-[26px] md:mt-16 md:gap-x-6 md:gap-y-11 md:max-lg:grid-cols-2 lg:mt-20 md:[&>div]:max-w-[520px] lg:[&>div]:col-span-6 [&_h3]:mb-0.5 md:[&_h3]:mb-1.5">
        <svg
          viewBox="0 0 123.4 40"
          aria-hidden="true"
          className="absolute -top-11 left-[calc(20px+(100%-40px)*0.3463-121.7*var(--px))] h-auto w-[calc(123.4*var(--px))] max-[375px]:hidden md:hidden"
        >
          <path
            d="M121.7 0v10l-8 8H12.5l-8 8v8"
            className="fill-none stroke-[#c94355] stroke-[3.4]"
          />
          <path d="M0 30.5h9v9H0z" className="fill-[#c94355]" />
        </svg>
        <RingLead
          viewBox="0 0 93.65 34"
          line="M93.65 0v10l-8 8H8l-8 8v8"
          end="M0 30.5v9"
          className="-top-11 left-6 h-[34px] w-[calc(36.77cqw-24px)] max-[375px]:block"
        />
        <RingLead
          viewBox="0 0 269.85 54"
          line="M269.85 0v10l-8 8H8l-8 8v28"
          end="M0 50.5v9"
          className="-top-16 left-9 h-[54px] w-[calc(39.82cqw-36px)] md:max-lg:block"
        />
        <svg
          viewBox="0 0 215.7 77.5"
          aria-hidden="true"
          className="absolute -top-20 left-[calc(50%+5.5px)] hidden h-[77.5px] w-[215.7px] lg:block large-text:hidden"
        >
          <path
            d="M212.7 0v16l-14 14H20.5l-14 14v26"
            className="fill-none stroke-[#c94355] stroke-5"
          />
          <path d="M0 64.5h13v13H0z" className="fill-[#c94355]" />
        </svg>
        <div>
          <h3 className={TEST}>The keyring.</h3>
          <p>
            List every password, account, door key, customer relationship and
            set of books that only one person holds, with their initials beside
            it.
          </p>
        </div>
        <div>
          <h3 className={TEST}>The channels.</h3>
          <p>
            List every place the group made a decision in the last three months,
            counting the meeting, the Signal group, the side chat and the car
            ride home from the job. Be honest about the car.
          </p>
        </div>
        <div>
          <h3 className={TEST}>The vacation test.</h3>
          <p>Name the members whose two weeks away would stop the work.</p>
        </div>
        <div>
          <h3 className={TEST}>The newcomer test.</h3>
          <p>
            Pick someone who joined last month or has come for a year without
            joining. Could they say how the group decides? Could you?
          </p>
        </div>
        <div>
          <h3 className={TEST}>The reversal test.</h3>
          <p>
            Pick one recent decision. Say how the group would undo it, and if
            nobody can, write down what undoing it would take or that it cannot
            be undone.
          </p>
        </div>
        <div>
          <h3 className={TEST}>
            <a href="#blank-board" className={LINK}>
              Draw the map.
            </a>
          </h3>
          <p>
            Put everyone’s initials in a circle and let each person draw only
            their own lines to the people they discuss group business with.
            Where the lines clump is your real chart of who decides.
          </p>
        </div>
      </ZineGrid>

      <div className={`mt-11 pb-11 md:mt-16 md:pb-18 lg:mt-20 ${BAND}`}>
        <ZineArt
          name="007-radar"
          alt="A radar fan sweeps over nine small chips and its beam rests on M2."
          size={[1280, 560]}
          phone={[390, 301]}
          tablet={[768, 450]}
          small={[320, 250.4]}
        />
        <ZineGrid className="gap-y-[15px] font-medium max-lg:text-wrap">
          <h2
            className={`-ml-[3px] text-[15cqw] leading-[0.92] md:-ml-[4.5px] md:text-[12cqw] lg:col-span-full lg:-ml-2 lg:text-[length:calc(153.6*var(--px))] ${TITLE}`}
          >
            Keep looking
          </h2>
          <p className="mt-1 md:mt-6 lg:col-span-6">
            Look at the map together, then keep it in initials in the locked box
            from <ZineLink number="004">004 The Person Who Knew</ZineLink>, not
            the open binder, since it shows who talks to whom. Look again when a
            decision turns up that nobody remembers making, or when one member’s
            week off stops everything. The hidden structure grows back. Redraw
            the map twice a year and compare it with the last one.
          </p>
          <div className="lg:col-span-6 lg:mt-6">
            <p>
              Say the group has asked a member three times to share a key and
              they still have not shared it. Ask what is in the way. Often the
              holder has nobody ready to take it or no time to teach. If they
              still do not share it, make holding that key a role with a term,
              then use the steps for a missed job in{" "}
              <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>.
            </p>
            <p>
              Jo Freeman’s essay is short and free on her website. Read it
              together before you redraw the map, and focus on its closing
              principles.
            </p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className="mt-11 md:mt-16 lg:mt-20">
        <div
          id="worksheet"
          className="max-lg:text-wrap lg:col-span-8 lg:col-start-3"
        >
          <p>
            <strong>Keys.</strong> List each one, such as the bank login, the
            Signal group, the storage unit, the van, the books, the lawyer’s
            number and the biggest customer’s number.
          </p>
          <div
            className={`mt-5 text-[14px] leading-[18px] md:text-[16px] md:leading-[22px] ${SANS} [&_table]:w-full [&_table]:table-fixed [&_table]:text-left [&_td:not(:last-child)]:pr-2.5 md:[&_td:not(:last-child)]:pr-4 [&_th]:pr-2.5 [&_th]:pb-1.5 [&_th]:align-bottom [&_th]:font-semibold [&_th:first-child]:w-[52%] [&_th:nth-child(2)]:w-[24.4%] max-[375px]:[&_th:nth-child(2)]:w-[22.9%] [&_th:last-child]:pr-0 ${LARGE_TABLE}`}
          >
            <TypedTable
              part={PART}
              name="keys"
              columns={[
                { label: "Key" },
                { label: "Held by" },
                { label: "Second holder" },
              ]}
              rows={7}
              rowNames={["K1", "K2", "K3", "K4", "K5", "K6", "K7"]}
              cellClassName={FIELD}
              textClassName={WRITING}
            />
          </div>
          <p className="mt-12">
            Before the group decides anything, ask these three questions and
            wait for answers.
          </p>
          <ol
            className={`mt-6 list-inside list-decimal text-[length:min(5.8cqw,28px)] leading-9 font-bold tracking-[-0.018em] md:text-[42px] md:leading-[54px] large-text:text-[min(5cqw,24px)] large-text:leading-[1.3] print:my-4 print:text-[26px] print:leading-8 ${SANS}`}
          >
            <li>Who decides this?</li>
            <li>Where do we write it down?</li>
            <li>Who can undo it?</li>
          </ol>
          <p className="mt-7">
            The group has decided only when it can answer all three, and the
            answers for your biggest decisions go into your Rule.
          </p>
          <p>
            Pick one key now. Before the meeting ends, give it a second holder,
            with their own login or a copy and whatever they need to use it.
            Write both sets of initials in the Held by and Second holder
            columns.
          </p>
          <div
            className={`mt-7 grid gap-x-6 gap-y-5 text-[16px] leading-5 font-semibold md:grid-cols-2 print:grid-cols-2 ${SANS}`}
          >
            {[
              ["now-key", "Key"],
              ["now-copied-to", "Copied to"],
              ["now-date", "Date"],
              ["now-written-in", "Written down in"],
            ].map(([name, label]) => (
              <div key={name} className="print:break-inside-avoid">
                <label htmlFor={name}>{label}</label>
                <TypedBox
                  part={PART}
                  name={name}
                  id={name}
                  className={FIELD}
                  textClassName={WRITING}
                />
              </div>
            ))}
          </div>
          <PrintPart
            target="worksheet"
            className={`mt-8 h-12 cursor-pointer border-2 border-[#121212] px-[18px] text-[16px] leading-none font-semibold -outline-offset-6! hover:bg-[#121212] hover:text-[#deded8] ${SANS}`}
          >
            Print
          </PrintPart>
        </div>
      </ZineGrid>

      <div
        className={`mt-11 pt-13 pb-17 md:mt-16 md:pt-22 md:pb-27 lg:mt-20 ${BAND} text-[17px] leading-[26px] ${SANS}`}
      >
        <ZineGrid>
          <h2
            className={`-ml-[3px] text-[12.6cqw] leading-[0.92] md:text-[9cqw] lg:col-span-full lg:-ml-1.5 lg:text-[length:calc(115.2*var(--px))] ${TITLE}`}
          >
            Whose two <br className="md:hidden" />
            weeks <br className="max-md:hidden" />
            away <br className="md:hidden" />
            would stop the <br />
            work?
          </h2>
          <div className="mt-9 grid gap-x-6 gap-y-5 md:mt-16 md:grid-cols-2 lg:col-span-full lg:grid-cols-3 max-md:large-text:grid-cols-1 max-md:large-text:text-[16px] [&_h3]:font-bold [&_p+p]:mt-0!">
            <div className="flex flex-col gap-5">
              <div>
                <h3>Read.</h3>
                <p>
                  Jo Freeman, The Tyranny of Structurelessness. 1972. Free for
                  anyone to read online.
                </p>
              </div>
              <div>
                <h3>Sources.</h3>
                <p>
                  Jo Freeman, the history of The Tyranny of Structurelessness,{" "}
                  <a href="https://jofreeman.com" className={LINK}>
                    jofreeman.com
                  </a>
                  .
                </p>
              </div>
              <p>
                Write your Rule at{" "}
                <a href="https://communityrule.info" className={LINK}>
                  communityrule.info
                </a>
                .
              </p>
            </div>
            <div>
              <AlsoInAnthology number="007" headingClassName="font-bold" />
            </div>
            <div className="flex flex-col gap-5 md:max-lg:col-span-2 md:max-lg:max-w-[522px]">
              <div>
                <p>CommunityRule Anthology 007</p>
                <p>How Chaos Concentrates Control</p>
                <p>By prefigure.coop. 2027</p>
                <p>Set in Archivo and STIX Two Text.</p>
              </div>
              <p>
                Free for anyone to copy, retype and translate. Licensed under{" "}
                <span className="max-lg:whitespace-nowrap">CC BY-SA 4.0.</span>
              </p>
            </div>
          </div>
        </ZineGrid>
      </div>
    </ZinePage>
  );
}
