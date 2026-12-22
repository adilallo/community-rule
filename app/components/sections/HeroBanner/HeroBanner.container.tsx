"use client";

/**
 * Figma: "Section / Hero Banner" (18477:15473)
 */

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMessages, useTranslation } from "../../../contexts/MessagesContext";
import { createRuleEntryPath } from "../../../(app)/create/utils/createRuleEntry";
import type { Category } from "../../cards/Rule";
import type { CommunityRuleSection } from "../../type/CommunityRule";
import {
  fetchListedPublishedRules,
  fetchPublishedRuleDetail,
} from "../../../../lib/create/api";
import {
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../../../lib/create/teamRule";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import HeroBannerView from "./HeroBanner.view";
import type { HeroBannerProps } from "./HeroBanner.types";
import type { TeamRulePartOverlayModel } from "./HeroTeamRuleOverlays";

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

function sectionsFromDocument(document: unknown): CommunityRuleSection[] {
  return parsePublishedDocumentForCommunityRuleDisplay(document);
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

const HeroBannerContainer = memo<HeroBannerProps>(
  ({ title, subtitle, description }) => {
    const router = useRouter();
    const messages = useMessages();
    const tHome = useTranslation("pages.home.heroBanner");
    const tHero = useTranslation("heroBanner");

    const [fullRuleOpen, setFullRuleOpen] = useState(false);
    const [partOverlay, setPartOverlay] =
      useState<TeamRulePartOverlayModel | null>(null);
    const [liveSections, setLiveSections] = useState<
      CommunityRuleSection[] | null
    >(null);

    const fixture = useMemo(() => buildAdoptedTeamRule(), []);
    const fixtureSections = useMemo(
      () => sectionsFromDocument(fixture.document),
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
        setLiveSections(sectionsFromDocument(detail.rule.document));
      })();
      return () => {
        cancelled = true;
      };
    }, []);

    const handleCreateRule = useCallback(() => {
      router.push(createRuleEntryPath());
    }, [router]);

    const handleOpenPart = useCallback(
      (categoryName: string, chipId: string) => {
        const group = [
          messages.heroBanner.ruleCard.categories.values,
          messages.heroBanner.ruleCard.categories.communication,
          messages.heroBanner.ruleCard.categories.membership,
          messages.heroBanner.ruleCard.categories.decisionMaking,
          messages.heroBanner.ruleCard.categories.conflictManagement,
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
      [displaySections, messages],
    );

    const ruleCategories = useMemo<Category[]>(() => {
      const groups = messages.heroBanner.ruleCard.categories;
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
    }, [handleOpenPart, messages]);

    const ruleTitle = tHero("ruleCard.title");

    return (
      <HeroBannerView
        title={title ?? tHome("title")}
        subtitle={subtitle ?? tHome("subtitle")}
        description={description ?? tHome("description")}
        facilitatorCta={tHero("facilitatorCta")}
        facilitatorHref={tHero("facilitatorHref")}
        createRuleCta={tHero("createRuleCta")}
        onCreateRule={handleCreateRule}
        ruleTitle={ruleTitle}
        ruleDescription={tHero("ruleCard.description")}
        ruleCategories={ruleCategories}
        ruleAriaLabel={tHero("openRuleAriaLabel").replace("{title}", ruleTitle)}
        onOpenRule={() => setFullRuleOpen(true)}
        fullRuleOpen={fullRuleOpen}
        fullRuleSections={displaySections}
        onCloseFullRule={() => setFullRuleOpen(false)}
        partOverlay={partOverlay}
        onClosePart={() => setPartOverlay(null)}
      />
    );
  },
);

HeroBannerContainer.displayName = "HeroBanner";

export default HeroBannerContainer;
