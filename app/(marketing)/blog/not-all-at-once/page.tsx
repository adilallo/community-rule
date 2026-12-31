import type { ReactNode } from "react";
import { archivoBold } from "../../../fonts/archivo/archivoBold";
import { courierPrime } from "../../../fonts/courier-prime/courierPrime";
import { stixTwoTextMedium } from "../../../fonts/stix-two-text/stixTwoTextMedium";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import ClearPart from "../_components/ClearPart";
import PrintPart from "../_components/PrintPart";
import { TypedBlank, TypedBox } from "../_components/TypedField";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import LooseCards from "./_components/LooseCards";
import SixSteps from "./_components/SixSteps";
import { CAPTION, MONO, SANS, SOLID } from "./_components/styles";

export const metadata = zineMetadata("010");

const TITLE = "font-medium tracking-[-0.052em]";
const H2 = `text-[14cqw] leading-[0.86] md:text-[72px] lg:text-[8cqw] lg2:text-[104px] max-md:large-text:text-[9cqw] md:large-text:text-[44px] lg:large-text:text-[64px] ${TITLE}`;
const H3 = `text-[38px] leading-[0.94] font-medium tracking-[-0.042em] md:text-[52px] large-text:text-[28px] md:large-text:text-[36px]`;
const BAND = "bg-[#12110e] text-[#f8e45c]";
const TWO =
  "col-span-full grid gap-x-6 gap-y-3.5 lg:grid-cols-2 lg:gap-y-0 lg:large-text:grid-cols-1 lg:large-text:gap-y-3.5";
const NARROW = `${TWO} lg:[&>*]:max-w-[466px] lg:large-text:[&>*]:max-w-none`;
const WIDE = `${TWO} lg:text-[24px] lg:leading-[34px] [&>div>p+p]:indent-[1.5em]`;
const RING =
  "size-[18px] shrink-0 rounded-full border-2 border-current md:size-[22px]";
const HEAD = `text-[17px] leading-[26px] ${SANS}`;
const INDENT = "[&>p+p]:indent-[1.5em]";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

const STEPS = [
  "a one-page Rule",
  "bring a decision to the members",
  "rotate a role",
  "lower the pay ratio",
  "do the work ourselves",
  "open membership",
];

/** The part whose words stay in the browser until its Clear. */
const HOUR = "zine-010-hour";

const QUESTIONS = [
  "What has this group done together in the last year that it could not have done the year before?",
  "Which line in our Rule do we not keep? Say it out loud.",
  "Which item on the hold hard list are we missing?",
  "What one step could we take this season and undo if it breaks?",
  "Which step have we blocked more than once, and what would let us try it?",
  "Who holds the compass next season?",
];

const HOLD_LOOSELY = [
  {
    art: "010-loose-vote",
    size: [227, 260],
    left: 4,
    top: 0,
    tilt: -4,
    words: (
      <>
        Vote, consent <br />
        or consensus.
      </>
    ),
  },
  {
    art: "010-loose-coordinator",
    size: [232, 260],
    left: 56,
    top: 0,
    tilt: 4,
    words: "A coordinator.",
  },
  {
    art: "010-loose-dues",
    size: [234, 260],
    left: 4,
    top: 35,
    tilt: 4,
    words: "Dues.",
  },
  {
    art: "010-loose-meet",
    size: [215, 260],
    left: 56,
    top: 35,
    tilt: -3,
    words: "Meet weekly.",
  },
  {
    art: "010-loose-bank",
    size: [115, 260],
    left: 4,
    top: 69,
    tilt: 3,
    words: "Which bank.",
  },
  {
    art: "010-loose-incorporate",
    size: [270, 260],
    left: 56,
    top: 69,
    tilt: -4,
    words: "Incorporate.",
  },
] as const;

function RuleLine({
  number,
  children,
}: {
  number: number;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-[15px] md:gap-[27px] max-md:large-text:block">
      <span aria-hidden="true">{number}</span>
      {children}
    </li>
  );
}

export default function NotAllAtOnce() {
  return (
    <ZinePage
      number="010"
      className={`${stixTwoTextMedium.variable} ${archivoBold.variable} ${courierPrime.variable} font-[family-name:var(--font-stix)] text-[18px] leading-[26px] text-[#12110e] max-lg:text-pretty md:text-[20px] md:leading-[29px] [&_strong]:font-[family-name:var(--font-archivo)] [&_strong]:text-[16.5px] [&_strong]:font-bold md:[&_strong]:text-[18px] large-text:wrap-break-word large-text:[--spacing:4px]`}
    >
      <div className="relative [--u:calc(100cqw/1280)] max-lg:overflow-hidden max-md:h-[calc(159cqw+390px)] md:max-lg:pt-[52px] md:max-lg:pb-10 max-md:large-text:isolate max-md:large-text:h-auto max-md:large-text:pt-[calc(159cqw+12px)]">
        <ZineArt
          name="010-cover"
          alt="A round slice of a dandelion root seen under a microscope in 1682, ring inside ring. A red pen marks the center."
          size={[1280, 900]}
          phone={[390, 1010]}
          tablet={[768, 1120]}
          className="md:max-lg:absolute md:max-lg:top-0 md:max-lg:right-0 md:max-lg:w-[768px]! max-md:large-text:absolute max-md:large-text:top-0 max-md:large-text:-z-1 md:max-lg:large-text:opacity-50"
          first
        />
        <h1
          className={`max-md:absolute md:max-lg:relative md:max-lg:ml-8 lg:absolute text-[27.4cqw] leading-[0.79] whitespace-nowrap max-md:top-[22px] max-md:left-5 md:text-[23cqw] lg:top-[calc(52*var(--u))] lg:left-[calc(64*var(--u))] lg:text-[length:calc(216*var(--u))] max-md:large-text:text-[13.7cqw] md:large-text:text-[11.5cqw] lg:large-text:text-[length:calc(108*var(--u))] ${TITLE}`}
        >
          Not All <br />
          at Once
        </h1>
        <p className="max-md:absolute md:max-lg:relative md:max-lg:ml-8 lg:absolute text-[26px] leading-[1.11] max-md:top-[calc(159cqw+12px)] max-md:left-5 md:text-[32px] md:max-lg:mt-7 tracking-[-0.02em] whitespace-nowrap lg:top-[calc(496*var(--u))] lg:left-[calc(64*var(--u))] lg:text-[length:calc(32*var(--u))] max-lg:large-text:mr-5 max-lg:large-text:text-[20px] max-lg:large-text:whitespace-normal max-md:large-text:static max-md:large-text:ml-5 lg:large-text:text-[length:max(14px,calc(16*var(--u)))]">
          Build the world you
          <br />
          want inside the one you
          <br />
          have, one step a season.
        </p>
        <ZineArt
          name="010-means"
          alt="The words The means must match the ends in four black strips. A red pen strikes out the word must."
          size={[328, 192]}
          phone={[230, 148]}
          tablet="wide"
          className="max-w-[230px] max-md:absolute max-md:top-[calc(159cqw+112px)] max-md:left-3 md:max-w-[328px] md:max-lg:relative md:max-lg:mt-[22px] md:max-lg:ml-[18px] lg:absolute lg:top-[calc(662*var(--u))] lg:left-[calc(50*var(--u))] lg:max-w-[calc(328*var(--u))] max-md:large-text:static max-md:large-text:mt-5 max-md:large-text:ml-3"
          first
        />
        <div className="max-md:absolute md:max-lg:relative md:max-lg:ml-8 lg:absolute text-[18px] leading-[1.33] max-md:top-[calc(159cqw+276px)] max-md:left-5 md:text-[20px] md:leading-[1.25] md:max-lg:mt-[22px] whitespace-nowrap lg:top-[calc(56*var(--u))] lg:left-[calc(986*var(--u))] lg:text-[length:calc(20*var(--u))] large-text:whitespace-normal max-lg:large-text:mr-5 max-md:large-text:static max-md:large-text:mt-5 max-md:large-text:mb-8 max-md:large-text:ml-5 lg:large-text:static lg:large-text:mx-[calc(64*var(--u))] lg:large-text:my-8">
          <p>
            A zine about pacing, <br className="max-md:hidden" />
            with a <br className="md:hidden" />
            letter to <br className="max-md:hidden" />
            anyone in a hurry
          </p>
          <p
            className={`mt-2.5 text-[15px] md:mt-7 md:text-[16px] md:leading-[1.31] lg:mt-[calc(11*var(--u))] lg:text-[length:calc(16*var(--u))] ${SANS}`}
          >
            By prefigure.coop <br />
            CommunityRule <br className="max-md:hidden" />
            Anthology 010
          </p>
        </div>
      </div>

      <div className={`py-18 md:py-22 lg:py-32 ${BAND}`}>
        <ZineGrid className="md:max-lg:grid-cols-12 md:max-lg:gap-x-6">
          <p
            className={`-ml-1 text-[61cqw] leading-[0.72] md:-ml-2.5 md:text-[39cqw] md:max-lg:col-span-7 md:max-lg:pb-5 lg:col-span-8 lg:text-[36cqw] lg2:text-[500px] max-md:large-text:text-[30cqw] md:large-text:text-[19cqw] lg:large-text:text-[18cqw] lg2:large-text:text-[250px] ${TITLE}`}
          >
            NO
          </p>
          <ul className="mt-[46px] border-t border-current text-[38px] leading-[64px] font-medium tracking-[-0.042em] md:text-[26px] md:leading-[60px] md:max-lg:col-span-4 md:max-lg:col-start-9 md:max-lg:mt-0 md:max-lg:self-end lg:col-span-4 lg:mt-31 lg:text-[32px] lg:leading-[84px] lg2:text-[42px] large-text:text-[20px] large-text:leading-[1.2] large-text:*:py-3 md:max-lg:large-text:col-span-full md:max-lg:large-text:mt-6">
            {["No structure.", "No roles.", "No money."].map((no) => (
              <li
                key={no}
                className="flex items-center gap-3.5 border-b border-current lg:gap-5"
              >
                <span aria-hidden="true" className={RING} />
                {no}
              </li>
            ))}
          </ul>
          <h2 className={`col-span-full mt-[87px] md:mt-22 ${H2}`}>
            How flat <br />
            groups die
          </h2>
          <div className={`mt-7 md:mt-11 ${NARROW}`}>
            <p>
              The means must match the ends. New groups hear that early on. If
              we want a world without rules we cannot have structure, and if we
              want one without bosses we cannot have roles. If we want a world
              without money we cannot do bookkeeping, not even for the snacks.
            </p>
            <p>Good groups break apart trying to live that way.</p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
        <h2 className={`lg:col-span-full ${H2}`}>
          Trust sets <br />
          the pace
        </h2>
        <div className={`mt-7 md:mt-11 ${NARROW}`}>
          <p>
            A group can build only as much of its world as its members trust
            each other to carry, and that kind of trust takes months to grow.
            Prefiguration, building the new world now, takes practice. A group
            learns to be horizontal, run by its members with nobody on top. It
            learns the way a person learns a trade. It does what it can today
            and a little more next month.
          </p>
          <p>
            Carl Boggs gave the word prefigurative its political meaning in
            1977. He was looking back at the councils and communes of the early
            twentieth century and at the New Left of his time. He was describing
            what groups did. Some groups now use the word as a test. Every
            proposal is held up against the finished world and falls short, so
            nothing gets built.
          </p>
        </div>
        <figure className="mt-14 lg:col-span-full">
          <ZineArt
            name="010-seeds-in-soil"
            alt="An engraving of seeds in soil. Each one is a little further along, from a buried seed to a seedling with two open leaves."
            size={[1152, 969]}
            phone={[350, 294.4]}
            tablet="wide"
          />
          <figcaption className={`mt-3 ${CAPTION}`}>fig. 1</figcaption>
        </figure>
      </ZineGrid>
      <figure className="mt-3.5 md:mt-[27px] lg:mt-[26px]">
        <ZineArt
          name="010-crack"
          alt="An engraving of a small plant growing along a crack in a rock and pushing its seeds back into the crack."
          size={[1280, 691]}
          phone={[390, 398]}
          tablet={[768, 414.6]}
          small={[320, 326.6]}
        />
        <ZineGrid className="relative -mt-1.5 lg:-mt-[18px] large-text:mt-2">
          <figcaption className={`lg:col-span-full ${CAPTION}`}>
            fig. 2
          </figcaption>
        </ZineGrid>
      </figure>
      <ZineGrid className="mt-10">
        <div className="grid gap-4 text-[23px] leading-[30px] tracking-[-0.014em] lg:col-span-full lg:grid-cols-3 lg:gap-6 lg:text-[28px] lg:leading-[35px] lg:large-text:grid-cols-1 [&_strong]:text-[0.84em]! [&>p]:border-t [&>p]:border-current [&>p]:pt-3 lg:[&>p]:pt-4">
          <p>
            <strong>Rupture.</strong> Seize the government and replace it.
          </p>
          <p>
            <strong>Symbiosis.</strong> Work inside the system, win seats and
            pass laws.
          </p>
          <p>
            <strong>Interstices.</strong> Build in the gaps until what grows
            there bears weight.
          </p>
        </div>
        <div className={`mt-7 md:mt-11 ${NARROW}`}>
          <p>
            In Envisioning Real Utopias, Erik Olin Wright named three ways
            people have tried to change how a society is run. The interstitial
            way suits a small group best because it needs no army and no
            majority. It builds in the gaps the system does not reach or does
            not watch, until what grows there can carry weight. At that point
            the government often pushes back. What the FBI did about the
            Panthers’ free breakfasts is in{" "}
            <ZineLink number="009">009 The Price of Leaving</ZineLink>.
          </p>
          <p>
            Kevin Carson has made the interstitial way a program. In Exodus he
            argues that the institutions of capital and government are already
            weakening. They survive on subsidy and carry more overhead than they
            can pay for, while the tools for making things keep getting cheaper
            and smaller. The platforms in{" "}
            <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink> look
            stronger every year, so he may be wrong about the timing. If so, the
            wait is longer. Build a group that can still be meeting in ten
            years.
          </p>
        </div>
        <ZineArt
          name="010-seedling"
          alt="An engraving of one seedling."
          size={[334, 214.3]}
          phone={[300, 214.3]}
          tablet="wide"
          className="mt-9 w-[300px]! md:w-[334px]! lg:col-span-6 lg:col-start-7"
        />
        <div className={`mt-18 md:mt-22 lg:col-span-5 lg:mt-32 ${INDENT}`}>
          <h2 className={H3}>A strategy of time</h2>
          <p className="mt-[22px]">
            Gaps are small. A gap might be a church basement on Tuesdays with
            twelve people and a shared spreadsheet.
          </p>
          <p>
            A group bets that what it builds will outlast what it is building
            against. Every rule a group adopts and cannot keep works against
            that bet, because it burns hours and goodwill that were meant for
            the work.
          </p>
          <dl className={`mt-9 text-[18px] leading-[23px] ${MONO}`}>
            {[
              ["1844", "Rochdale. A store, a ledger and a treasurer."],
              ["1943", "Mondragon. A technical school."],
              ["1956", "The first co-op, thirteen years on."],
            ].map(([year, event]) => (
              <div
                key={year}
                className="flex items-center gap-x-[29px] border-t border-current py-[11px] md:gap-x-[53px] large-text:block"
              >
                <dt className="w-[75px] shrink-0 font-[family-name:var(--font-stix)] text-[40px] leading-[46px] font-medium tracking-[-0.042em] md:w-[97px] md:text-[52px] large-text:w-auto">
                  {year}
                </dt>
                <dd>{event}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          className={`mt-14 md:mt-3.5 lg:col-span-5 lg:col-start-7 lg:mt-32 ${INDENT}`}
        >
          <h2 className={H3}>The slow way</h2>
          <p className="mt-[22px]">
            In 1844 the Rochdale Pioneers opened a store that sold flour and
            butter at honest weight and split the surplus among members by what
            each had bought. The store was the gap they built in, and it was a
            business too, with a treasurer, a ledger and rules for both. Co-ops
            still work by principles drawn from the Pioneers’ rules, more than a
            hundred and eighty years later.
          </p>
          <p>
            Mondragon started with a school. A technical school opened in a
            Basque town in 1943, and the first co-op came thirteen years later,
            started by five of its former students.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="pt-18 md:pt-22 md:max-lg:grid-cols-[min(340px,calc(48.4cqw-32px))_minmax(0,1fr)] md:max-lg:gap-x-6 lg:pt-32">
        <h2
          className={`col-span-full text-[15.6cqw] leading-[0.98] md:text-[15cqw] lg:text-[length:calc(164*var(--px))] max-lg:large-text:text-[9cqw] lg:large-text:text-[length:calc(100*var(--px))] ${TITLE}`}
        >
          The perfect <br />
          eats the good
        </h2>
        <ZineArt
          name="010-strangler-fig"
          alt="An engraving of a fig wrapped around the trunk of another tree. Twelve paper labels climb the trunk, from draft principles to process version five."
          size={[660, 1008.6]}
          phone={[390, 645]}
          tablet={[384, 900]}
          small={[320, 529]}
          className="-mx-5 mt-14 w-auto! max-[375px]:h-[560px] md:max-lg:row-start-2 md:max-lg:mr-0 md:max-lg:-ml-8 md:max-lg:w-[calc(100%+44px)]! lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:-mb-32 lg:-ml-10 lg:max-w-[calc(660*var(--px))] lg2:-ml-16"
        />
        <div className="relative -mt-[70px] flex flex-col max-[375px]:mt-3.5 max-md:large-text:mt-3.5 md:mt-14 md:max-lg:col-start-2 md:max-lg:row-start-2 md:max-lg:text-[18px] md:max-lg:leading-[26px] lg:col-span-5 lg:col-start-7 lg:row-start-2 lg:text-[24px] lg:leading-[35px] [&>p~p~p]:indent-[1.5em]">
          <p className={`max-md:mb-[18px] md:order-last md:mt-auto ${CAPTION}`}>
            fig. 3
          </p>
          <p>
            Many groups go this way. They form around a need such as food,
            rides, rent or a bail fund, and in the first weeks they work because
            the need sets the agenda. Then the finished world becomes the
            rulebook, and from then on such a group governs itself as if it were
            already the society it hopes for.
          </p>
          <p>
            It decides everything by full consensus. One objection stops
            anything. It refuses roles as hierarchy, dues as coercion and
            membership as a border. It drops written agreements next. They look
            like the law. With no roles the work falls to whoever has free
            evenings, which is the pattern traced in{" "}
            <ZineLink number="007">007 How Chaos Concentrates Control</ZineLink>
            .
          </p>
          <p>
            Every meeting takes three hours and decides nothing, and the members
            who work nights, care for someone or live with an illness are the
            first to stop coming. A year later such a group is four people with
            a very good process and no food.
          </p>
        </div>
      </ZineGrid>

      <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
        <h2 className={`leading-[0.94]! lg:col-span-full ${H2}`}>
          We may not live <br />
          to see it
        </h2>
        <div className={`mt-7 md:mt-11 ${WIDE}`}>
          <div>
            <p>
              No group can behave today as if the finished world had already
              arrived. Most of the people who built the{" "}
              <span className="whitespace-nowrap">co-ops</span> and unions we
              inherited did not live to see the world they wanted, and they
              built for people they would never meet.
            </p>
            <p>
              So measure the work by what lasts. Is the group still here after
              the people who started it are gone? Is it still teaching people
              how to run things together?
            </p>
          </div>
          <p>
            A failed group costs its town something. The neighbors it fed go
            hungry, and whoever it was organizing against gets a quiet year.
            People who were learning to run meetings learn that meetings do not
            work, and the next organizer in that town starts from a worse place
            than the last one did.
          </p>
        </div>
        <div className="mt-16 lg:col-span-full">
          <p className={CAPTION}>The scorecard.</p>
          <ul className="mt-3 border-b border-current text-[26px] leading-[30px] font-medium tracking-[-0.042em] md:text-[28px] md:leading-9 lg:text-[44px] lg:leading-[52px]">
            {[
              "Still here after the people who started it are gone?",
              "Still teaching people to run things?",
            ].map((question) => (
              <li
                key={question}
                className="flex items-center gap-3.5 border-t border-current py-3 lg:gap-[22px]"
              >
                <span aria-hidden="true" className={RING} />
                {question}
              </li>
            ))}
          </ul>
        </div>
      </ZineGrid>
      <figure className="mt-9 md:mt-8 lg:mt-6">
        <ZineArt
          name="010-sapling"
          alt="An engraving of a larch whose root has lifted a boulder."
          size={[1280, 1038]}
          phone={[390, 316.3]}
          tablet={[768, 622.8]}
          small={[320, 259.5]}
        />
        <ZineGrid className="relative md:-mt-2 lg:-mt-[21px] large-text:mt-2">
          <figcaption className={`lg:col-span-full ${CAPTION}`}>
            fig. 4
          </figcaption>
        </ZineGrid>
      </figure>

      <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
        <h2 className={`lg:col-span-full ${H2}`}>
          Fit the Rule <br />
          to the group
        </h2>
        <div className={`mt-7 md:mt-11 ${WIDE}`}>
          <div>
            <p>
              A group needs enough structure to do the work, written down and no
              more than it can keep. How much that is depends on how long the
              members have been together, what they have already trusted each
              other with and which habits they came in with.
            </p>
            <p>
              Keep the first Rule short. It says who can join, who decides what,
              how to recall whoever holds a role and where the records live. It
              puts two people on each key and says where a conflict goes first.
              All of that fits on a page, so write it and start.
            </p>
          </div>
          <p>
            The other nine zines in this box offer a binder, a decision log, an
            access map, intake dates and open books. No small group keeps all of
            that at once, and one that tries will burn out the way{" "}
            <ZineLink number="006">006 Nobody Is the Group</ZineLink> describes.
            Start with the Rule, a second holder on the bank account, a member
            list you hold yourselves and two or three members named to hear
            conflicts. Add one more piece each season.
          </p>
        </div>
        <figure className="mt-16 lg:col-span-full">
          <div
            className={`border border-current text-[18px] leading-[26px] md:text-[21px] md:leading-[30px] max-md:large-text:text-[16px] [&_strong]:font-[family-name:inherit]! [&_strong]:text-[1em]! ${MONO}`}
          >
            <h3 className="border-b border-current px-4 py-[15px] font-bold md:px-8 md:py-[18px]">
              A sample Rule. One page. Revised every three months.
            </h3>
            <ol className="flex flex-col gap-[18px] px-4 pt-[21px] pb-7 md:px-8 md:pt-[34px] md:pb-10">
              <RuleLine number={1}>
                <p>
                  <strong>Who can join.</strong> Anyone who has come for three
                  months, to work or to eat
                </p>
              </RuleLine>
              <RuleLine number={2}>
                <div className="lg:flex lg:min-h-[98px] lg:large-text:block">
                  <p className="lg:max-w-[612px] lg:shrink-0 lg:large-text:max-w-none">
                    The coordinator, elected each spring and recallable by a
                    majority at any meeting, decides spending under $200 and
                    posts each receipt
                  </p>
                  <p className="mt-3 border-l-3 border-[#ee3f27] py-[5px] pl-[17px] text-[24px] leading-[29px] font-bold text-[#ee3f27] italic max-md:large-text:text-[16px] lg:relative lg:mt-0 lg:border-0 lg:py-0 lg:pl-[39px] lg:large-text:mt-3 lg:large-text:border-l-3 lg:large-text:pl-[17px]">
                    <svg
                      viewBox="0 0 19.4 99"
                      aria-hidden="true"
                      className="absolute -top-0.5 left-0 hidden h-[99px] w-[19.4px] fill-current lg:block lg:large-text:hidden"
                    >
                      <path d="M18.2 0L16.6 1L14.7 2.3L12.4 4L10 6L7.8 8.3L6.2 10.9L4.9 13.9L4.4 15.9L4.5 18.1L4.7 20.4L4.8 22.9L5.4 25.4L6.1 27.9L6.5 30.4L7.1 32.8L7.8 35L8 37L8.1 38.9L8.2 40.3L7 43L5.1 44.4L3.1 45.8L1 47.3L0 49.6L1.4 51.6L3.7 52.8L5.8 54.2L7.5 56L8.7 58.7V60.2L8.3 62L8.1 64.1L7.7 66.4L6.8 68.7L6.2 71.2L5.8 73.8L5.1 76.3L4.6 78.7L4.7 81L4.6 83.1L4.9 85.2L6.3 88L8.2 90.7L10.3 93L12.8 94.9L15.2 96.5L17 98L18.3 99L19.3 98.5L18.1 97.4L16.5 95.8L14.7 94L12.5 92L11 89.7L9.5 87.3L8.5 84.7L8.6 83.1L8.5 81.1L8.7 78.9L9.2 76.6L9.3 74.1L9.9 71.6L10.3 69.2L10.4 66.7L11 64.3L11.1 62.2V58.4L9.6 55.3L7.4 53.2L5.2 51.7L3.6 50.7V49.6L4.2 48.8L5.6 47.7L8.1 46.3L10.3 44L11.5 40.8L11.7 38.9L11.4 37L11.2 34.7L11 32.4L10.4 30L10.2 27.4L9.7 24.9L9.2 22.5L9.1 20.1L8.6 18L8.5 16.1L8.9 14.5L9.5 11.9L11.1 9.5L13.1 7.4L15 5.4L17 3.6L18.5 1.9L19.4 0.6Z" />
                    </svg>
                    Lower the limit to $100 and name a treasurer beside the
                    coordinator by spring
                  </p>
                </div>
              </RuleLine>
              <RuleLine number={3}>
                <p>Two people hold every key</p>
              </RuleLine>
              <RuleLine number={4}>
                <p>
                  The books and minutes live in the binder in the kitchen, open
                  to all
                </p>
              </RuleLine>
              <RuleLine number={5}>
                <p>
                  In a conflict the two people talk first. Anything about
                  safety, shared money or power over the other person goes
                  straight to the members named to hear conflicts
                </p>
              </RuleLine>
            </ol>
          </div>
          <figcaption className={`mt-3 ${CAPTION}`}>fig. 5</figcaption>
        </figure>
      </ZineGrid>

      <ZineArt
        name="010-houseleeks"
        alt="An engraving of houseleeks growing on a rock ledge with a snail and a butterfly."
        size={[922, 699]}
        phone={[362, 274.4]}
        tablet="wide"
        className="mt-18 ml-auto w-[calc(100cqw-28px)]! md:mt-22 md:w-[80cqw]! lg:mt-32 lg:w-[72cqw]!"
      />
      <ZineGrid className="mt-5">
        <h2 className={`lg:col-span-full ${H2}`}>
          One step <br className="md:hidden" />a season
        </h2>
        <div className={`mt-7 md:mt-11 ${WIDE}`}>
          <p>
            Hold a season meeting every three months and ask what this group has
            done together that it could not have done a year ago. Each answer
            shows the group can carry more, so take one more step on the stair
            in fig. 6. If nobody can name one, wait a season.
          </p>
          <p>
            The steps are small. Take one kind of decision the coordinator makes
            alone and bring it to the members. Rotate a role that has sat with
            one person. In a co-op lower the pay ratio. Take on work the group
            was paying someone else to do. Most can be undone if they break.
            Opening membership cannot be undone without shutting people out, so
            take more time and make sure every member has a say.
          </p>
        </div>
      </ZineGrid>
      <SixSteps
        id="six-steps"
        alt="A black stair of six steps. It climbs from a one-page Rule to open membership, one step for each season."
        steps={STEPS}
        labels={{
          own: "Our next step",
          add: "Add",
          wait: "Wait a season",
          back: "Take it back",
          season: "Season",
          check: "Check it on",
          full: "Not all at once",
          print: "Print",
          clear: "Clear",
        }}
      >
        fig. 6
      </SixSteps>

      <div className="relative">
        <ZineArt
          name="010-leaves"
          alt=""
          size={[480, 560]}
          tablet={[288, 488]}
          className="absolute top-[79px] left-[56.25cqw] max-w-[37.5cqw] max-md:hidden lg:top-[calc(100*var(--px))] large-text:hidden"
        />
        <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
          <h2
            className={`-ml-1 text-[33cqw] leading-[0.78] md:-ml-2 md:text-[22cqw] lg:col-span-full lg:text-[length:calc(248*var(--px))] max-md:large-text:text-[16cqw] md:large-text:text-[11cqw] lg:large-text:text-[length:calc(124*var(--px))] ${TITLE}`}
          >
            Fit <br />
            beats <br />
            purity
          </h2>
          <div className={`mt-[71px] gap-y-18! ${WIDE}`}>
            <p>
              Elinor Ostrom spent decades studying commons that lasted for
              centuries and commons that failed. In the ones that lasted, the
              rules fit the place, and the people who used the commons could
              change those rules when the place changed. They enforced the rules
              on each other. Penalties started small.
            </p>
            <p>
              Nathan Schneider’s Governable Spaces looks at the people instead
              of the rules. Few of us practice governing ourselves at work or
              online, because bosses run our workplaces and platform admins
              nobody voted for run our online groups. People who have never
              governed a group together will not handle every decision well on
              day one, which is what the groups in The perfect eats the good
              asked of them. They need groups small enough to practice in, with
              stakes low enough that most mistakes cost no more than an evening.
            </p>
          </div>
        </ZineGrid>
        <ZineArt
          name="010-branch"
          alt="An engraving of silky seeds drifting off a branch."
          size={[1280, 508.3]}
          phone={[390, 254]}
          tablet="wide"
          className="mt-14 max-[375px]:overflow-hidden max-[375px]:[&_img]:w-[390px] max-[375px]:[&_img]:max-w-none"
        />
      </div>

      <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
        <h2 className={`lg:col-span-full ${H2}`}>
          What to hold <br className="md:hidden" />
          hard <br className="max-md:hidden" />
          and <br className="md:hidden" />
          what to hold <br className="md:hidden" />
          loosely
        </h2>
        <ul
          aria-label="Hold hard"
          className={`mt-14 flex flex-col gap-1 text-[length:min(25px,6.4cqw)] leading-[48px] tracking-[-0.01em] md:text-[34px] md:leading-[62px] lg:col-span-6 lg:text-[27px] lg2:text-[34px] large-text:leading-[1.3] large-text:*:py-2 lg:large-text:col-span-full ${SANS} [&>li]:bg-[#12110e] [&>li]:px-3.5 [&>li]:text-[#f8e45c] md:[&>li]:px-5`}
        >
          <li>See the money.</li>
          <li>See the decisions.</li>
          <li>No key alone.</li>
          <li>Recall any role.</li>
          <li>Name who hears conflicts.</li>
          <li>Leave any day.</li>
        </ul>
        <LooseCards
          label="Hold loosely"
          cards={HOLD_LOOSELY}
          className="mt-[30px] md:mt-12 lg:col-span-6 lg:large-text:col-span-full"
        />
        <div className={`mt-[46px] md:mt-11 ${WIDE}`}>
          <div>
            <p>
              Much of a Rule can start small and grow, but a few parts cannot,
              and a horizontal group needs them from its first week.
            </p>
            <p>
              <strong>Hold hard.</strong> Anyone can see the money and the
              decisions. Nobody holds a key alone. Members can recall any role.
              Two or three members are named to hear conflicts. Anyone can
              leave, and a co-op member gets back their money in the co-op on a
              schedule the bylaws set in advance.
            </p>
          </div>
          <div>
            <p>
              <strong>Hold loosely.</strong> A group can choose voting, consent
              or consensus, have a coordinator or not and charge dues or not. It
              picks its own meeting night and bank. It can decide about
              incorporating once it learns whether its state’s law leaves
              members liable for the group’s debts. Pick what fits this year.
              Write down the month the members will look at it again.
            </p>
            <p>
              A line the group cannot keep does damage, even a loose one. If a
              Rule calls for full consensus and thirty members cannot reach it,
              the decisions move to a side chat, and the Rule becomes a lie
              everyone politely keeps up.
            </p>
            <p>
              Write the next step in the margin beside the line it changes, as
              the sample Rule in fig. 5 does.
            </p>
          </div>
        </div>
      </ZineGrid>

      <div
        className={`mt-18 py-18 md:mt-22 md:py-22 lg:mt-32 lg:py-32 ${BAND}`}
      >
        <ZineGrid>
          <h2
            className={`text-[21.4cqw] leading-[0.8] md:text-[16cqw] lg:col-span-full lg:text-[length:calc(206*var(--px))] max-lg:large-text:text-[10cqw] lg:large-text:text-[length:calc(103*var(--px))] ${TITLE}`}
          >
            To anyone <br />
            in a hurry
          </h2>
          <div
            className={`mt-16 max-w-[320px] text-[22px] leading-[30px] tracking-[-0.01em] sm:max-w-none lg:col-span-11 md:text-[31px] md:leading-[41px] [&_strong]:text-[18px]! md:[&_strong]:text-[24px]! ${INDENT}`}
          >
            <p>
              This page is for anyone who wants the finished world now. You have
              the ends right and the timing wrong.
            </p>
            <p>
              You arrived with the finished picture in your head and a group in
              front of you that is not it. Most organizers start there. The
              hurry makes sense when people are hungry this week, so feed them
              and use the next year to move the group toward the picture.
              Testing the group against it splits members into those who pass
              and those who fail, and the ones who fail stop coming.
            </p>
            <p>
              Each person who runs a meeting for the first time learns to run
              things without a boss. So do two people who argue and both stay in
              the group.
            </p>
            <p>
              <strong>Watch for the signs in yourself.</strong> They show up in
              anyone who cares about the ends and is tired of waiting. You call
              ordinary jobs hierarchy. You feel relief when a compromise fails
              and the meeting ends with nothing decided. You think the group
              would be better off without certain people, and they turn out to
              be the ones doing the most work.
            </p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className="pt-18 md:pt-22 lg:pt-32">
        <h2
          className={`text-[length:min(164px,21cqw)] leading-[0.82] lg:col-span-8 lg:text-[length:calc(164*var(--px))] max-lg:large-text:text-[length:min(82px,11.5cqw)] lg:large-text:text-[length:calc(90*var(--px))] ${TITLE}`}
        >
          Be the <br />
          compass
        </h2>
        <ZineArt
          name="010-brake"
          alt="Be the brake, crossed out in red pen."
          size={[392, 128]}
          phone={[316, 128]}
          small={[296, 128]}
          className="mt-8 -ml-2 max-w-[296px] min-[375px]:max-w-[316px] lg:col-span-4 lg:-mt-1 lg:-ml-3 lg:w-[calc(392*var(--px))]! lg:max-w-none"
        />
        <div className={`mt-9 md:mt-[53px] lg:mt-11 ${WIDE}`}>
          <p>
            The group needs someone to hold the compass, and for a season the
            members can give it to you. The job is to propose the next step when
            the group gets comfortable. The members decide it, and they can take
            the compass back at any meeting. When the season meeting comes, ask
            what the group can carry now, then hand the compass to someone else
            for the next season.
          </p>
          <p>
            One objection can stop every step, and anyone in a hurry can end up
            being the one who makes it. The exodus Carson argues for in
            Interstitial needs these small steps. People leaving the old
            institutions need a place to walk to, and that takes a kitchen and a
            working set of books. A pure Rule will not feed anyone this winter.
            Your group might, if it is still there.
          </p>
        </div>
      </ZineGrid>
      <ZineArt
        name="010-bridge"
        alt="An engraving of a footbridge made of living fig roots over a stream. Two people are crossing it."
        size={[1280, 1030.4]}
        phone={[390, 314]}
        tablet="wide"
        className="mt-[50px] md:mt-11 lg:mt-9"
      />

      <ZineGrid id="the-hour" className="pt-[62px] md:pt-[68px] lg:pt-24">
        <h2
          className={`-ml-1 text-[24.5cqw] leading-[0.8] md:-ml-2.5 md:text-[22cqw] lg:col-span-full lg:text-[length:calc(248*var(--px))] max-lg:large-text:text-[13cqw] lg:large-text:text-[length:calc(124*var(--px))] ${TITLE}`}
        >
          The hour
        </h2>
        <p className="mt-9 text-[23px] leading-[29px] tracking-[-0.013em] md:text-[30px] md:leading-[38px] lg:col-span-full">
          Open the Rule on the table and give it an hour.
        </p>
        <ol className="mt-[34px] flex flex-col gap-[34px] text-[20px] leading-[27px] md:text-[24px] md:leading-[31px] lg:col-span-full">
          {QUESTIONS.map((question, index) => (
            <li
              key={question}
              className="flex print:break-inside-avoid print:pt-2"
            >
              <span
                aria-hidden="true"
                className="w-9 shrink-0 text-[32px] leading-7 font-medium tracking-[-0.042em] md:w-16 md:text-[46px] md:leading-8 large-text:w-auto large-text:pr-3"
              >
                {index + 1}.
              </span>
              <label htmlFor={`question-${index + 1}`} className="min-w-0 grow">
                {question}
                <TypedBox
                  part={HOUR}
                  name={`question-${index + 1}`}
                  id={`question-${index + 1}`}
                  className="min-h-[82px] border-b-[1.5px] border-current"
                  textClassName="leading-10"
                />
              </label>
            </li>
          ))}
        </ol>
        <div
          className={`mt-16 flex flex-col gap-5 md:mt-12 md:gap-4 lg:col-span-full ${SANS} text-[19px] leading-[26px]`}
        >
          {["Our next step", "Check it on", "Ask these again on"].map(
            (label) => (
              <label
                key={label}
                className="grid gap-y-1 md:grid-cols-[230px_minmax(0,1fr)] md:items-end md:gap-x-6 md:large-text:grid-cols-1"
              >
                {label}
                <TypedBlank
                  part={HOUR}
                  name={label}
                  label={label}
                  className="h-10 w-full px-0! large-text:h-auto"
                />
              </label>
            ),
          )}
        </div>
        <div className="mt-5 flex gap-3 lg:col-span-full">
          <PrintPart target="the-hour" className={SOLID}>
            Print
          </PrintPart>
          <ClearPart part={HOUR} target="the-hour" className={SOLID}>
            Clear
          </ClearPart>
        </div>
      </ZineGrid>

      <ZineGrid className="pt-18 pb-18 md:pt-22 md:pb-22 lg:pt-32 lg:pb-32">
        <p className="max-w-[314px] text-[26px] leading-[31px] tracking-[-0.02em] md:max-w-none md:text-[38px] md:leading-[44px] lg:col-span-11">
          Write the step in the margin of the Rule with the check date
          underneath. Then take the step together. If it breaks, undo it at the
          check and write down what went wrong, so the next try starts from what
          the group learned.
        </p>
        <ZineArt
          name="010-oak"
          alt="An engraving of a very old oak with a cow standing under it."
          size={[956, 1050]}
          phone={[378, 415.2]}
          tablet={[582.7, 640]}
          small={[308, 338.3]}
          className="-mx-3.5 mt-6 w-auto! md:max-lg:mx-[calc((100%+24px)/12)] lg:col-span-10 lg:col-start-2 lg:mx-0"
        />
        <p className={`mt-18 md:mt-22 lg:col-span-full lg:mt-32 ${H2}`}>
          Trust sets <br className="md:hidden" />
          the pace
        </p>
        <div className="mt-12 grid gap-x-6 gap-y-8 text-[17px] leading-[25px] md:text-[18px] md:leading-[26px] lg:col-span-full lg:grid-cols-3 large-text:grid-cols-1 max-md:large-text:text-[16px] [&_h3]:mb-1 [&_ul]:list-none">
          <div className="flex flex-col gap-8">
            <div>
              <h3 className={HEAD}>Read.</h3>
              <ul>
                <li>
                  Carl Boggs, Marxism, Prefigurative Communism, and the Problem
                  of Workers’ Control. 1977.
                </li>
                <li>Erik Olin Wright, Envisioning Real Utopias. 2010.</li>
                <li>Kevin Carson, Exodus. 2021.</li>
                <li>Elinor Ostrom, Governing the Commons. 1990.</li>
                <li>Nathan Schneider, Governable Spaces. 2024.</li>
              </ul>
            </div>
            <div>
              <h3 className={HEAD}>Sources.</h3>
              <p>Laws checked in December 2026. This is not legal advice.</p>
            </div>
          </div>
          <div>
            <AlsoInAnthology number="010" headingClassName={HEAD} />
            <p className="mt-5">
              Write your Rule at{" "}
              <a href="https://communityrule.info" className={LINK}>
                communityrule.info
              </a>
              .
            </p>
          </div>
          <div className="flex flex-col gap-8">
            <div>
              <h3 className={HEAD}>Plates.</h3>
              <ul>
                <li>Nehemiah Grew, The Anatomy of Plants. 1682.</li>
                <li>Jacob George Strutt, Sylva Britannica. 1830.</li>
                <li>
                  Anton Kerner, The Natural History of Plants. 1894 to 1896.
                </li>
              </ul>
            </div>
            <div>
              <h3 className={HEAD}>Colophon.</h3>
              <p>CommunityRule Anthology 010</p>
              <p>Not All at Once</p>
              <p>By prefigure.coop. 2027</p>
              <p>Set in STIX Two, Archivo and Courier Prime.</p>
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
