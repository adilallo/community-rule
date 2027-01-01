import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { Suspense } from "react";
import messages from "../../messages/en/index";
import { getTranslation } from "../../lib/i18n/getTranslation";
import { loadRuleInThisBrowser } from "../../lib/server/ruleInThisBrowser";
import { loadStoredTeamRuleSections } from "../../lib/server/teamRule";
import { routeMetadata } from "../../lib/siteMetadata";
import HeroBanner from "../components/sections/HeroBanner";
import AskOrganizer from "../components/sections/AskOrganizer";
import { AccountDeletedMessage } from "./_components/AccountDeletedMessage";
import { MarketingRuleStackSection } from "./_components/MarketingRuleStackSection";
import { RuleInThisBrowser } from "./_components/RuleInThisBrowser";
import { RuleInThisBrowserRefresh } from "./_components/RuleInThisBrowserRefresh";
import { SaveLinkSentMessage } from "./_components/SaveLinkSentMessage";

export const metadata: Metadata = routeMetadata("/", {
  title: { absolute: messages.metadata.home.title },
  description: messages.metadata.home.description,
  openGraph: {
    title: messages.metadata.home.title,
    description: messages.metadata.home.description,
  },
  twitter: {
    title: messages.metadata.home.title,
    description: messages.metadata.home.description,
  },
});

// Code split below-the-fold components to reduce initial bundle size
const LogoWall = dynamic(() => import("../components/sections/LogoWall"), {
  loading: () => <section className="py-[var(--space-800)] min-h-[200px]" />,
  ssr: true,
});

const CardSteps = dynamic(() => import("../components/sections/CardSteps"), {
  loading: () => <section className="py-[var(--space-800)] min-h-[300px]" />,
  ssr: true,
});

const FeatureGrid = dynamic(
  () => import("../components/sections/FeatureGrid"),
  {
    loading: () => <section className="py-[var(--space-800)] min-h-[500px]" />,
    ssr: true,
  },
);

const QuoteBlock = dynamic(() => import("../components/sections/QuoteBlock"), {
  loading: () => <section className="py-[var(--space-800)] min-h-[300px]" />,
  ssr: true,
});

export default async function Page() {
  const rule = await loadRuleInThisBrowser();

  // Use direct message access for server components
  // This maintains type safety without requiring external i18n libraries
  const t = (key: string) => getTranslation(messages, key);

  const heroBannerData = {
    title: t("pages.home.heroBanner.title"),
    subtitle: t("pages.home.heroBanner.subtitle"),
    description: t("pages.home.heroBanner.description"),
  };

  const cardStepsData = {
    title: t("pages.home.cardSteps.title"),
    subtitle: t("pages.home.cardSteps.subtitle"),
    steps: [
      {
        text: t("pages.home.cardSteps.cards.card1.text"),
      },
      {
        text: t("pages.home.cardSteps.cards.card2.text"),
      },
      {
        text: t("pages.home.cardSteps.cards.card3.text"),
      },
    ],
    seeHowItWorksHref: t("cardSteps.buttons.seeHowItWorksHref"),
  };

  const featureGridData = {
    title: t("pages.home.featureGrid.title"),
    subtitle: t("pages.home.featureGrid.subtitle"),
  };

  const askOrganizerData = {
    title: t("pages.home.askOrganizer.title"),
    subtitle: t("pages.home.askOrganizer.subtitle"),
    buttonText: t("pages.home.askOrganizer.buttonText"),
  };

  return (
    <div>
      <HeroBanner
        {...heroBannerData}
        storedRuleSections={loadStoredTeamRuleSections()}
        notice={
          rule ? (
            <RuleInThisBrowser
              rule={rule}
              description={t("pages.home.ruleInThisBrowser.description")}
              openLabel={t("pages.home.ruleInThisBrowser.openButton")}
            />
          ) : null
        }
      />
      <LogoWall />
      <CardSteps {...cardStepsData} />
      <Suspense fallback={<section className="section-space min-h-[400px]" />}>
        <MarketingRuleStackSection />
      </Suspense>
      <FeatureGrid {...featureGridData} />
      <QuoteBlock />
      <AskOrganizer {...askOrganizerData} />
      <RuleInThisBrowserRefresh
        answerId={randomUUID()}
        isShown={rule !== null}
      />
      <AccountDeletedMessage />
      <SaveLinkSentMessage
        title={t("create.community.communitySave.message.checkTitle")}
        description={t("create.community.communitySave.message.sent")}
      />
    </div>
  );
}
