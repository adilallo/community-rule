"use client";

import type { ReactNode } from "react";
import Icon, { type IconName } from "../../../../components/asset/icon";
import type {
  CommunityCardAnswer,
  CommunityCardAnswers,
} from "../../../../../lib/create/communityCardAnswers";
import type messages from "../../../../../messages/en/index";

type CardCopy = typeof messages.create.community.review.card;

/**
 * What the card can have open. `scale:<id>` changes one of several places of
 * work. `setup:<id>` opens the same list as `setup`, from that answer's chip.
 */
export type CommunityCardPart =
  | "logo"
  | "name"
  | "description"
  | "kind"
  | "addKind"
  | "place"
  | "scale"
  | `scale:${string}`
  | "size"
  | "stage"
  | "setup"
  | `setup:${string}`;

export function communityCardOpenerId(part: CommunityCardPart): string {
  return `community-card-${part}`;
}

const INK = "text-[color:var(--color-content-invert-primary)]";
const LINE = "border-[var(--color-content-invert-primary)]";
const PRESS =
  "cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-colors duration-150 hover:bg-black/5 active:bg-black/10 focus-visible:shadow-[var(--shadow-focus-invert)] focus-visible:outline-none";
/** Reaches 44 high around a 30 or 36 high chip without moving anything. */
const PRESS_AREA =
  "relative before:absolute before:inset-x-0 before:-inset-y-[7px] md:before:-inset-y-1";
const CHIP =
  "flex min-h-[30px] max-w-full items-center gap-[var(--space-100)] rounded-[18px] border-[1.5px] px-[8.5px] py-[5px] text-left text-[12px] font-medium leading-[14px] md:min-h-[36px] md:px-[10.5px] md:text-[14px] md:leading-[18px]";
const TEXT_COLUMN = "relative min-w-0 pr-[44px] max-[359px]:pr-[36px] md:pr-[76px]";

export const COMMUNITY_CARD_NAME_TEXT = `break-words font-bricolage-grotesque text-[24px] font-bold leading-[32px] max-[359px]:text-[16px] max-[359px]:leading-[24px] md:text-[36px] md:leading-[44px] ${INK}`;
export const COMMUNITY_CARD_DESCRIPTION_TEXT = `break-words text-[14px] leading-[20px] md:text-[16px] md:leading-[24px] ${INK}`;

interface CommunityCardProps {
  copy: CardCopy;
  answers: CommunityCardAnswers;
  logoUrl: string | null;
  initials: string;
  logoBusy: boolean;
  /** From 640px. Below it the setup answers are one chip. */
  mdUp: boolean;
  open: CommunityCardPart | null;
  onOpen: (_part: CommunityCardPart) => void;
  onRemoveKind: (_id: string) => void;
  /** Leaves out "Add another" once every kind is picked. */
  canAddKind: boolean;
  /** The list or field of the open answer, drawn beside its button. */
  panel: ReactNode;
  /** Takes the place of the name or description while it is edited there. */
  inlineEdit: ReactNode;
}

function CardRow({
  part,
  label,
  className = "py-[8px] md:py-[10px]",
  labelClassName = "leading-[30px] md:leading-[36px]",
  children,
}: {
  part: string;
  label: string;
  className?: string;
  labelClassName?: string;
  children: ReactNode;
}) {
  const labelId = `community-card-label-${part}`;
  const isText = part === "description";
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className={`grid border-b-[1.5px] last:border-b-0 ${LINE} ${
        isText
          ? "md:grid-cols-[138px_minmax(0,1fr)]"
          : "grid-cols-[105px_minmax(0,1fr)] md:grid-cols-[138px_minmax(0,1fr)]"
      }`}
    >
      <p
        id={labelId}
        className={`text-[14px] font-medium md:text-[16px] ${INK} ${className} ${labelClassName}`}
      >
        {label}
      </p>
      <div
        className={`min-w-0 ${LINE} ${className} ${
          isText ? "" : "border-l-[1.5px] pl-[var(--space-300)]"
        } md:border-l-[1.5px] md:pl-[var(--space-600)]`}
      >
        {children}
      </div>
    </div>
  );
}

function PencilButton({
  part,
  label,
  onOpen,
}: {
  part: CommunityCardPart;
  label: string;
  onOpen: (_part: CommunityCardPart) => void;
}) {
  return (
    <button
      type="button"
      id={communityCardOpenerId(part)}
      aria-label={label}
      onClick={() => onOpen(part)}
      className={`absolute right-0 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full before:absolute before:-inset-0.5 ${PRESS} ${INK}`}
    >
      <Icon name="edit" size={16} />
    </button>
  );
}

/**
 * Create Community, every answer on one card.
 * Figma: "Card / Community" (26763:422224) and "A2b Community card, open" (26763:464930)
 */
export function CommunityCard({
  copy,
  answers,
  logoUrl,
  initials,
  logoBusy,
  mdUp,
  open,
  onOpen,
  onRemoveKind,
  canAddKind,
  panel,
  inlineEdit,
}: CommunityCardProps) {
  const chip = (
    part: CommunityCardPart,
    look: {
      label: string;
      name?: string;
      icon: IconName;
      opens?: "listbox" | "dialog";
    },
  ) => {
    const isAdd = look.icon === "add";
    return (
      <span key={part} className="contents">
        <button
          type="button"
          id={communityCardOpenerId(part)}
          aria-label={look.name}
          aria-haspopup={look.opens ?? "listbox"}
          aria-expanded={open === part}
          onClick={() => onOpen(part)}
          className={`${CHIP} ${PRESS} ${PRESS_AREA} ${LINE} ${INK} ${
            isAdd ? "flex-row-reverse border-dashed" : ""
          }`}
        >
          <span className="min-w-0 break-words">{look.label}</span>
          <Icon
            name={look.icon}
            className={`shrink-0 ${isAdd ? "size-3 md:size-6 md:-my-1" : "size-3 md:size-4"}`}
          />
        </button>
        {open === part ? panel : null}
      </span>
    );
  };

  const removableChip = (
    { id, label }: CommunityCardAnswer,
    onRemove: (_id: string) => void,
  ) => (
    <span key={id} className={`${CHIP} ${LINE} ${INK}`}>
      <span className="min-w-0 break-words">{label}</span>
      <button
        type="button"
        aria-label={copy.remove.replace("{answer}", label)}
        onClick={() => onRemove(id)}
        className={`relative flex size-3 shrink-0 items-center justify-center rounded-full before:absolute before:-inset-4 md:size-4 md:before:-inset-[14px] ${PRESS}`}
      >
        <Icon name="close" className="size-3 md:size-4" />
      </button>
    </span>
  );

  const [mainKind, ...otherKinds] = answers.kinds;
  const setupCount = answers.setup.length;
  const setupCountLabel =
    setupCount === 1
      ? copy.oneIsTrue
      : copy.areTrue.replace("{count}", String(setupCount));
  const chips =
    "flex flex-wrap items-start gap-[6px] md:gap-[var(--space-200)]";

  return (
    <article
      aria-label={answers.name}
      className="w-full rounded-[var(--radius-500)] bg-[var(--color-teal-teal50,#c9fef9)] px-[var(--space-400)] py-[var(--space-200)] max-[359px]:px-[var(--space-300)] md:px-[var(--space-600)] md:py-[var(--space-300)]"
    >
      <div
        className={`grid min-h-[97.5px] grid-cols-[105px_minmax(0,1fr)] border-b-[1.5px] md:min-h-[127.5px] md:grid-cols-[138px_minmax(0,1fr)] ${LINE}`}
      >
        <div className="relative size-[72px] self-start pt-[10px] md:size-[106px] md:pt-[8px]">
          <div
            className={`flex size-[72px] items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-default-primary)] text-[24px] font-medium leading-[28px] text-[color:var(--color-content-default-primary)] transition-opacity md:size-[106px] ${logoBusy ? "opacity-50" : ""}`}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob or same-origin upload URL
              <img
                src={logoUrl}
                alt={answers.name}
                className="size-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{initials}</span>
            )}
          </div>
          <button
            type="button"
            id={communityCardOpenerId("logo")}
            aria-label={logoUrl ? copy.editLogo : copy.addLogo}
            aria-haspopup={logoUrl ? "menu" : undefined}
            aria-expanded={logoUrl ? open === "logo" : undefined}
            aria-busy={logoBusy || undefined}
            onClick={() => onOpen("logo")}
            className={`absolute -right-3 top-[54px] flex h-[30px] w-[34px] items-center justify-center rounded-full border-[1.5px] bg-[var(--color-teal-teal50,#c9fef9)] before:absolute before:-inset-x-[7px] before:-inset-y-[9px] md:top-[81px] md:h-[36px] md:w-[40px] md:before:-inset-x-1 md:before:-inset-y-1.5 ${PRESS} ${LINE} ${INK} hover:bg-[color-mix(in_srgb,var(--color-teal-teal50)_95%,black)] active:bg-[color-mix(in_srgb,var(--color-teal-teal50)_90%,black)]`}
          >
            <Icon name="edit" size={16} />
          </button>
          {open === "logo" ? panel : null}
        </div>
        <div
          className={`flex min-w-0 flex-col justify-center border-l-[1.5px] pl-[var(--space-300)] md:pl-[var(--space-600)] ${LINE}`}
        >
          <div
            className={`${TEXT_COLUMN} flex min-h-full flex-col justify-center`}
          >
            {open === "name" && inlineEdit ? (
              inlineEdit
            ) : (
              <>
                <h2 className={COMMUNITY_CARD_NAME_TEXT}>{answers.name}</h2>
                <PencilButton
                  part="name"
                  label={copy.editName}
                  onOpen={onOpen}
                />
              </>
            )}
            {open === "name" ? panel : null}
          </div>
        </div>
      </div>

      <CardRow
        part="description"
        label={copy.whatWeDo}
        className={answers.description ? "py-[10px] md:py-[14px]" : undefined}
        labelClassName={`max-md:sr-only ${
          answers.description ? "leading-[24px]" : "leading-[36px]"
        }`}
      >
        {answers.description || (open === "description" && inlineEdit) ? (
          <div className={TEXT_COLUMN}>
            {open === "description" && inlineEdit ? (
              inlineEdit
            ) : (
              <>
                <p className={COMMUNITY_CARD_DESCRIPTION_TEXT}>
                  {answers.description}
                </p>
                <PencilButton
                  part="description"
                  label={copy.editDescription}
                  onOpen={onOpen}
                />
              </>
            )}
            {open === "description" ? panel : null}
          </div>
        ) : (
          <div className={chips}>
            {chip("description", {
              label: copy.addDescription,
              icon: "add",
              opens: "dialog",
            })}
          </div>
        )}
      </CardRow>

      <CardRow part="kind" label={copy.kind}>
        <div className={chips}>
          {mainKind
            ? chip("kind", {
                label: mainKind.label,
                name: copy.changeKind.replace("{answer}", mainKind.label),
                icon: "expand_more",
              })
            : chip("kind", { label: copy.addKind, icon: "add" })}
          {otherKinds.map((kind) => removableChip(kind, onRemoveKind))}
          {mainKind && canAddKind
            ? chip("addKind", {
                label: copy.addAnotherKind,
                name: copy.addAnotherKindFull,
                icon: "add",
              })
            : null}
        </div>
      </CardRow>

      <CardRow part="place" label={copy.place}>
        <div className={chips}>
          {answers.place
            ? chip("place", {
                label: answers.place,
                name: copy.editPlace,
                icon: "edit",
                opens: "dialog",
              })
            : chip("place", {
                label: copy.addPlace,
                icon: "add",
                opens: "dialog",
              })}
          {answers.scales.length > 0
            ? answers.scales.map((scale) =>
                chip(`scale:${scale.id}`, {
                  label: scale.label,
                  name: copy.changeScale.replace("{answer}", scale.label),
                  icon: "expand_more",
                }),
              )
            : chip("scale", { label: copy.addScale, icon: "add" })}
        </div>
      </CardRow>

      <CardRow part="people" label={copy.people}>
        <div className={chips}>
          {answers.size
            ? chip("size", {
                label: answers.size.label,
                name: copy.changeSize.replace("{answer}", answers.size.label),
                icon: "expand_more",
              })
            : chip("size", { label: copy.addSize, icon: "add" })}
          {answers.maturity
            ? chip("stage", {
                label: answers.maturity.label,
                name: copy.changeStage.replace(
                  "{answer}",
                  answers.maturity.label,
                ),
                icon: "expand_more",
              })
            : chip("stage", { label: copy.addStage, icon: "add" })}
        </div>
      </CardRow>

      <CardRow part="setup" label={copy.goodToKnow}>
        <div className={chips}>
          {mdUp
            ? answers.setup.map((answer) =>
                chip(`setup:${answer.id}`, {
                  label: answer.label,
                  name: copy.changeGoodToKnow.replace("{answer}", answer.label),
                  icon: "expand_more",
                  opens: "dialog",
                }),
              )
            : null}
          {!mdUp && setupCount > 0
            ? chip("setup", {
                label: setupCountLabel,
                name: copy.changeGoodToKnow.replace(
                  "{answer}",
                  setupCountLabel,
                ),
                icon: "expand_more",
                opens: "dialog",
              })
            : chip("setup", {
                label: copy.addGoodToKnow,
                name: copy.addGoodToKnowFull,
                icon: "add",
                opens: "dialog",
              })}
        </div>
      </CardRow>
    </article>
  );
}
