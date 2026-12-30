import { archivoNarrow } from "../../../fonts/archivo-narrow/archivoNarrow";
import { leagueGothic } from "../../../fonts/league-gothic/leagueGothic";
import { oldStandardBold } from "../../../fonts/old-standard/oldStandardBold";
import { stixTwoText } from "../../../fonts/stix-two-text/stixTwoText";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import Art from "./_components/Art";
import {
  Caption,
  ChapterTitle,
  PatternCaption,
  PatternHead,
  PatternPractice,
  PatternText,
  PatternTitle,
} from "./_components/Pattern";
import { Contents, TentNet } from "./_components/PatternLists";
import {
  COLUMN,
  LEAGUE,
  NAVY,
  NEWSPRINT,
  PINK,
  SPACE,
  TITLE,
} from "./_components/styles";

export const metadata = zineMetadata("structure-before-crisis");

const SECTION = "relative overflow-hidden";
const STATEMENT = `${TITLE} text-[29px] leading-[1.02] tracking-[-0.03em] lg:text-[42px]`;
const BIG = `${TITLE} text-[29px] leading-none tracking-[-0.03em] lg:text-[38px]`;

const CHAPTER_GRID =
  "pt-11 pb-14 lg:grid lg:items-start lg:gap-10 lg:pb-[76px]";
const PAIRS =
  "lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:gap-y-[18px]";

/** Sewn boxes: wide enough at every size to keep the words off the stitches. */
const SEWN =
  "relative mx-1.5 mb-3.5 max-w-[620px] px-11 pt-[46px] pb-[50px] max-[375px]:px-9 max-[375px]:pt-11 max-[375px]:pb-[46px] min-[560px]:px-[66px] min-[560px]:pt-[52px] min-[560px]:pb-[54px] md:mx-auto lg:m-0 lg:max-w-none lg:px-[74px] lg:pt-16 lg:pb-[66px]";
const CLOTH = "absolute inset-0 size-full max-w-none";

/** 9 and 10 stand side by side, with pictures at one height. */
const HALF_HEAD =
  "max-w-[640px] px-5 pt-[52px] pb-2.5 lg:h-[330px] lg:max-w-none lg:pt-16 lg:pr-10 lg:pb-0 lg:pl-[60px]";
const HALF_TEXT =
  "max-w-[640px] px-5 pt-3.5 pb-11 lg:max-w-none lg:px-[60px] lg:pt-5 lg:pb-[70px]";
const BESIDE_PICTURE =
  "mx-auto max-w-[640px] px-5 pt-[52px] pb-10 lg:mx-0 lg:max-w-none lg:px-14 lg:pt-[76px] lg:pr-10 lg:pb-14 lg2:pr-[100px]";

/** Lays a section out on the 1280 frame, centered in a wider window. */
const SCENE = "relative lg2:mx-auto lg2:w-[1280px]";

const WAYS_IN = [
  {
    name: "Open Participation",
    what: "maximizes access and can overwhelm capacity.",
  },
  {
    name: "Tiered Membership",
    what: "protects shared assets and can leave casual helpers feeling second-class.",
  },
  {
    name: "Peer Sponsorship",
    what: "leverages trust and can calcify into a clique.",
  },
  {
    name: "Screened Referrals",
    what: "bring in proven people from outside your circle and can import a partner’s biases.",
  },
  {
    name: "Consensus Approval",
    what: "guards security and eats up administrative hours.",
  },
  {
    name: "Training or Orientation",
    what: "builds shared skill and demands upfront effort.",
  },
  { name: "Provisional Membership", what: "lets both sides test fit." },
  { name: "Membership Agreements", what: "spell out expectations." },
  {
    name: "Many groups",
    what: "combine two or three of these to match their reality.",
  },
];

const PICTURES = [
  "Banner and Consensus Approval. Schaeffer Tent and Awning Company, Denver. Office for Emergency Management, 1941.",
  "Commissary. Chicago, 1911. Photographer not recorded.",
  "Cutter’s hands. Russell Lee, 1936.",
  "Decision-Making. Patent 213,436, Albert McDowell.",
  "Lazy Consensus. Langdon Tent and Awning Company, Wichita. Office for Emergency Management, 1941.",
  "Consensus Seeking with Delegates. Office of War Information files.",
  "Sociocracy Circles. Patent 342,216, Albert McDowell.",
  "Deliberative Polling. River Rouge. Arthur S. Siegel, 1941.",
  "Membership. Strike pickets. Bain News Service, 1910.",
  "Open Participation. Bakersfield. Dorothea Lange, 1938.",
  "Peer Sponsorship. Mrs. Herbert’s system, 1897.",
  "Screened Referrals. Patent 226,622, Daniel W. Moody.",
  "Provisional Membership. Hands. Russell Lee, 1936.",
  "Membership Agreement. Patent 242,542, Ellen K. Kinker.",
  "Training or Orientation. Sewing class. Collected by W. E. B. Du Bois and Thomas J. Calloway for the Paris Exposition of 1900.",
  "Managing Conflict. Woodville camp council. Russell Lee, 1942.",
  "Consensus Building. Barn panel. Russell Lee, 1938.",
  "Conflict Council and Circle Processes. Tulare County camp. Russell Lee, 1942.",
  "The tent. Yuma camp council. Russell Lee, 1942.",
  "The pattern lines come from A. G. Kintzel’s dress cutting system of 1896, Mrs. Herbert’s system of 1897 and the patents.",
  "Photographs and books are from the Library of Congress. The patents are from the United States Patent Office.",
];

export default function StructureBeforeCrisisPage() {
  return (
    <ZinePage
      number="structure-before-crisis"
      className={`${oldStandardBold.variable} ${stixTwoText.variable} ${leagueGothic.variable} ${archivoNarrow.variable} bg-[#efece2] font-[family-name:var(--font-stix)] text-[16.5px] leading-[1.5] font-[450] text-[#1f2f5c] lg:text-[18px]`}
    >
      <section
        className={`${SECTION} ${PINK} h-[700px] md:h-[720px] lg2:h-[760px]`}
      >
        <picture>
          <source
            media="(min-width: 1024px)"
            srcSet="/content/blog/zines/structure-cloth.webp"
            width={3840}
            height={1839}
          />
          <img
            src="/content/blog/zines/structure-cloth-small.webp"
            alt=""
            width={2112}
            height={1839}
            fetchPriority="high"
            className="absolute top-0 left-0 h-[700px] w-auto max-w-none md:top-[-60px] md:h-[900px] lg2:top-0 lg2:left-1/2 lg2:h-auto lg2:w-[max(1920px,100cqw)] lg2:-translate-x-1/2"
          />
        </picture>
        <div className="lg2:relative lg2:mx-auto lg2:h-[760px] lg2:w-[1280px]">
          <Art
            name="title-piece"
            first
            className="absolute top-[18px] left-3.5 h-[306px] w-[372px] max-w-none max-[375px]:h-[250px] max-[375px]:w-[300px] lg2:top-[34px] lg2:left-10 lg2:h-[628px] lg2:w-[760px]"
          />
          <Art
            name="sewing"
            first
            alt="Three women sit on the floor in a heap of canvas and sew by hand."
            className="absolute right-[-30px] bottom-0 h-auto w-[390px] max-w-none max-[375px]:w-[340px] md:right-0 md:w-[560px] lg2:right-[-10px] lg2:w-[760px]"
          />
          <h1
            className={`${TITLE} absolute top-[62px] left-[34px] text-[69px] leading-[0.86] tracking-[-0.035em] max-[375px]:text-[56px] lg2:top-[112px] lg2:left-[82px] lg2:text-[146px] lg2:leading-[0.84]`}
          >
            Structure <br />
            Before <br />
            Crisis
          </h1>
          <p
            className={`${LEAGUE} ${PINK} absolute top-[338px] left-3.5 w-[290px] px-3 pt-2.5 pb-3 text-[23px] leading-[1.02] max-[375px]:top-[290px] max-[375px]:w-[260px] lg2:top-[60px] lg2:left-[838px] lg2:w-[330px] lg2:px-5 lg2:pt-4 lg2:pb-[18px] lg2:text-[35px]`}
          >
            A field guide to organizing patterns for mutual aid groups building
            new worlds
          </p>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className="relative h-[360px] overflow-hidden md:h-[480px] lg:h-[640px]">
          <Art
            name="table"
            alt="Men and women stand behind a long table with loaves and packets. A clerk writes at the end of it."
            className="absolute top-[-70px] left-[-190px] h-[520px] w-auto max-w-none md:top-[-30px] md:left-0 md:h-auto md:w-full"
          />
        </div>
        <div className="relative mx-auto mt-[-70px] pb-[30px] max-md:max-w-[640px] md:mt-[-110px] lg:mt-[-60px] lg:grid lg:max-w-[1160px] lg:grid-cols-2 lg:items-start lg:gap-x-6 lg:gap-y-4 lg:px-10 lg:pb-[60px]">
          <div className={SEWN}>
            <Art name="box-1" className={CLOTH} />
            <p className={`${BIG} relative mb-3`}>
              The tyranny of structurelessness disguises itself as egalitarian
              virtue while reproducing the exact power dynamics it claims to
              oppose.
            </p>
          </div>
          <div className={SEWN}>
            <Art name="box-2" className={CLOTH} />
            <p className="relative">
              When a group refuses to name its informal hierarchies, power flows
              to whoever has the most free time, the loudest voice, or the
              tightest friend group. Shadow structures form with zero
              accountability. That kind of chaos makes neighborhood coordination
              exhausting and regional solidarity impossible.
            </p>
          </div>
          <div className={SEWN}>
            <Art name="box-3" className={CLOTH} />
            <p className="relative">
              Without explicit frameworks, mutual aid stays trapped in reactive
              localism. Groups burn through volunteers putting out fires and
              never build the durable infrastructure needed to keep people fed,
              housed, and safe. As liberal institutions hollow out and abandon
              communities to the market, winging it stops being a quirk and
              becomes a liability.
            </p>
          </div>
          <div className={SEWN}>
            <Art name="box-4" className={CLOTH} />
            <p className="relative">
              The answer is making power visible, portable, and accountable.
              Clear roles, transparent decisions, and low-overhead coordination
              free up our time and energy for the actual work. Conscious
              structure is how mutual aid grows beyond temporary relief into
              real collective power and a world worth living in.
            </p>
          </div>
        </div>
        <Caption className="max-w-[640px] px-5 pt-3.5 pb-7 font-medium lg:mx-auto lg:max-w-[1160px] lg:px-10 lg:pt-0 lg:pb-[30px]">
          Commissary of the Chicago garment workers’ strike, 1911. The table is
          for giving food to strikers.
        </Caption>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div className={`${SCENE} lg2:h-[860px]`}>
          {/* Grows with the width, or the crop takes away the point of the shears. */}
          <div
            className={`${NEWSPRINT} relative h-[330px] overflow-hidden md:h-[max(430px,calc(84cqw-215px))] lg2:h-[860px]`}
          >
            <Art
              name="shears"
              alt="A cutter leans over a table and cuts dark cloth with long shears."
              className="absolute top-[-60px] left-[-250px] h-[620px] w-auto max-w-none md:top-[-40px] md:left-[-5%] md:h-auto md:w-[110%] lg2:left-0 lg2:w-[1280px]"
            />
          </div>
          <div className="mx-auto max-w-[640px] px-5 pt-9 pb-11 lg:max-w-[1160px] lg:px-10 lg2:static lg2:max-w-none lg2:p-0">
            <blockquote className={`${TITLE} tracking-[-0.035em]`}>
              <p className="text-[34px] leading-[1.06] lg:text-[48px] lg2:absolute lg2:top-[262px] lg2:left-12 lg2:w-[230px] lg2:text-[37px] lg2:leading-[42px]">
                “The rules of decision-making must be open and available to
                everyone,
              </p>
              <p className="mt-4 text-[46px] leading-[0.95] lg:text-[76px] lg2:absolute lg2:top-[690px] lg2:left-[268px] lg2:mt-0 lg2:w-[830px] lg2:text-[70px] lg2:leading-[66px]">
                and this can happen only if they are formalized.”
              </p>
            </blockquote>
            <p
              className={`${LEAGUE} pt-5 text-[24px] leading-none lg2:absolute lg2:top-[694px] lg2:left-12 lg2:pt-0 lg2:text-[40px]`}
            >
              Jo Freeman
            </p>
            <Caption className="pt-[22px] lg2:absolute lg2:top-[790px] lg2:left-[1080px] lg2:w-[170px] lg2:pt-0">
              Cutter’s hands. Jersey Homesteads, Hightstown, New Jersey,
              November 1936.
            </Caption>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className={`${SCENE} lg2:h-[1010px]`}>
          <Art
            name="key-small"
            className="h-auto w-full px-3.5 pt-3.5 lg2:hidden"
          />
          <Art
            name="key"
            className="absolute top-0 left-0 h-[989px] w-[1280px] max-w-none max-lg2:hidden"
          />
          <div className="relative mx-auto max-w-[640px] px-5 pt-[30px] pb-5 lg:max-lg2:max-w-[1160px] lg:max-lg2:px-10 lg2:absolute lg2:top-[398px] lg2:left-11 lg2:w-[392px] lg2:p-0 lg2:text-[17px] lg2:leading-[1.42]">
            <h2
              className={`${LEAGUE} pb-2 text-[30px] leading-none text-[#f0372e]`}
            >
              About This Zine
            </h2>
            <div className="grid max-w-[640px] gap-[0.8em]">
              <p>
                This zine draws from research conducted with the Media Economies
                Design Lab (MEDLab) and Nathan Schneider at the University of
                Colorado Boulder. The study examined horizontalist organizations
                around the world, with a focus on mutual aid networks and worker
                cooperatives.
              </p>
              <p>
                The findings were blunt. For horizontal groups to last, they
                have to settle four core questions early: decision-making,
                membership, communication, and conflict management. This volume
                covers three of those categories across 18 practical patterns.
                We left communication infrastructure for a separate guide
                because your tools and channels only work once you know who is
                in the room and how you make calls together.
              </p>
              <p>
                Treat these patterns as a kit of parts, not a rigid manual. Take
                what fits your crew, adapt it when it stops serving you, and set
                a clear process for rewriting your own rules as the group
                evolves.
              </p>
            </div>
          </div>
          <Contents />
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div
          className={`${COLUMN} ${CHAPTER_GRID} lg:grid-cols-[480px_1fr] lg2:grid-cols-[560px_1fr]`}
        >
          <ChapterTitle id="decision-making">
            Decision-
            <br />
            Making
          </ChapterTitle>
          <div className="mt-7 lg:mt-0">
            <Art
              name="plates"
              alt="Drawing of slotted metal plates bolted into the shape of a dress front."
            />
            <Caption className="mt-3">
              Adjustable pattern plates. Albert McDowell, patented 1879.
            </Caption>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className={`${COLUMN} ${SPACE}`}>
          <p className={STATEMENT}>
            Most organizational chaos is completely avoidable. Thriving mutual
            aid groups treat clear decision-making structures as tools for
            collective freedom and low overhead. Define your processes early and
            everything gets lighter.
          </p>
          <div className={`${PAIRS} mt-[22px]`}>
            <p>
              Different calls require different tools. Horizontalism does not
              mean dragging every member into a consensus vote over the brand of
              takeout containers. Full group meetings are a scarce resource, so
              spend them carefully. When a process creates more friction than
              the work itself, scrap it or rewrite it. And remember that in a
              truly horizontal network, forkability is a feature. If two crews
              have genuinely different visions for a project, spinning off a
              separate working group beats spending six months trapped in a
              deadlocked meeting.
            </p>
            <p className={`${STATEMENT} max-lg:mt-6`}>
              Start with good process. Protect your people’s energy. Let the
              work flow.
            </p>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className="lg:grid lg:grid-cols-[44fr_56fr]">
          <div className="mx-auto max-w-[640px] px-5 pt-[52px] pb-10 lg:mx-0 lg:max-w-none lg:px-14 lg:pt-[76px] lg:pb-14 lg:pl-10 lg2:pl-[100px]">
            <PatternHead number={1} />
            <PatternTitle number={1} />
            <PatternText number={1} />
            <PatternPractice number={1} />
            <PatternCaption number={1} className="mt-[18px] font-medium" />
          </div>
          <div className="relative lg:self-start">
            <Art
              name="cutter"
              alt="Two people guide a cutting machine through a thick stack of cloth."
            />
            <div className="absolute top-[99.5%] left-[31.15%] hidden h-[1500px] w-[7px] bg-[#f0372e] lg:block" />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NAVY} lg2:bg-[#efece2]`}>
        <div className={`${SCENE} lg2:h-[989px]`}>
          <Art
            name="circle"
            className="absolute top-0 left-0 h-[989px] w-[1280px] max-w-none max-lg2:hidden"
          />
          <div
            className={`${COLUMN} ${SPACE} lg2:static lg2:max-w-none lg2:p-0`}
          >
            <div className="lg2:hidden">
              <PatternHead number={2} />
            </div>
            <PatternTitle
              number={2}
              className="mb-[22px] lg:mb-[30px] lg:text-[86px] lg2:absolute lg2:top-[190px] lg2:left-[340px] lg2:mb-0 lg2:w-[600px] lg2:text-center lg2:text-[96px]"
            />
            <PatternText
              number={2}
              columns
              className="lg2:absolute lg2:top-[370px] lg2:left-[318px] lg2:w-[644px] lg2:gap-x-10 lg2:text-[17px] lg2:leading-[1.42]"
            />
            <PatternPractice
              number={2}
              labelClassName=""
              className="lg2:absolute lg2:top-[650px] lg2:left-[430px] lg2:mt-0 lg2:w-[420px] lg2:text-[17px] lg2:leading-[1.42] lg2:[&>img]:mb-0 lg2:[&>img]:h-[22px] lg2:[&>img]:w-full"
            />
            <span
              aria-hidden="true"
              className={`${LEAGUE} absolute inset-x-0 top-[776px] text-center text-[118px] leading-[0.9] text-[#f0372e] max-lg2:hidden`}
            >
              2
            </span>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className={`${COLUMN} pt-14 pb-[26px] lg:pt-[76px] lg:pb-9`}>
          <PatternHead number={3} />
          <PatternTitle number={3} />
          <PatternText number={3} columns />
          <PatternPractice number={3} className="lg:max-w-[720px]" />
        </div>
        <Art
          name="delegates"
          alt="A man and two women talk across a table covered in papers."
        />
        <div className={`${COLUMN} pt-6 pb-10 lg:pt-[26px] lg:pb-[50px]`}>
          <PatternCaption number={3} className="font-medium" />
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[1fr_440px] lg:items-start lg:gap-10 lg2:gap-16`}
        >
          <div>
            <PatternHead number={4} />
            <PatternTitle number={4} />
            <PatternText number={4} />
            <PatternPractice number={4} labelClassName="" />
          </div>
          <div className="mt-[30px] max-w-[360px] lg:mt-0 lg:max-w-[440px]">
            <div
              className={`${LEAGUE} mb-2.5 grid grid-cols-3 items-end text-center text-[46px] leading-none lg:text-[76px]`}
            >
              <p className="text-[25px] leading-none lg:text-[37px]">
                full <br />
                agreement
              </p>
              <p>3/4</p>
              <p>2/3</p>
            </div>
            <Art
              name="dots"
              alt="Three columns of twelve dots. All twelve are filled in the first, nine in the second and eight in the third. A dotted line marks each level."
            />
            <PatternCaption number={4} />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[400px_1fr] lg:items-start lg:gap-10 lg2:grid-cols-[480px_1fr] lg2:gap-16`}
        >
          <div>
            <PatternHead number={5} />
            <PatternTitle number={5} />
            <PatternText number={5} />
            <PatternPractice number={5} labelClassName="" />
            <PatternCaption number={5} />
          </div>
          <Art
            name="arms"
            alt="Drawing of an adjustable garment pattern. Many short slotted arms are joined at pivots."
            className="mt-[26px] h-auto w-full lg:mt-0"
          />
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className="lg:grid lg:grid-cols-[1fr_480px] lg2:grid-cols-[1fr_576px]">
          <div className="mx-auto max-w-[640px] px-5 pt-[52px] pb-10 lg:mx-0 lg:max-w-none lg:px-14 lg:pt-[76px] lg:pb-14 lg:pl-10 lg2:pl-[100px]">
            <PatternHead number={6} />
            <PatternTitle number={6} />
            <PatternText number={6} />
            <PatternPractice number={6} />
            <PatternCaption number={6} className="mt-[18px] font-medium" />
          </div>
          <Art
            name="booth"
            alt="A voter’s legs below the curtain of a booth."
            className="mx-auto mt-2.5 h-auto w-full max-w-[576px] lg:mt-0"
          />
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div className={`${COLUMN} ${CHAPTER_GRID} lg:grid-cols-[1fr_320px]`}>
          <ChapterTitle
            id="membership"
            className="text-[min(84px,17cqw)] lg:text-[112px] lg2:text-[136px]"
          >
            Membership
          </ChapterTitle>
          <div className="mt-7 lg:mt-0">
            <Art
              name="pickets"
              alt="Two women in wide hats and long coats wear paper signs that say picket, ladies tailors, strikers."
              className="h-auto w-full bg-[#efece2]"
            />
            <Caption className="mt-3">
              Strike pickets, ladies’ tailors, February 1910.
            </Caption>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${PINK}`}>
        <div className={`${COLUMN} ${SPACE}`}>
          <div className={PAIRS}>
            <p className={STATEMENT}>
              The membership question hits every group within weeks of
              launching.
            </p>
            <p className="max-lg:mt-3.5">
              Who can join? How do they get in? What do we expect from each
              other? Groups that dodge these questions pay for it later when
              informal cliques harden into invisible walls.
            </p>
            <p className="max-lg:mt-3.5">
              Being intentional about boundaries is how you prevent arbitrary
              gatekeeping. Without explicit criteria, membership gets decided by
              whoever shows up the most, whoever talks the loudest, or whoever
              already hangs out with the founders. Informal systems are always
              the hardest to challenge because nobody admits they exist.
            </p>
            <p className={`${STATEMENT} max-lg:mt-6`}>
              Every pattern comes with a trade-off.
            </p>
          </div>
          <ul className="mt-3.5 mb-[26px] lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-2.5">
            {WAYS_IN.map(({ name, what }, index) => (
              <li key={name} className="mb-3.5">
                <Art
                  name={`line-${index + 1}`}
                  className="mb-[5px] h-auto w-[100px]"
                />
                <span className={`${LEAGUE} text-[25px] leading-none`}>
                  {name}
                </span>{" "}
                {what}
              </li>
            ))}
          </ul>
          <p className={`${STATEMENT} mt-2.5`}>
            Choose deliberately early on, and leave yourself a clear path to
            revise your criteria as the group grows.
          </p>
        </div>
      </section>

      <section className={`${SECTION} ${PINK}`}>
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[420px_1fr] lg:items-start lg:gap-16`}
        >
          <div>
            <PatternHead number={7} className="" />
            <PatternTitle
              number={7}
              className="mb-[22px] lg:mb-[30px] lg:text-[74px] lg2:text-[86px]"
            />
            <PatternText number={7} />
            <PatternPractice number={7} />
          </div>
          <div className="mt-[30px] lg:mt-0 lg2:mr-[-60px]">
            <Art
              name="stairs"
              alt="A crowd fills a hall and the staircase above it. Some stand on the steps."
            />
            <PatternCaption number={7} className="mt-3 font-medium" />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${PINK}`}>
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[1fr_400px] lg:items-start lg:gap-10 lg2:grid-cols-[1fr_520px] lg2:gap-16`}
        >
          <div>
            <PatternHead number={8} className="" />
            <PatternTitle number={8} />
            <PatternText number={8} />
            <PatternPractice number={8} />
          </div>
          <Art
            name="nest"
            alt="Eleven outlines of one shape, each inside the next. The smallest is red."
            className="mt-[26px] h-auto w-full max-w-[420px] lg:mt-0 lg:max-w-none"
          />
        </div>
      </section>

      <div className="lg:grid lg:grid-cols-2">
        <section className={`${SECTION} ${PINK}`}>
          <div className={HALF_HEAD}>
            <PatternHead number={9} className="" />
            <PatternTitle number={9} />
          </div>
          <Art
            name="measure"
            alt="Engraving. One woman lays a tape on the shoulder of another."
          />
          <div className={HALF_TEXT}>
            <PatternCaption number={9} className="mt-[18px] font-medium" />
            <PatternText number={9} className="mt-[22px]" />
            <PatternPractice number={9} />
          </div>
        </section>
        <section className={`${SECTION} ${NEWSPRINT}`}>
          <div className={HALF_HEAD}>
            <PatternHead number={10} />
            <PatternTitle number={10} />
          </div>
          <Art
            name="wheel"
            alt="Drawing of a tracing wheel with two toothed wheels and a wooden handle."
          />
          <div className={HALF_TEXT}>
            <PatternCaption number={10} className="mt-[18px] font-medium" />
            <PatternText number={10} className="mt-[22px]" />
            <PatternPractice number={10} />
          </div>
        </section>
      </div>

      <section className={`${SECTION} ${NAVY}`}>
        <div className="lg:grid lg:grid-cols-2">
          <Art
            name="inspectors"
            alt="Two men and a woman stand in a row in front of a tent wall and look down at their work."
          />
          <div className={BESIDE_PICTURE}>
            <PatternHead number={11} />
            <PatternTitle number={11} />
            <PatternText number={11} />
            <PatternPractice number={11} labelClassName="" />
            <PatternCaption number={11} className="mt-[18px]" />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className="relative">
          <Art
            name="hands"
            alt="Two hands hold and stitch a piece of heavy cloth."
          />
          <div className="max-w-[640px] px-5 pt-9 lg:absolute lg:bottom-[22px] lg:left-[38%] lg:max-w-none lg:p-0 lg:text-[#efece2]">
            <PatternTitle
              number={12}
              className="lg:text-[78px] lg2:text-[96px]"
            />
          </div>
        </div>
        <div className={`${COLUMN} pt-[22px] pb-14 lg:pt-11 lg:pb-[76px]`}>
          <PatternHead number={12} />
          <PatternText number={12} columns />
          <PatternPractice number={12} className="lg:max-w-[720px]" />
          <PatternCaption number={12} className="mt-[22px] font-medium" />
        </div>
      </section>

      <section className={`${SECTION} ${PINK}`}>
        <div
          className={`${COLUMN} py-14 lg:grid lg:grid-cols-[290px_1fr] lg:gap-16 lg:py-0`}
        >
          <div className="mb-[30px] h-[300px] overflow-hidden lg:mb-0 lg:h-full lg:min-h-[1120px]">
            <Art
              name="rule"
              alt="Printed measuring chart with inches on both edges and the words Over Skirt Rule, Strait Edge."
            />
          </div>
          <div className="lg:pt-[76px] lg:pb-[60px]">
            <PatternHead number={13} className="" />
            <PatternTitle number={13} />
            <PatternText number={13} columns />
            <PatternPractice number={13} className="lg:max-w-[720px]" />
            <Art
              name="signatures"
              alt="Signatures of the witnesses, the attorneys and the inventor from the patent sheet."
              className="mt-[34px] h-auto w-full max-w-[480px] lg:max-w-[560px]"
            />
            <PatternCaption number={13} className="mt-[18px] font-medium" />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className={`${COLUMN} pt-14 lg:pt-[76px]`}>
          <PatternHead number={14} />
          <PatternTitle number={14} />
          <PatternText number={14} columns />
          <PatternPractice number={14} className="lg:max-w-[720px]" />
          <PatternCaption number={14} className="mt-3 font-medium" />
        </div>
        <Art
          name="class"
          alt="Black girls and young women sew by hand around a table in a schoolroom."
          className="mt-3.5 h-auto w-full"
        />
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div className={`${COLUMN} pt-11 pb-14 lg:pb-[76px]`}>
          <ChapterTitle id="managing-conflict">
            Managing <br />
            Conflict
          </ChapterTitle>
          <p className={`${STATEMENT} mt-[26px]`}>
            Conflict is guaranteed in mutual aid work. Groups that wait until a
            blowup to invent a resolution process end up paralyzed right when
            people need them most.
          </p>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <Art
          name="tear"
          className="h-auto w-[960px] max-w-none lg:w-[max(1920px,100cqw)]"
        />
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[440px_1fr] lg:items-start lg:gap-10 lg2:gap-16`}
        >
          <div className="grid gap-[0.8em]">
            <p>
              The impulse to escalate every friction immediately to a group
              tribunal reflects the neoliberal fantasy that all human problems
              require institutional management. Most conflicts start as basic
              misalignments between two people. Always start with direct
              conversation. Two organizers clashing over shift handoffs or
              supply budgets can usually clear it up through honest talk without
              dragging in the entire collective.
            </p>
            <p>
              When direct talk stalls, bring in a neutral peer, not a best
              friend. Pulling in your closest allies turns a simple disagreement
              into faction warfare and reinforces the exact shadow cliques we
              are trying to dismantle. Ask a mutually respected member outside
              both people’s immediate social circle to sit in and help
              translate.
            </p>
            <p>
              Only when informal steps fail, or when a conflict threatens safety
              or group function, should you trigger formal processes. Build
              those pathways while everyone is calm, and pair them with
              graduated consequences so a minor boundary slip does not trigger
              the same response as serious harm.
            </p>
          </div>
          <div className="mt-[30px] lg:mt-0">
            <Art
              name="listening"
              alt="Two women sit at a table. One listens to the other."
            />
            <Caption className="mt-3 font-medium">
              Camp council meeting. Farm workers’ community at Woodville,
              California, February 1942.
            </Caption>
            <p className={`${STATEMENT} mt-[26px]`}>
              Groups in crisis cannot design fair systems.
            </p>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className="lg:grid lg:grid-cols-2">
          <Art
            name="barn"
            alt="Three men push up one slatted wall of a barn with their arms over their heads."
          />
          <div className={BESIDE_PICTURE}>
            <PatternHead number={15} />
            <PatternTitle number={15} />
            <PatternText number={15} />
            <PatternPractice number={15} />
            <PatternCaption number={15} className="mt-[18px] font-medium" />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div
          className={`${COLUMN} ${SPACE} lg:grid lg:grid-cols-[380px_1fr] lg:items-start lg:gap-10 lg2:grid-cols-[540px_1fr] lg2:gap-16`}
        >
          <Art
            name="apart"
            alt="Two pieces of a pattern lie apart with a straight line between them."
            className="mx-auto mb-[30px] h-auto w-full max-w-[360px] lg:mb-0 lg:max-w-none"
          />
          <div>
            <PatternHead number={16} />
            <PatternTitle
              number={16}
              className="mb-[22px] lg:mb-[30px] lg:text-[74px] lg2:text-[86px]"
            />
            <PatternText number={16} />
            <PatternPractice number={16} />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <Art
          name="council"
          alt="Men and women sit in a ring around a long table in a plain room."
        />
        <div className={COLUMN}>
          <Caption className="mt-1 font-medium">
            Untitled. Filed with pictures of a camp council meeting, farm
            workers’ camp, Tulare County, California, February 1942.
          </Caption>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div
          className={`${COLUMN} ${SPACE} grid gap-[52px] lg:grid-cols-2 lg:gap-20`}
        >
          <div>
            <PatternHead number={17} />
            <PatternTitle number={17} />
            <PatternText number={17} />
            <PatternPractice number={17} />
          </div>
          <div>
            <PatternHead number={18} />
            <PatternTitle number={18} />
            <PatternText number={18} />
            <PatternPractice number={18} />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div className={`${SCENE} lg2:h-[989px]`}>
          <TentNet />
          <div className="mx-auto mt-[30px] grid max-w-[640px] gap-[1em] px-5 pb-[50px] lg:max-lg2:grid-cols-2 lg:max-lg2:gap-x-12 lg:max-lg2:gap-y-[22px] lg2:static lg2:m-0 lg2:block lg2:max-w-none lg2:p-0 lg2:text-[17px] lg2:leading-[1.4]">
            <p className="lg2:absolute lg2:top-10 lg2:left-11 lg2:w-[262px]">
              The patterns in this zine are practical tools for building durable
              collective power.
            </p>
            <p className="lg2:absolute lg2:top-10 lg2:left-[976px] lg2:w-[262px]">
              Without conscious structure, our crews either fracture under
              pressure or calcify into unaccountable cliques that burn out
              everyone who cares.
            </p>
            <p className="lg2:absolute lg2:top-[712px] lg2:left-11 lg2:w-[262px]">
              Strong, well-structured mutual aid groups do more than patch holes
              left by failing institutions.
            </p>
            <p className="lg2:absolute lg2:top-[712px] lg2:left-[976px] lg2:w-[262px]">
              They free up our time, protect our joy, and link neighborhoods
              into regional networks that can pool resources, share skills, and
              build a world we actually want to inhabit.
            </p>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${PINK}`}>
        <div className="relative mx-auto max-w-[640px] pt-12 pb-11 lg2:h-[990px] lg2:w-[1216px] lg2:max-w-none lg2:p-0">
          <Art
            name="tent"
            className="absolute top-8 left-0 h-[928px] w-[1216px] max-w-none max-lg2:hidden"
          />
          <p
            className={`${TITLE} mx-auto max-w-[390px] px-5 text-[26px] leading-[28px] tracking-[-0.025em] max-[375px]:text-[23px] max-[375px]:leading-[25px] lg2:absolute lg2:top-[218px] lg2:left-[280px] lg2:w-[330px] lg2:max-w-none lg2:p-0 lg2:text-[19.5px] lg2:leading-[23px] lg2:text-[#efece2]`}
          >
            The future we need will not assemble itself by accident. It takes
            deliberate design, steady organization, and the discipline to turn
            good intentions into lasting infrastructure.
          </p>
          <Art
            name="tent-small"
            className="mx-auto mt-5 h-[540px] w-[390px] max-w-none max-[375px]:w-[320px] lg2:hidden"
          />
          <p
            className={`${TITLE} relative mx-auto mt-[-440px] h-[116px] w-[300px] text-center text-[38px] leading-[37px] tracking-[-0.035em] text-[#efece2] max-[375px]:w-[250px] max-[375px]:text-[32px] max-[375px]:leading-[34px] lg2:absolute lg2:top-[212px] lg2:left-[630px] lg2:mt-0 lg2:h-auto lg2:w-[480px] lg2:text-left lg2:text-[67px] lg2:leading-[66px]`}
          >
            The time to <br />
            build is now.
          </p>
          <div className="relative mx-auto h-[324px] w-[314px] max-[375px]:w-[252px] lg2:absolute lg2:top-[426px] lg2:left-[112px] lg2:h-auto lg2:w-[486px]">
            <Art
              name="camp"
              alt="Eight people, women and men, sit around a table. One of them takes notes."
            />
            <Caption className="mt-2.5 font-medium">
              Camp council meeting. Farm workers’ community, Yuma, Arizona,
              March 1942.
            </Caption>
          </div>
          <div className="mx-auto max-w-[430px] px-5 pt-[26px] lg2:absolute lg2:top-[426px] lg2:left-[630px] lg2:w-[440px] lg2:max-w-none lg2:p-0">
            <Art
              name="mutual-aid-colorado"
              alt="Mutual Aid Colorado"
              className="mb-[26px] h-auto w-[236px] lg2:mb-5 lg2:w-[180px]"
            />
            <p>
              If you are organizing in Colorado or nearby regions, connect with
              Mutual Aid Colorado. We run workshops to help crews build minimal,
              durable structure before crisis hits. We are linking supply chains
              between distro groups, collaborating on mutual aid newspapers,
              sharing design and risograph printing capacity, and growing
              communities of practice that seed new institutions.
            </p>
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NAVY}`}>
        <div className={`${COLUMN} ${SPACE}`}>
          <div className="mt-[34px] flex flex-wrap items-center gap-[26px]">
            <Art
              name="communityrule-pink"
              alt="CommunityRule"
              className="h-auto w-[190px]"
            />
            <Art
              name="cu-boulder-pink"
              alt="University of Colorado Boulder"
              className="h-auto w-[170px]"
            />
            <Art
              name="mutual-aid-colorado-pink"
              alt="Mutual Aid Colorado"
              className="h-auto w-[142px]"
            />
          </div>
        </div>
      </section>

      <section className={`${SECTION} ${NEWSPRINT}`}>
        <div className={`${COLUMN} ${SPACE}`}>
          <h2
            className={`${LEAGUE} mb-2 text-[28px] leading-none text-[#f0372e]`}
          >
            Pictures
          </h2>
          <ul className="lg:columns-2 lg:gap-12">
            {PICTURES.map((picture) => (
              <li
                key={picture}
                className="break-inside-avoid border-t border-[#1f2f5c] py-[5px]"
              >
                <Caption className="font-medium">{picture}</Caption>
              </li>
            ))}
          </ul>
          <Caption className="mt-7 font-bold">
            Free for anyone to copy, retype and translate. Licensed under CC
            BY-SA 4.0.
          </Caption>
        </div>
      </section>
    </ZinePage>
  );
}
