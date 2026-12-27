import { Baskervville, Libre_Baskerville } from "next/font/google";
import type { ReactNode } from "react";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

const words = Baskervville({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-baskervville",
});
const digits = Libre_Baskerville({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-libre-baskerville",
});

export const metadata = zineMetadata("005");

const DARK = "bg-[#435060] text-[#e2efff]";
const PAPER = "bg-[#e2efff] text-[#435060]";
const DIGITS = "font-[family-name:var(--font-libre-baskerville)]";
const HEAD = "text-[19px] leading-[1.4] font-semibold lg:text-[20px]";
const TEXT = "flex flex-col gap-[1.1em] [&_h3+*]:mt-0.5";
const CAPTION = "text-[17px] leading-[1.4]";
const QUOTE = "text-[22px] leading-[1.3] tracking-[-0.01em] lg:text-[30px]";
const COUNT = `text-[43.7px] leading-10 tracking-[-0.044em] italic lg:text-[52.8px] lg:leading-[50px] ${DIGITS}`;
// The paper runs on to the edge of the window.
const STRIP =
  "relative before:absolute before:inset-y-0 before:-z-10 before:w-screen before:bg-[#e2efff]";
const TO_LEFT = `${STRIP} before:right-0`;
const TO_RIGHT = `${STRIP} before:left-0`;
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

/** Words with a red pen line under them, drawn as wide as they are. */
function Pen({
  className = "stroke-[2.6]",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`absolute top-full left-0 h-[2.4px] w-full overflow-visible fill-none stroke-[#f15060] ${className}`}
      >
        <path
          d="M0 10C28 2 62 16.6 100 0"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}

/** The figures of the words' own typeface hang below the line. */
function Digits({ children }: { children: ReactNode }) {
  return <span className={`text-[0.91em] ${DIGITS}`}>{children}</span>;
}

function Room({
  id,
  art,
  alt,
  heading,
  headingClassName,
  quote,
  quoteClassName,
  source,
}: {
  id: string;
  art: string;
  alt: string;
  heading: ReactNode;
  headingClassName: string;
  quote: string;
  quoteClassName: string;
  source: ReactNode;
}) {
  return (
    <div
      className={`relative pb-11 lg:pb-0 lg:[--u:calc(100cqw/1280)] ${DARK}`}
    >
      <ZineArt name={art} alt={alt} size={[1280, 760]} phone={[390, 564]} />
      <h2
        id={id}
        className={`ml-[17px] whitespace-nowrap lg:absolute lg:left-[calc(600*var(--u))] lg:ml-0 ${headingClassName}`}
      >
        {heading}
      </h2>
      <div
        className={`mx-5 mt-[31px] lg:absolute lg:left-[calc(603*var(--u))] lg:m-0 lg:w-[calc(544*var(--u))] ${quoteClassName}`}
      >
        <p className="text-[27px] leading-[1.2] tracking-[-0.012em] lg:text-[length:calc(34*var(--u))]">
          {quote}
        </p>
        <p className="mt-2.5 text-[17px] leading-[1.4] tracking-[-0.02em] lg:mt-[calc(9.5*var(--u))] lg:text-[length:calc(17*var(--u))]">
          {source}
        </p>
      </div>
    </div>
  );
}

/** The room's name again, beside its sign. The heading has said it already. */
function RoomLabel({
  sign,
  size,
  className = "",
  children,
}: {
  sign: string;
  size: readonly [number, number];
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-3 text-[19px] leading-[1.2] tracking-[-0.01em] lg:gap-3.5 lg:text-[23px] ${className}`}
    >
      <ZineArt
        name={sign}
        alt=""
        size={size}
        className="h-10 w-auto! shrink-0 lg:h-12 [&_img]:h-full [&_img]:w-auto"
      />
      <p aria-hidden="true" className="pt-2 lg:pt-2.5">
        {children}
      </p>
    </div>
  );
}

function RoomRow({
  label,
  title,
  sign,
  children,
  below,
}: {
  label?: string;
  title: string;
  sign?: string;
  children?: ReactNode;
  below: ReactNode;
}) {
  return (
    <li className="relative border-t-2 border-current pt-3.5 pb-6.5">
      {label ? (
        <p className="text-[17px] leading-[1.45] italic">{label}</p>
      ) : null}
      {sign ? (
        <ZineArt
          name={sign}
          alt=""
          size={[52, 52]}
          className="absolute top-[18px] right-0 w-11! lg:w-13!"
        />
      ) : null}
      <p
        className={`text-[24px] leading-[1.18] tracking-[-0.01em] lg:text-[29px] ${sign ? "pr-18 lg:pr-24" : ""}`}
      >
        {title}
        {children ? (
          <>
            {" "}
            <em>{children}</em>
          </>
        ) : null}
      </p>
      <p className="mt-1.5 leading-[1.45]">{below}</p>
    </li>
  );
}

const QUESTIONS = [
  "Who hears conflicts in our group, and until when?",
  "Who will be a friend for anyone who asks?",
  "Who do we call for outside help and who do we not?",
  "What counts as a safety issue here?",
  "How long does each room get?",
  "Where are notes kept, who can see them and when are they shredded? Shredding stops if a lawsuit or an investigation looks likely.",
];

export default function TheSmallestRoom() {
  return (
    <ZinePage
      number="005"
      className={`${words.variable} ${digits.variable} font-[family-name:var(--font-baskervville)] text-[18px] leading-[27px] text-[#435060] lg:text-[19.5px] lg:leading-[30.4px]`}
    >
      <div
        className={`relative [--u:calc(100cqw/390)] lg:[--u:calc(100cqw/1280)] ${DARK}`}
      >
        <ZineArt
          name="005-cover"
          alt="Two chairs face each other on a red circle with a fan of blue rays above them. Four arcs rise from the left and two arrows point away to the right."
          size={[1280, 700]}
          phone={[390, 795]}
          first
        />
        <div className="absolute top-[calc(36*var(--u))] left-[calc(18*var(--u))] text-[length:calc(44.5*var(--u))] leading-[1.019] whitespace-nowrap lg:top-[calc(64*var(--u))] lg:left-[calc(697*var(--u))] lg:text-[length:calc(73*var(--u))]">
          <h1 className="tracking-[-0.03em]">
            The Smallest <br />
            Room
          </h1>
          <p className="tracking-[-0.02em] italic">
            A group can
            <br />
            manage a conflict
            <br />
            it cannot end.
          </p>
        </div>
        <p className="absolute top-[calc(734.6*var(--u))] right-[calc(20*var(--u))] text-right text-[length:calc(14*var(--u))] leading-[1.36] font-semibold whitespace-nowrap lg:top-[calc(616*var(--u))] lg:right-[calc(68*var(--u))] lg:text-[length:calc(16*var(--u))]">
          By prefigure.coop
          <br />
          CommunityRule Anthology <Digits>005</Digits>
        </p>
      </div>

      <ZineGrid className="pt-12 lg:pt-24">
        <h2
          id="upkeep"
          className="relative w-fit text-[length:calc(81.9*var(--px))] leading-[0.84] tracking-[-0.03em] whitespace-nowrap lg:col-span-full lg:text-[length:calc(179.2*var(--px))]"
        >
          <em className="tracking-[-0.02em]">
            Conflict <br />
            is
          </em>{" "}
          upkeep
          <ZineArt
            name="005-ring"
            alt=""
            size={[598, 271]}
            phone={[274, 124]}
            className="pointer-events-none absolute top-[calc(59.5*var(--px))] left-[calc(56.7*var(--px))] w-[calc(274*var(--px))]! lg:top-[calc(130.4*var(--px))] lg:left-[calc(124.4*var(--px))] lg:w-[calc(598*var(--px))]!"
          />
        </h2>
        <div
          className={`mt-[65px] lg:col-span-6 lg:col-start-6 lg:mt-[111px] ${TEXT}`}
        >
          <p>
            The Tuesday shift goes uncovered for weeks in a row. Someone says
            yes for the group to a job the others never agreed to carry. Before
            long two people who signed up to feed their neighbors or to run
            their workplace together can barely be in the same room.
          </p>
          <p>
            When things get tense people want a resolution, an end to the
            conflict. A misunderstanding can end. If the food order went in late
            because an email bounced, finding the email clears it up. A conflict
            stays. The two people need different things or remember different
            versions of what was promised, and one of them may carry a hurt that
            lasts after everyone agrees on what happened. A calmer week changes
            none of that.
          </p>
          <p>
            Most of us learned to handle conflict at school and at work, where
            someone above us ended the argument. The argument stopped and the
            conflict went out of sight. People kept the grudge or quietly
            stopped trying. We joined these groups to work without bosses, and
            nobody showed us how to disagree once the boss was gone. In a group
            of equals nobody can order an argument to stop, so a conflict needs
            somewhere else to go.
          </p>
          <p>
            Nobody expects to finish the bookkeeping, because the money keeps
            moving. Conflict is like that. Managing a conflict means keeping it
            small and calm enough that the work goes on and people still trust
            each other with the bank login and the door key.
          </p>
          <p>
            Ignoring a conflict lets it grow, and posting about it in the chat
            or taking it to a meeting adds people to it.
          </p>
          <p>
            Elinor Ostrom shared the <Digits>2009</Digits> Nobel Prize in
            economics for studying communities that ran their own fisheries,
            forests and irrigation systems. The ones that lasted had quick,
            cheap and local ways to handle disputes. Put a conflict in the
            smallest room that can hold it. First the two people talk, then each
            brings in a friend, and only then does it go to a few people the
            group named ahead of time.
          </p>
          <div>
            <h3 className={HEAD}>Sort it first.</h3>
            <p>
              The rooms are for two people in conflict. A disagreement about
              what the group should do is a decision, and the group settles it
              the way it decides things. When a landlord, a funder or a big
              customer feeds a fight by favoring one member, the fight belongs
              to the whole group too. For a member who does not do what they
              said, use the steps in{" "}
              <ZineLink number="001">
                <Digits>001</Digits> Roles, Yes. Bosses, No
              </ZineLink>
              .
            </p>
          </div>
        </div>

        <h2
          id="skip-ahead"
          className="mt-11 w-fit text-[length:calc(50.7*var(--px))] leading-none tracking-[-0.035em] whitespace-nowrap lg:col-span-full lg:mt-18 lg:pb-[14.9px] lg:text-[length:calc(89.6*var(--px))]"
        >
          <span className="relative inline-block">
            Some conflicts <br className="lg:hidden" />
            <span className="max-lg:relative max-lg:inline-block max-lg:pb-[9.8px]">
              skip ahead.
              <svg
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[4.2px] w-full overflow-visible fill-none stroke-[#f15060] stroke-[13] lg:top-[calc(100%+10.7px)] lg:stroke-[21.3]"
              >
                <path
                  d="M0 10C28 2 62 16.6 100 0"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
          </span>
        </h2>
        <p className="mt-[11px] text-[23px] leading-[1.36] tracking-[-0.012em] lg:col-span-full lg:mt-[22px] lg:text-[32px] lg:leading-[1.34]">
          Safety and shared money go straight to the named people, and so does a
          conflict where the other person controls your pay, your shifts or your
          access to aid. Safety covers threats, violence, harassment,
          discrimination, stalking and abuse, and any conflict where one person
          has good reason to fear the other. Anger and discomfort alone are
          ordinary conflict. If the danger is immediate, get help from outside
          the group first.
        </p>
        <div className="mt-[55px] mb-10 lg:col-span-6 lg:col-start-6 lg:mt-[84px] lg:mb-20 [&_h3+*]:mt-0.5">
          <h3 className={HEAD}>Keep the work moving meanwhile.</h3>
          <p>
            Tell whoever coordinates that a shift or job needs covering. You do
            not have to say why the shift is empty.
          </p>
        </div>
      </ZineGrid>

      <div className="border-t-9 border-current pt-10 pb-12 lg:pt-20 lg:pb-22">
        <ZineGrid>
          <h2 className="text-[length:calc(74.1*var(--px))] leading-[0.96] tracking-[-0.02em] italic lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:text-[length:calc(120.3*var(--px))]">
            The rooms
          </h2>
          <ZineArt
            name="005-rooms"
            alt="A floor plan of three rooms, one inside the other, with two people in the smallest, four more in the next and an arrow that leads from the first room straight out of all of them."
            size={[548, 896.4]}
            phone={[350, 541]}
            className="lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[548px]"
          />
          <ul className="mt-6 lg:col-span-6 lg:col-start-7 lg:row-start-2 lg:mt-11">
            <RoomRow
              title="Conflict is upkeep"
              below={
                <>
                  <a href="#skip-ahead" className={LINK}>
                    Some conflicts skip ahead
                  </a>
                </>
              }
            />
            <RoomRow
              label="Room I"
              title="Talk directly first"
              sign="005-row-one"
              below="Ask when to talk · Start with the work · Get their account right"
            >
              The two people talk to each other.
            </RoomRow>
            <RoomRow
              label="Room II"
              title="Then friends"
              sign="005-row-two"
              below="Friends bring power with them · Choosing a friend"
            >
              Each person brings in a friend and the two friends negotiate.
            </RoomRow>
            <RoomRow
              label="Room III"
              title="The people you named"
              sign="005-row-three"
              below="When safety is at risk · Choose who hears it before you need them"
            >
              People the group named ahead of time hear what the first rooms
              could not handle.
            </RoomRow>
            <RoomRow
              label="After"
              title="Expect to be back"
              below={
                <>
                  <a href="#exit-and-voice" className={LINK}>
                    Exit and voice
                  </a>{" "}
                  ·{" "}
                  <a href="#the-order" className={LINK}>
                    The order for the wall
                  </a>{" "}
                  ·{" "}
                  <a href="#make-it-yours" className={LINK}>
                    Make it yours
                  </a>
                </>
              }
            />
          </ul>
        </ZineGrid>
      </div>

      <Room
        id="room-one"
        art="005-room-one"
        alt="Two chairs face each other on a red circle. Three tall arcs curve across them and five arrows point in from the left."
        heading={
          <>
            <em>Room I</em> <br />
            Talk <br />
            directly <br />
            first
          </>
        }
        headingClassName="mt-2 text-[length:calc(54.6*var(--px))] leading-[0.96] tracking-[-0.03em] lg:top-[calc(256*var(--u))] lg:mt-0 lg:text-[length:calc(64*var(--u))]"
        quote="“Founding itself upon love, humility, and faith, dialogue becomes a horizontal relationship…”"
        quoteClassName="lg:top-[calc(534.6*var(--u))]"
        source="Paulo Freire, Pedagogy of the Oppressed"
      />
      <div className={`relative isolate pb-10 lg:pb-20 ${DARK}`}>
        <ZineArt
          name="005-side-one"
          alt=""
          size={[132, 204]}
          className="absolute top-0 left-6 -z-20 hidden w-33! lg:block"
        />
        <div className="relative mx-8 max-w-[448px] sm2:mx-auto">
          <RoomLabel
            sign="005-sign-one"
            size={[48, 48]}
            className="px-[18px] lg:px-0"
          >
            <em>Room I · </em>Talk directly first
          </RoomLabel>
          <div
            className={`mt-4 px-[18px] pt-7 lg:mt-6 lg:h-[1908px] lg:px-10 lg:pt-11 ${PAPER} ${TEXT} [&_h3]:pb-[2.4px] max-lg:[&_h3]:text-[17.5px] max-lg:[&_h3+*]:-mt-px`}
          >
            <p>
              In the first room the two people talk. It is the room people most
              want to skip, because complaining to people who will take your
              side is easier than saying one hard thing to the person concerned.
            </p>
            <p>The first room is the cheapest tool a group has.</p>
            <p>
              You do not have to agree about the past. People rarely do. Look
              for an arrangement both of you can live with from next week on.
            </p>
            <p className={`py-[22px] lg:-ml-49 ${TO_LEFT}`}>
              If you are afraid of the other person, <Pen>skip this room</Pen>{" "}
              and go to the people your group named, as{" "}
              <a href="#upkeep" className={LINK}>
                Conflict is upkeep
              </a>{" "}
              says.
            </p>
            <div>
              <h3 className={HEAD}>
                <Pen>Ask when to talk.</Pen>
              </h3>
              <p>
                “Can we talk about the Tuesday shift? When works for you?” Agree
                on the time and place together. Meet in person or call, or write
                privately if one of you says hard things better in writing, but
                keep it out of the group chat.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>
                <Pen>Start with the work.</Pen>
              </h3>
              <p>
                Open with the job you both want done, which might be keeping the
                Saturday distribution open or getting the invoices out on time.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>
                <Pen>Stick to what happened.</Pen>
              </h3>
              <p>
                Give dates, amounts and who did what. Leave out guesses about
                what the other person feels.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>
                <Pen>Get their account right.</Pen>
              </h3>
              <p>
                State their version of events before you reply and ask whether
                you have it right, because you cannot answer a claim you have
                misheard.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>
                <Pen>
                  <span className="max-lg:text-[length:max(15.5px,calc(19*var(--px)))]">
                    Ask for one change and set a date.
                  </span>
                </Pen>
              </h3>
              <p>
                Make the change small enough to try next week, and put a time on
                the calendar two or three weeks out to see how it went.
              </p>
            </div>
            <div className={`py-[22px] lg:-mr-[294px] ${TO_RIGHT}`}>
              <h3 className={HEAD}>When it does not work.</h3>
              <p>
                Say so plainly if you find no arrangement or the other person
                will not meet. “I think we need help with this. I’d like us each
                to bring in a friend.”
              </p>
            </div>
            <div className="mt-5 pb-7 lg:mt-12">
              <p className={`italic ${CAPTION}`}>Can be addressed</p>
              <p className="mt-2.5 text-[length:calc(26*var(--px))] leading-[1.14] tracking-[-0.02em] whitespace-nowrap italic lg:text-[36px]">
                “The order went in two <br />
                days late and the shelves <br />
                were empty on Saturday.”
              </p>
            </div>
          </div>
          <div
            className={`pt-[26px] pb-[7px] pl-[18px] lg:absolute lg:bottom-0 lg:left-full lg:h-[295px] lg:w-[318px] lg:pt-[37.6px] lg:pl-9 ${DARK}`}
          >
            <p className={`italic ${CAPTION}`}>Cannot</p>
            <p className="mt-2.5 text-[length:calc(56.2*var(--px))] leading-[0.98] tracking-[-0.03em] lg:text-[length:calc(60.2*var(--px))]">
              “You don’t
              <br />
              care about
              <br />
              this place.”
            </p>
          </div>
        </div>
      </div>

      <Room
        id="room-two"
        art="005-room-two"
        alt="Two empty chairs face each other across a crate. A half red and half blue shape hangs above it, with an arrow pointing in from each side and two arcs overhead. Two more chairs stand far apart below."
        heading={
          <>
            <em>Room II</em> <br />
            Then <br />
            friends
          </>
        }
        headingClassName="text-[length:calc(74.1*var(--px))] leading-[0.96] tracking-[-0.03em] lg:top-[calc(140*var(--u))] lg:text-[length:calc(145.9*var(--u))]"
        quote="“Seconds are bound to attempt a reconciliation before the meeting takes place…”"
        quoteClassName="lg:top-[calc(593*var(--u))]"
        source={
          <>
            The Irish Code Duello, Clonmel, <Digits>1777</Digits>
          </>
        }
      />
      <div className={`relative isolate pb-10 lg:pb-20 ${DARK}`}>
        <ZineArt
          name="005-side-two"
          alt=""
          size={[132, 204]}
          className="absolute top-0 left-6 -z-20 hidden w-33! lg:block"
        />
        <div className="mx-[18px] max-w-[644px] md:mx-auto">
          <RoomLabel
            sign="005-sign-two"
            size={[48, 48]}
            className="px-[18px] lg:px-0"
          >
            <em>Room II · </em>Then friends
          </RoomLabel>
          <div
            className={`mt-4 px-[18px] pt-7 pb-8 lg:mt-6 lg:px-10 lg:pt-11 lg:pb-12 ${PAPER} ${TEXT}`}
          >
            <p className="mb-[18px] text-[length:calc(48*var(--px))] leading-[0.95] tracking-[-0.02em] whitespace-nowrap italic lg:mb-9 lg:text-[71.7px]">
              Even people <br />
              prepared to <br className="lg:hidden" />
              shoot <br className="max-lg:hidden" />
              each other <br className="lg:hidden" />
              sent <br className="max-lg:hidden" />
              their friends <br className="lg:hidden" />
              to talk.
            </p>
            <p>
              Talking directly often fails. Neither person can concede anything
              in front of the other without feeling they have lost. Each person
              picks a friend, the way each side in a duel picked a friend called
              a second, and with both people’s agreement the friends meet
              without them to negotiate. A friend can suggest a deal the person
              could never offer. Because the friend offered it, nobody can say
              either side lost. Whatever comes of it gets written down, with a
              date to check in.
            </p>
            <div>
              <h3 className={HEAD}>Friends bring power with them.</h3>
              <p>
                In most groups friends are how informal power works, and the
                person with more of them has the advantage. This room has
                written limits.
              </p>
            </div>
            <ol className="mt-1.5 mb-[13px] text-[20px] leading-[1.3] tracking-[-0.01em] lg:mb-2 lg:text-[25px] [&>li]:flex [&>li]:gap-4 [&>li]:border-t-2 [&>li]:border-current [&>li]:py-4 lg:[&>li]:gap-0">
              <li className="lg:pb-[18px]!">
                <span
                  aria-hidden="true"
                  className={`w-8 shrink-0 lg:w-[62px] ${COUNT}`}
                >
                  1
                </span>
                One friend for each side and no more
              </li>
              <li className={TO_RIGHT}>
                <span
                  aria-hidden="true"
                  className={`w-8 shrink-0 lg:w-[62px] ${COUNT}`}
                >
                  2
                </span>
                <span>
                  About two weeks, longer if someone is ill or away, then report
                  back or go to{" "}
                  <a href="#room-three" className={LINK}>
                    Room III
                  </a>
                </span>
              </li>
              <li className="border-b-2 lg:pb-[18px]!">
                <span
                  aria-hidden="true"
                  className={`w-8 shrink-0 lg:w-[62px] ${COUNT}`}
                >
                  3
                </span>
                Friends propose and the two people decide
              </li>
            </ol>
            <div>
              <h3 className={HEAD}>Choosing a friend.</h3>
              <p>
                Pick someone inside or outside the group who will tell you when
                you are wrong and whom the other person will accept. Skip anyone
                close to both of you. The group can keep a short list of members
                willing to do this for anyone who has nobody to ask.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>What the friends do.</h3>
              <p>
                Each friend sits with the person who sent them and asks what
                that person wants changed, what they regret and the least they
                would accept. The two friends then look for a deal that fits
                both answers and carry a proposal back, while keeping what they
                heard to themselves.
              </p>
            </div>
            <div>
              <h3 className={HEAD}>Another way.</h3>
              <p>
                If there is one person you both trust, meet with that person in
                the room instead of sending friends. Their job is to keep you
                both on the subject and take no side, which suits people who
                share a workplace and still have to work together tomorrow. If
                you two share the same friends, try this way first.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Room
        id="room-three"
        art="005-room-three"
        alt="Three chairs in a row before a square of four colors, under three arcs. Two chairs stand far apart below them with an arrow from each up to the three."
        heading={
          <>
            <em>Room III</em> <br />
            The <br />
            people <br />
            you named
          </>
        }
        headingClassName="text-[length:calc(74.1*var(--px))] leading-[0.96] tracking-[-0.03em] lg:top-[calc(64*var(--u))] lg:text-[length:calc(122.9*var(--u))]"
        quote="“Complaints… are required to be made in writing to the Directors…”"
        quoteClassName="lg:top-[calc(568*var(--u))]"
        source="George Jacob Holyoake, The History of the Rochdale Pioneers"
      />
      <div className="relative isolate border-8 border-[#435060] pt-9 pb-12 lg:border-24 lg:pt-16 lg:pb-[95px]">
        <ZineArt
          name="005-side-three"
          alt=""
          size={[132, 204]}
          className="absolute top-16 left-6 -z-20 hidden w-33! lg2:block"
        />
        <div className="mx-3.5 max-w-[662px] md:mx-auto">
          <RoomLabel
            sign="005-sign-three"
            size={[34, 48]}
            className="max-lg:gap-[18px]"
          >
            <em>Room III · </em>The people you named
          </RoomLabel>
          <div
            className={`mt-9 leading-[1.55] lg:text-[20px] [&_h3]:leading-[1.4] ${TEXT}`}
          >
            <p>
              The third room holds the people the group named ahead of time to
              hear conflicts, each for a set term the group can end early.
            </p>
            <p>
              A conflict reaches them when the first two rooms fail or one
              person will not take part. If someone refuses because they are
              afraid, nobody holds it against them. A member who is ill or away
              has not refused.
            </p>
            <p className={TO_LEFT}>
              <a href="#skip-ahead" className={LINK}>
                Conflicts that skip ahead
              </a>{" "}
              start here. In a money conflict, an account signer with no part in
              it reads the statements before anyone confronts anyone. The books
              stay open to every member. The named people decide what happens
              next and what members are told about the people involved. They
              still tell the group what changed, as explained under{" "}
              <a href="#either-way" className={LINK}>
                Either way
              </a>
              .
            </p>
            <div>
              <h3 className={HEAD}>When safety is at risk.</h3>
              <p>
                <Pen className="stroke-[3.8]">Nobody owes anyone</Pen> a direct
                conversation. The named people meet each of you separately and
                tell the one who spoke up before they contact the other. They
                hear both accounts and arrange for the two of you to work apart
                until they decide. If a court has ordered one of you to stay
                away, that order comes first. Carry no messages between the two.
                The one who spoke up keeps their shifts and roles. Nobody
                changes those shifts and roles until the named people have
                checked that it is not a punishment for speaking up.
              </p>
            </div>
          </div>
        </div>
        <div className="mx-3.5 mt-[47px] max-w-[1104px] border-t-2 border-current pt-6.5 lg:mx-16 lg:mt-[65px] lg2:mx-auto">
          <h2 className="text-[length:calc(50.7*var(--px))] leading-[0.96] tracking-[-0.03em] whitespace-nowrap lg:text-[length:calc(94.7*var(--px))]">
            Choose who <br className="lg:hidden" />
            hears it <br className="max-lg:hidden" />
            <em className="tracking-[-0.02em]">
              before <br className="lg:hidden" />
              you need them
            </em>
          </h2>
          <div className="mt-8 grid gap-x-18 gap-y-9 lg:mt-10 lg:grid-cols-2">
            <div className={TEXT}>
              <div>
                <h3 className={HEAD}>In a mutual aid group.</h3>
                <p>
                  At a meeting, name two or three people to hear conflicts for a
                  year. Choose members who do not decide anyone’s aid or legal
                  situation, and tell the group chat who they are. Say what the
                  named people can ask for, such as an apology, a shift change
                  or time away from a role.
                </p>
              </div>
              <p>
                The named people ask the person who raised the conflict what
                they need, hear the other person, then decide what is owed, if
                anything. If the named people think someone should leave the
                group, they take it to the members under the removal rule in{" "}
                <ZineLink number="001">
                  <Digits>001</Digits> Roles, Yes. Bosses, No
                </ZineLink>
                . A removed member can appeal to a later meeting, as that rule
                says. Anyone close to either side steps out of that conflict,
                and a neighboring group can lend someone if that leaves nobody.
              </p>
              <p>
                Tell the neighbors who come for food how to reach the named
                people too. Settle now whether outside help ever means the
                police, who can put a neighbor at risk. That choice is the
                group’s. Anyone in danger can still call whoever they choose.
                Never ask anyone to agree not to go to the police or a court.
                Some states require anyone who suspects child abuse to report it
                to child protection or the police, so check that law first.
              </p>
            </div>
            <div className={TEXT}>
              <div>
                <h3 className={HEAD}>In a worker co-op.</h3>
                <p>
                  Name the role in the Rule, give it to people who do not set
                  shifts or pay, and adopt the process as a policy. Say what
                  they can decide and what needs a member vote.
                </p>
              </div>
              <p>
                As an employer, the co-op should have written procedures for
                discipline and for complaints of harassment or discrimination,
                with more than one person to take them. Some states require a
                written harassment policy, New York among them, and a policy the
                co-op follows helps it if a worker sues. Once a co-op has
                fifteen employees, federal law bars punishing anyone for a
                discrimination complaint. Some federal protections and many
                state laws reach smaller co-ops, so check yours. Colorado’s
                covers a co-op with one employee. It makes the co-op keep
                discrimination complaints for at least five years, even spoken
                ones. Never punish anyone for talking with coworkers or a
                government agency about pay, safety or harassment.
              </p>
            </div>
          </div>
        </div>
        <div
          id="either-way"
          className={`mt-10 ml-3.5 max-w-[662px] pr-3.5 md:mx-auto md:pr-0 lg:mt-[53px] ${TO_RIGHT}`}
        >
          <h3 className={HEAD}>Either way.</h3>
          <p className="mt-0.5 text-[21px] leading-[1.46] lg:text-[23px]">
            Give members somewhere to appeal. In a safety conflict, send the
            appeal to two members who did not hear it the first time. If the
            appeal is against a removal, those two tell the next meeting what
            they found, and the members vote again. Write hearing notes as if a
            court might read them. The named people record each decision and its
            review date, then tell the group what changed without exposing
            whoever spoke up.
          </p>
        </div>
      </div>

      <div className={`pt-10 pb-11 lg:pt-20 lg:pb-18 ${DARK}`}>
        <ZineGrid>
          <h2 className="text-[length:calc(67.9*var(--px))] leading-[0.96] tracking-[-0.03em] lg:col-span-full lg:text-[length:calc(110.1*var(--px))]">
            <em className="tracking-[-0.02em]">After</em> <br />
            Expect to <br className="lg:hidden" />
            be back
          </h2>
          <p className={`mt-7 lg:col-span-8 lg:mt-11 ${QUOTE}`}>
            “the presence of the exit alternative can therefore tend to atrophy
            the development of the art of voice”
          </p>
          <p className={`mt-3.5 lg:col-span-full ${CAPTION}`}>
            Albert O. Hirschman, Exit, Voice, and Loyalty
          </p>
        </ZineGrid>
      </div>
      <ZineGrid className="pt-11 pb-10 lg:py-20">
        <div className={`lg:col-span-7 lg:col-start-6 ${TEXT}`}>
          <p>
            Suppose the rooms worked. There is an agreement on paper and the two
            people are back to stacking boxes or sharing a job site. Now the
            agreement needs the same upkeep as the books in{" "}
            <a href="#upkeep" className={LINK}>
              Conflict is upkeep
            </a>
            .
          </p>
          <div>
            <h3 className={HEAD}>Check in on the date.</h3>
            <p>
              Keep that date. Even if everything seems fine, ask what needs
              adjusting now that people live by the agreement.
            </p>
          </div>
          <div>
            <h3 className={HEAD}>Expect it to return.</h3>
            <p>
              The same disagreement will probably come back in a new form. When
              the agreement breaks, the two people start again in the first
              room, unless the conflict skipped ahead. Then it goes back to the
              named people.
            </p>
          </div>
          <div>
            <h3 className={HEAD}>Know when a conflict is managed.</h3>
            <p>
              The work gets done, both people still show up and new members do
              not inherit a feud that nobody can explain. The two do not have to
              like each other.
            </p>
          </div>
          <div>
            <h3 className={HEAD}>It is okay to keep some distance.</h3>
            <p>
              Separate shifts or committees are a fair fix. Sometimes leaving
              the group is too, but that should not fall to the person harmed.
            </p>
          </div>
          <div>
            <h3 className={HEAD}>Fix what the conflict showed you.</h3>
            <p>
              Because many fights between two people are about a gap the group
              never filled, like who decides what, bring up that gap at the next
              meeting and leave the quarrel out of it.
            </p>
          </div>
          <div id="exit-and-voice">
            <h3 className={HEAD}>Exit and voice.</h3>
            <p>
              Hirschman’s line above means that when leaving is easy, people
              stop speaking up. A volunteer group is easy to leave. A worker
              co-op is hard to leave. Leaving costs a member their job, and
              their money in the co-op comes back slowly on a schedule the
              bylaws set. A member who cannot afford to leave may stay quiet to
              keep the job. So voice fails at both ends, when leaving is too
              easy and when it costs too much.{" "}
              <ZineLink number="009">
                <Digits>009</Digits> The Price of Leaving
              </ZineLink>{" "}
              shows ways to lower that cost.
            </p>
          </div>
        </div>
      </ZineGrid>

      <div className="mx-auto grid max-w-[1280px] gap-x-12 gap-y-[62px] px-5 pb-14 lg:grid-cols-[662fr_442fr] lg:px-10 lg:pb-24 lg2:px-16">
        <section id="the-order">
          <p className="leading-[1.6] lg:leading-[31px]">
            <strong className="text-[22px] leading-[1.4] font-semibold">
              The order for the wall.
            </strong>{" "}
            Copy it onto a card.
          </p>
          <div className={`mt-2.5 p-2.5 lg:p-3.5 ${DARK}`}>
            <div className={`p-2.5 lg:w-[84%] lg:p-3.5 ${PAPER}`}>
              <p
                className={`w-[90%] px-[calc(20*var(--px))] pt-4 pb-5 text-[length:calc(38*var(--px))] lg:px-5 leading-none tracking-[-0.02em] whitespace-nowrap lg:w-[84%] lg:text-[length:calc(60*var(--px))] ${DARK}`}
              >
                <Digits>1</Digits>. Talk directly <br />
                first.
              </p>
              <p className="mt-4 px-1.5 text-[23px] leading-[1.18] tracking-[-0.015em] italic lg:text-[32px]">
                <Digits>2</Digits>. Each bring in a friend and let the two
                friends negotiate.
              </p>
              <p className="mx-1.5 mt-2 mb-1.5 flex lg:mb-1">
                <Blank className="min-h-9 w-full border-b-2" />
              </p>
            </div>
            <p className="mt-4 px-1.5 text-[19px] leading-[1.35] lg:text-[25px]">
              <Digits>3</Digits>. Take it to the people the group named when the
              first two rooms fail or someone will not take part. Safety, shared
              money and a conflict where one person has power over the other go
              straight to them.
            </p>
            <p className="mx-1.5 mt-2 mb-2.5 flex lg:mb-3">
              <Blank className="min-h-9 w-full border-b-2" />
            </p>
          </div>
          <p className="mt-3.5 text-[21px] leading-[1.3] lg:text-[24px]">
            <Digits>4</Digits>. Write down what you agree to and set a date to
            check in.
          </p>
          <p className="mt-3 text-[20px] leading-[1.3] font-semibold lg:text-[22px]">
            <Pen className="stroke-[4.7]">If someone is in danger now,</Pen>{" "}
            call for outside help first.
          </p>
          <p className="mt-2 flex">
            <Blank className="min-h-9 w-full border-b-2" />
          </p>
        </section>
        <section id="make-it-yours">
          <h2 className="text-[22px] leading-[1.4] font-semibold">
            Make it yours.
          </h2>
          <p>Settle these at the next meeting while nobody is in a conflict.</p>
          <ol className="mt-5 flex flex-col gap-4 text-[18px] leading-[1.35]">
            {QUESTIONS.map((question, index) => (
              <li key={question}>
                <span className="flex">
                  <span
                    aria-hidden="true"
                    className={`w-11 shrink-0 text-[40px] leading-none tracking-[-0.044em] italic ${DIGITS}`}
                  >
                    {index + 1}
                  </span>
                  <span className="flex min-h-10 items-center">{question}</span>
                </span>
                <span className="mt-1 ml-11 flex">
                  <Blank className="min-h-13 w-full border-b-2 bg-white/40" />
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5">
            Write the names from questions <Digits>1</Digits> and{" "}
            <Digits>2</Digits> on the card and pin it where the group meets.
          </p>
        </section>
      </div>

      <div className={`py-14 lg:py-24 ${DARK}`}>
        <ZineGrid className="text-[18px] leading-[27px]">
          <p className="text-[length:calc(35.1*var(--px))] leading-[1.04] tracking-[-0.03em] whitespace-nowrap lg:col-span-full lg:text-[length:calc(62.7*var(--px))]">
            A conflict belongs <br className="lg:hidden" />
            in the <br className="max-lg:hidden" />
            smallest room <br className="lg:hidden" />
            that can hold it. <br />
            <em className="tracking-[-0.02em]">
              Safety, shared money <br className="lg:hidden" />
              and <br className="max-lg:hidden" />
              power over the other <br className="lg:hidden" />
              person go <br className="max-lg:hidden" />
              straight to <br className="lg:hidden" />
              the people you named.
            </em>
          </p>
          <div className="mt-[35px] grid gap-x-6 gap-y-[35px] lg:col-span-full lg:mt-12 lg:grid-cols-2 lg:gap-y-12 [&_h3]:mb-1.5 [&_ul]:flex [&_ul]:list-none [&_ul]:flex-col [&_ul]:gap-1">
            <div>
              <h3 className={HEAD}>Call.</h3>
              <ul>
                <li>
                  National Domestic Violence Hotline,{" "}
                  <a href="tel:+18007997233" className={LINK}>
                    <Digits>1-800-799-7233</Digits>
                  </a>
                  , or text START to <Digits>88788</Digits>
                </li>
                <li>
                  <Digits>988</Digits> Suicide and Crisis Lifeline, call or text{" "}
                  <a href="tel:988" className={LINK}>
                    <Digits>988</Digits>
                  </a>
                </li>
                <li>
                  Who our group calls for outside help (decide in{" "}
                  <a href="#make-it-yours" className={LINK}>
                    Make it yours
                  </a>
                  )
                  <span className="mt-2 flex">
                    <Blank className="min-h-9 w-full border-b-2" />
                  </span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className={HEAD}>Read.</h3>
              <ul>
                <li>
                  Paulo Freire, Pedagogy of the Oppressed. <Digits>1970</Digits>
                  .
                </li>
                <li>
                  The Irish Code Duello, Clonmel. <Digits>1777</Digits>.
                </li>
                <li>
                  Elinor Ostrom, Governing the Commons. <Digits>1990</Digits>.
                </li>
                <li>
                  George Jacob Holyoake, The History of the Rochdale Pioneers.{" "}
                  <Digits>1893</Digits>.
                </li>
                <li>
                  Albert O. Hirschman, Exit, Voice, and Loyalty.{" "}
                  <Digits>1970</Digits>.
                </li>
              </ul>
            </div>
            <div>
              <h3 className={HEAD}>Sources.</h3>
              <ul>
                <li>
                  Laws checked in December <Digits>2026</Digits>. This is not
                  legal advice.
                </li>
                <li>
                  Child Welfare Information Gateway, Mandatory Reporting of
                  Child Abuse and Neglect, on states where anyone must report.
                </li>
              </ul>
            </div>
            <div>
              <AlsoInAnthology
                number="005"
                headingClassName={HEAD}
                numberClassName={`text-[0.91em] ${DIGITS}`}
              />
              <p className="mt-1">
                Write your Rule at{" "}
                <a href="https://communityrule.info" className={LINK}>
                  communityrule.info
                </a>
                .
              </p>
            </div>
            <div>
              <h3 className={HEAD}>Colophon.</h3>
              <ul>
                <li>
                  CommunityRule Anthology <Digits>005</Digits>
                </li>
                <li>The Smallest Room</li>
                <li>
                  By prefigure.coop. <Digits>2027</Digits>
                </li>
                <li>Set in Baskervville.</li>
                <li>
                  Free for anyone to copy, retype and translate. Licensed under
                  CC BY-SA <Digits>4</Digits>.<Digits>0</Digits>.
                </li>
              </ul>
            </div>
          </div>
        </ZineGrid>
      </div>
    </ZinePage>
  );
}
