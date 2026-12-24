import Button from "../../../components/buttons/Button";
import messages from "../../../../messages/en/index";
import SmallestRoomText from "./SmallestRoomText";

const { hero, path, links } = messages.pages.howItWorks;

type PathStage = (typeof path)[number];

/** The stage's number and name sit in its first tile, so the path reads as one list. */
const TILE_COLUMN: Record<string, string> = {
  "1": "lg2:mr-[14px]",
  "2": "",
  "3": "lg2:ml-[14px]",
};

function PathTile({
  stage,
  tile,
  isFirst,
}: {
  stage: PathStage;
  tile: PathStage["tiles"][number];
  isFirst: boolean;
}) {
  const isMeeting = stage.tiles.length > 1;
  return (
    <li
      className={`flex min-w-0 flex-col ${isMeeting ? "" : "min-[768px]:max-lg2:col-span-5"} ${isFirst ? "not-first:mt-[14px] lg2:not-first:mt-0" : ""} ${isMeeting ? "min-[768px]:mt-[14px] lg2:mt-0" : ""} ${TILE_COLUMN[stage.number]}`}
    >
      <p
        aria-hidden={isFirst ? undefined : true}
        className={`mb-[var(--space-400)] h-6 whitespace-nowrap text-large-label ${isFirst ? "" : "invisible max-[767px]:hidden"}`}
      >
        {isFirst ? `${stage.number} ${stage.title}` : null}
      </p>
      <div
        className={`flex flex-1 flex-col gap-[var(--space-300)] rounded-[var(--radius-400)] bg-[var(--color-surface-default-secondary)] p-[var(--space-400)] lg2:min-h-[264px] ${isMeeting ? "" : "min-[768px]:max-lg2:flex-row min-[768px]:max-lg2:items-center min-[768px]:max-lg2:justify-between"}`}
      >
        <p
          className={`font-bricolage-grotesque text-small-heading ${isMeeting ? "min-[768px]:max-lg:text-x-small-heading" : ""}`}
        >
          {tile.title}
        </p>
        <p className="mt-auto text-small-paragraph text-[var(--color-content-default-secondary)]">
          {tile.details.map((detail, index) => (
            <span key={detail} className="min-[768px]:block">
              {index > 0 ? <span className="min-[768px]:hidden">, </span> : null}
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
      className="page-container flex flex-col gap-[var(--space-1000)] text-[var(--color-content-default-primary)] pt-[var(--space-800)] pb-[var(--space-1000)] md:gap-[var(--space-1200)] md:pt-[var(--space-1200)] md:pb-[var(--space-1800)] lg2:gap-[var(--space-1400)] lg2:pt-[var(--space-1400)] lg2:pb-[80px]"
    >
      <div className="flex flex-col items-start gap-[var(--space-600)]">
        <h1 className="max-w-[760px] font-bricolage-grotesque text-medium-display md:text-x-large-display">
          {hero.title}
        </h1>
        <p className="max-w-[760px] text-large-paragraph md:text-x-large-paragraph">
          {hero.lead}
        </p>
        <div className="flex flex-wrap gap-[var(--space-300)]">
          <Button href={links.createRule.href} size="large">
            {links.createRule.text}
          </Button>
          <Button href={links.kit.href} size="large" buttonType="outline">
            {links.kit.text}
          </Button>
        </div>
        <p className="text-medium-paragraph">
          <SmallestRoomText text={hero.dispute} />
        </p>
      </div>
      <div className="flex flex-col gap-[var(--space-500)]">
        <ol className="grid gap-[10px] min-[768px]:grid-cols-5 lg2:grid-cols-[186fr_repeat(5,144fr)_186fr]">
          {path.flatMap((stage) =>
            stage.tiles.map((tile, index) => (
              <PathTile
                key={tile.title}
                stage={stage}
                tile={tile}
                isFirst={index === 0}
              />
            )),
          )}
        </ol>
        <p className="text-medium-paragraph">{hero.note}</p>
      </div>
    </section>
  );
}
