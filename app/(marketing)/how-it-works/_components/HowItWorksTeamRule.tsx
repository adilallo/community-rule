"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Rule from "../../../components/cards/Rule";
import type { Category } from "../../../components/cards/Rule";
import type { CommunityRuleSection } from "../../../components/type/CommunityRule";
import {
  TeamRuleFullOverlay,
  TeamRulePartOverlay,
  type TeamRulePartOverlayModel,
} from "../../../components/sections/HeroBanner/HeroTeamRuleOverlays";
import { useMessages } from "../../../contexts/MessagesContext";
import {
  fetchListedPublishedRules,
  fetchPublishedRuleDetail,
} from "../../../../lib/create/api";
import {
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../../../lib/create/teamRule";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import { HOW_IT_WORKS_RULE_CARD_ID } from "../../../../lib/howItWorksGuide";
import type howItWorksPage from "../../../../messages/en/pages/howItWorks.json";

type HowItWorksMessages = typeof howItWorksPage;

function chipsFromLabels(
  labels: string[],
  onChipClick: (categoryName: string, chipId: string) => void,
  categoryName: string,
  chipSelectAriaLabel: string,
): Category {
  return {
    name: categoryName,
    onChipClick,
    chipSelectAriaLabel,
    chipOptions: labels.map((label) => ({
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      label,
      state: "unselected" as const,
    })),
  };
}

function chipKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function entryMatchesChip(entryTitle: string, chipId: string): boolean {
  const titleKey = chipKey(entryTitle);
  if (!chipId || !titleKey) return false;
  if (titleKey === chipId) return true;
  return titleKey.startsWith(`${chipId}-`) || chipId.startsWith(`${titleKey}-`);
}

function entryForChip(
  entries: CommunityRuleSection["entries"],
  chipId: string,
) {
  const matches = entries.filter((item) => entryMatchesChip(item.title, chipId));
  if (matches.length <= 1) return matches[0];
  return matches.reduce((best, item) => {
    const bestDelta = Math.abs(chipKey(best.title).length - chipId.length);
    const itemDelta = Math.abs(chipKey(item.title).length - chipId.length);
    return itemDelta < bestDelta ? item : best;
  });
}

function partFromSections(
  sections: CommunityRuleSection[],
  categoryName: string,
  chipId: string,
  chipLabel: string,
  forkabilityBody: string,
): TeamRulePartOverlayModel {
  const section = sections.find(
    (item) => item.categoryName.toLowerCase() === categoryName.toLowerCase(),
  );
  const entry = entryForChip(section?.entries ?? [], chipId);
  const isValues = categoryName.toLowerCase() === "values";
  const isForkability = chipId === "forkability";
  const bodyFromEntry =
    entry?.body?.trim() ||
    entry?.blocks?.find((block) => block.body.trim().length > 0)?.body.trim() ||
    "";
  const signals =
    isValues && !isForkability
      ? entry?.blocks?.find((block) => /slip|signal/i.test(block.label))?.body
      : undefined;
  return {
    part: categoryName.toUpperCase(),
    title: chipLabel,
    body:
      isForkability && forkabilityBody.trim().length > 0
        ? forkabilityBody
        : bodyFromEntry,
    ...(signals?.trim() ? { signals: signals.trim() } : {}),
  };
}

export default function HowItWorksTeamRule({
  page,
}: {
  page: HowItWorksMessages;
}) {
  const messages = useMessages();
  const { teamRule } = page;
  const [fullRuleOpen, setFullRuleOpen] = useState(false);
  const [partOverlay, setPartOverlay] =
    useState<TeamRulePartOverlayModel | null>(null);
  const [liveSections, setLiveSections] = useState<
    CommunityRuleSection[] | null
  >(null);

  const fixture = useMemo(() => buildAdoptedTeamRule(), []);
  const fixtureSections = useMemo(
    () => parsePublishedDocumentForCommunityRuleDisplay(fixture.document),
    [fixture],
  );
  const displaySections = liveSections ?? fixtureSections;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const listed = await fetchListedPublishedRules();
      if (cancelled || !listed) return;
      const match = listed.find((rule) => rule.title === TEAM_RULE_TITLE);
      if (!match) return;
      const detail = await fetchPublishedRuleDetail(match.id);
      if (cancelled || !detail) return;
      setLiveSections(
        parsePublishedDocumentForCommunityRuleDisplay(detail.rule.document),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenPart = useCallback(
    (categoryName: string, chipId: string) => {
      const group = [
        teamRule.categories.values,
        teamRule.categories.communication,
        teamRule.categories.membership,
        teamRule.categories.decisionMaking,
        teamRule.categories.conflictManagement,
      ].find((item) => item.name === categoryName);
      const label =
        group?.chips.find(
          (chip) => chip.toLowerCase().replace(/[^a-z0-9]+/g, "-") === chipId,
        ) ?? chipId;
      setPartOverlay(
        partFromSections(
          displaySections,
          categoryName,
          chipId,
          label,
          messages.heroBanner.forkabilityBody,
        ),
      );
    },
    [displaySections, messages.heroBanner.forkabilityBody, teamRule.categories],
  );

  const ruleCategories = useMemo<Category[]>(() => {
    const groups = teamRule.categories;
    return [
      groups.values,
      groups.communication,
      groups.membership,
      groups.decisionMaking,
      groups.conflictManagement,
    ].map((group) =>
      chipsFromLabels(
        group.chips,
        handleOpenPart,
        group.name,
        messages.heroBanner.openPartAriaLabel,
      ),
    );
  }, [handleOpenPart, messages.heroBanner.openPartAriaLabel, teamRule.categories]);

  const ruleAriaLabel = messages.heroBanner.openRuleAriaLabel.replace(
    "{title}",
    teamRule.title,
  );

  return (
    <>
      <figure
        id={HOW_IT_WORKS_RULE_CARD_ID}
        className="flex w-full flex-col gap-[var(--space-300)]"
      >
        <div
          className="flex justify-center overflow-clip rounded-[var(--radius-400)] border border-[color-mix(in_srgb,var(--color-content-default-primary)_30%,transparent)] px-[var(--space-400)] py-[var(--space-600)]"
          onClick={(event) => {
            if (
              (event.target as HTMLElement).closest(
                "button:not([data-hero-open-rule])",
              )
            ) {
              return;
            }
            setFullRuleOpen(true);
          }}
        >
          <button
            type="button"
            className="sr-only"
            data-hero-open-rule=""
            onClick={(event) => {
              event.stopPropagation();
              setFullRuleOpen(true);
            }}
          >
            {ruleAriaLabel}
          </button>
          <Rule
            title={teamRule.title}
            description={teamRule.description}
            expanded
            size="L"
            fluidWidth
            interactive={false}
            hideCategoryAddButton
            descriptionAtBottom
            backgroundColor="bg-[var(--color-surface-invert-brand-primary)]"
            className="w-full max-w-[400px]"
            categories={ruleCategories}
            icon={
              // eslint-disable-next-line @next/next/no-img-element -- decorative brand mark beside the title
              <img
                src={getAssetPath(ASSETS.LOGO)}
                alt=""
                width={88}
                height={88}
                className="forced-mark size-full object-contain brightness-0"
                role="presentation"
              />
            }
          />
        </div>
        <figcaption className="text-small-paragraph sm:text-medium-paragraph lg:text-large-paragraph">
          {teamRule.caption}
        </figcaption>
      </figure>
      <TeamRulePartOverlay
        part={partOverlay}
        onClose={() => setPartOverlay(null)}
      />
      <TeamRuleFullOverlay
        open={fullRuleOpen}
        title={teamRule.title}
        description={teamRule.description}
        sections={displaySections}
        onClose={() => setFullRuleOpen(false)}
      />
    </>
  );
}
