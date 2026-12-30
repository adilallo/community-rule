import Art from "./Art";
import {
  CHAPTERS,
  patternId,
  patternName,
  type PatternNumber,
} from "./patterns";
import { LEAGUE, TITLE } from "./styles";

const FOCUS =
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#f0372e]";

const ALL = CHAPTERS.flatMap(({ numbers }) => numbers);

export function Contents() {
  return (
    <nav
      aria-label="Patterns"
      className="mx-auto max-w-[640px] px-5 pb-10 lg:max-w-[1160px] lg:@max-[71.1em]:grid lg:@max-[71.1em]:grid-cols-3 lg:@max-[71.1em]:gap-10 lg:@max-[71.1em]:px-10 @min-[71.1em]:absolute @min-[71.1em]:top-6 @min-[71.1em]:left-[776px] @min-[71.1em]:w-[460px] @min-[71.1em]:p-0"
    >
      {CHAPTERS.map(({ id, name, numbers }) => (
        <div key={id}>
          <h2
            className={`${LEAGUE} pt-5 pb-1.5 text-[30px] leading-none text-[#f0372e] @min-[71.1em]:h-[42px] @min-[71.1em]:pt-0 @min-[71.1em]:pb-1 @min-[71.1em]:text-[36px] @min-[71.1em]:leading-[36px]`}
          >
            <a href={`#${id}`} className={FOCUS}>
              {name}
            </a>
          </h2>
          <ol className="@min-[71.1em]:mb-3.5">
            {numbers.map((number) => (
              <li key={number}>
                <a
                  href={`#${patternId(number)}`}
                  className={`flex min-h-11 items-center gap-3 @min-[71.1em]:h-[38.5px] @min-[71.1em]:min-h-0 @min-[71.1em]:gap-3.5 ${FOCUS}`}
                >
                  <Art
                    name={`stitch-${number}`}
                    className="h-auto w-[70px] @max-[18em]:hidden lg:hidden"
                  />
                  <span
                    className={`${LEAGUE} w-6 min-w-min text-right text-[21px] leading-none whitespace-nowrap @min-[71.1em]:w-7 @min-[71.1em]:text-[25px] @min-[71.1em]:text-[#f0372e]`}
                  >
                    {number}
                  </span>
                  <span
                    className={`${TITLE} text-[22px] leading-none tracking-[-0.02em] max-[375px]:text-[19px] @min-[71.1em]:text-[25.5px]`}
                  >
                    {patternName(number)}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  );
}

/** Left and top of each name on the 1280 wide net. */
const ON_THE_NET: Record<PatternNumber, readonly [number, number]> = {
  1: [459, 269],
  2: [692, 292],
  3: [462, 584],
  4: [692, 584],
  5: [303, 430],
  6: [851, 430],
  7: [418, 66],
  8: [733, 66],
  9: [418, 794],
  10: [733, 794],
  11: [89, 345],
  12: [1039, 345],
  13: [89, 602],
  14: [1039, 602],
  15: [99, 439],
  16: [1049, 439],
  17: [99, 513],
  18: [1049, 513],
};

/** The same pieces on the small net, in percent, where only numbers fit. */
const ON_THE_SMALL_NET: Record<PatternNumber, readonly [number, number]> = {
  1: [40, 32.9],
  2: [60, 35.3],
  3: [40.3, 66.4],
  4: [60, 66.4],
  5: [26.6, 50],
  6: [73.7, 50],
  7: [36.5, 11.2],
  8: [63.5, 11.2],
  9: [36.5, 88.8],
  10: [63.5, 88.8],
  11: [9.2, 36.3],
  12: [90.8, 36.3],
  13: [9.2, 63.7],
  14: [90.8, 63.7],
  15: [9.2, 46.5],
  16: [90.8, 46.5],
  17: [9.2, 53.5],
  18: [90.8, 53.5],
};

function netType(
  number: PatternNumber,
): [link: string, digits: string, name: string] {
  if (number <= 10) {
    return [
      "w-[150px]",
      "block text-[84px] leading-[80px]",
      "text-[24px] leading-[23px]",
    ];
  }
  if (number <= 14) {
    return [
      "flex w-[150px] gap-[9px]",
      "text-[36px] leading-[34px]",
      "w-[110px] text-[17px] leading-[17px]",
    ];
  }
  return [
    "flex w-[140px] gap-[9px]",
    "text-[25px] leading-[30px]",
    "w-[100px] text-[16px] leading-[15.5px]",
  ];
}

export function TentNet() {
  return (
    <>
      <div className="absolute inset-0 @max-[71.1em]:hidden">
        <Art
          name="net"
          alt="Eighteen pattern pieces laid edge to edge as the net of one tent, each drawn in its own line."
          className="h-[989px] w-[1280px] max-w-none"
        />
        <ol>
          {ALL.map((number) => {
            const [left, top] = ON_THE_NET[number];
            const [link, digits, name] = netType(number);
            return (
              <li key={number}>
                <a
                  href={`#${patternId(number)}`}
                  className={`absolute ${link} ${FOCUS}`}
                  style={{ left, top }}
                >
                  <span className={`${LEAGUE} text-[#f0372e] ${digits}`}>
                    {number}
                  </span>{" "}
                  <span className={`${TITLE} block tracking-[-0.01em] ${name}`}>
                    {patternName(number)}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mx-auto max-w-[760px] pt-[22px] @min-[71.1em]:hidden">
        {/* Its smallest pieces hold no larger number. The list below names all of them. */}
        <div className="relative @max-[18em]:hidden">
          <Art
            name="net-small"
            alt="Eighteen pattern pieces laid edge to edge as the net of one tent, each drawn in its own line. Each has its number."
          />
          <div aria-hidden="true">
            {ALL.map((number) => {
              const [left, top] = ON_THE_SMALL_NET[number];
              return (
                <span
                  key={number}
                  className={`${LEAGUE} absolute -translate-1/2 text-[17px] leading-[18px] max-[375px]:text-[15px]`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                >
                  {number}
                </span>
              );
            })}
          </div>
        </div>
        <ol className="mx-auto mt-6 grid max-w-[640px] grid-cols-2 gap-x-3.5 px-5 @max-[18em]:grid-cols-1">
          {ALL.map((number) => (
            <li key={number}>
              <a
                href={`#${patternId(number)}`}
                className={`flex min-h-[46px] items-center gap-[9px] ${FOCUS}`}
              >
                <span
                  className={`${LEAGUE} w-5 min-w-min shrink-0 text-right text-[22px] leading-none whitespace-nowrap`}
                >
                  {number}
                </span>
                <span
                  className={`${TITLE} text-[17.5px] leading-none tracking-[-0.015em] max-[375px]:text-[15.5px]`}
                >
                  {patternName(number)}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
