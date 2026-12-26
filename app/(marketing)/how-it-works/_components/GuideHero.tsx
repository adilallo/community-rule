import Button from "../../../components/buttons/Button";
import CreateRuleButton from "../../../components/buttons/CreateRuleButton";
import messages from "../../../../messages/en/index";
import { isPageEnabled } from "../../../../lib/pageSwitches";
import SmallestRoomText from "./SmallestRoomText";

const { hero, path, links } = messages.pages.howItWorks;

type PathStage = (typeof path)[number];

/** The stage's number and name sit in its first tile, so the path reads as one list. */
const TILE_COLUMN: Record<string, string> = {
  "1": "lg:mr-[14px]",
  "2": "",
  "3": "lg:ml-[14px]",
};

const TILE_CLASSES: Record<string, string[]> = {
  "1": [],
  "2": [
    "bg-[var(--color-surface-invert-brand-secondary)] text-[var(--color-content-invert-brand-secondary)]",
    "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
    "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
    "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
    "bg-[var(--color-surface-invert-brand-kiwi)] text-[var(--color-content-invert-brand-kiwi)]",
  ],
  "3": [
    "bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)]",
  ],
};

/** Browsers choose their own dash length for a CSS border, so the drawn one is an SVG stroke. */
function DashedEdge() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full text-[var(--color-content-default-secondary)]"
    >
      <rect
        x="0.75"
        y="0.75"
        rx="11.25"
        className="h-[calc(100%-1.5px)] w-[calc(100%-1.5px)] fill-none stroke-current stroke-[1.5]"
        strokeDasharray="6 6"
      />
    </svg>
  );
}

function PathTile({
  stage,
  tile,
  index,
}: {
  stage: PathStage;
  tile: PathStage["tiles"][number];
  index: number;
}) {
  const isFirst = index === 0;
  const isMeeting = stage.tiles.length > 1;
  return (
    <li
      className={`flex min-w-0 flex-col ${isFirst ? "max-[767px]:not-first:mt-[var(--space-400)]" : ""} ${isMeeting ? "min-[768px]:mt-[18px]" : "min-[768px]:max-lg:col-span-5 min-[768px]:not-first:mt-[18px]"} lg:mt-0 lg:not-first:mt-0 ${TILE_COLUMN[stage.number]}`}
    >
      <p
        aria-hidden={isFirst ? undefined : true}
        className={`mb-[var(--space-300)] h-6 whitespace-nowrap text-large-label lg:mb-[var(--space-400)] ${isFirst ? "" : "invisible max-[767px]:hidden"}`}
      >
        {isFirst ? (
          <>
            <span className="mr-[var(--space-100)] text-[var(--color-content-default-brand-primary)]">
              {stage.number}
            </span>{" "}
            {stage.title}
          </>
        ) : null}
      </p>
      <div
        className={`relative flex flex-1 flex-col gap-[var(--space-100)] rounded-[var(--radius-300)] ${TILE_CLASSES[stage.number][index] ?? ""} p-[var(--space-400)] min-[768px]:max-lg2:p-[var(--space-300)] ${isMeeting ? "min-[768px]:gap-[var(--space-400)]" : "min-[768px]:max-lg:min-h-[84px]"} lg:min-h-[216px] lg2:min-h-[264px]`}
      >
        {stage.number === "1" ? <DashedEdge /> : null}
        <p className="font-bricolage-grotesque text-x-small-display min-[768px]:max-lg2:text-xx-small-display">
          {tile.title}
        </p>
        <p className="mt-auto text-small-paragraph">
          {tile.details.map((detail, index) => (
            <span
              key={detail}
              className={isMeeting ? "min-[768px]:block" : "lg:block"}
            >
              {index > 0 ? (
                <span
                  className={isMeeting ? "min-[768px]:hidden" : "lg:hidden"}
                >
                  {isMeeting ? ", " : " "}
                </span>
              ) : null}
              {detail}
            </span>
          ))}
        </p>
      </div>
    </li>
  );
}

/**
 * Figma: "Section / Guide Hero" (27491:530919).
 */
export default function GuideHero() {
  return (
    <section
      data-figma-node="27491:530919"
      className="page-container flex flex-col gap-[var(--space-800)] text-[var(--color-content-default-primary)] pt-[var(--space-800)] pb-[var(--space-1000)] md:gap-[var(--space-1200)] md:pt-[var(--space-1200)] md:pb-[var(--space-1800)] lg:gap-[var(--space-1400)] lg:pt-[var(--space-1400)] lg:pb-[80px]"
    >
      <div className="flex flex-col items-start gap-[var(--space-500)] md:gap-[var(--space-600)]">
        <h1 className="max-w-[760px] wrap-anywhere font-bricolage-grotesque text-medium-display md:text-x-large-display">
          {hero.title}
        </h1>
        <p className="max-w-[760px] text-large-paragraph md:text-x-large-paragraph">
          {hero.lead}
        </p>
        <div className="flex flex-wrap gap-[var(--space-300)]">
          <CreateRuleButton href={links.createRule.href} size="large">
            {links.createRule.text}
          </CreateRuleButton>
          {isPageEnabled("kit") ? (
            <Button href={links.kit.href} size="large" buttonType="outline">
              {links.kit.text}
            </Button>
          ) : null}
        </div>
        <p className="text-medium-paragraph">
          <SmallestRoomText text={hero.dispute} />
        </p>
      </div>
      <div className="flex flex-col gap-[var(--space-400)] md:gap-[var(--space-500)]">
        <ol className="grid gap-[var(--space-200)] min-[768px]:grid-cols-5 min-[768px]:gap-[6px] lg:grid-cols-[143fr_repeat(5,110fr)_143fr] lg:gap-[10px] lg2:grid-cols-[186fr_repeat(5,144fr)_186fr]">
          {path.flatMap((stage) =>
            stage.tiles.map((tile, index) => (
              <PathTile
                key={tile.title}
                stage={stage}
                tile={tile}
                index={index}
              />
            )),
          )}
        </ol>
        <p className="text-medium-paragraph">{hero.note}</p>
      </div>
    </section>
  );
}
