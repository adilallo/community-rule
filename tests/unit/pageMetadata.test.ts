import type { Metadata } from "next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import metadataMessages from "../../messages/en/metadata.json";
import {
  NO_INDEX_ROBOTS,
  NOT_FOUND_METADATA,
  buildRobots,
} from "../../lib/siteMetadata";

const getReadablePublishedRuleMock = vi.fn();
const getRuleTemplateBySlugMock = vi.fn();
const getInviteViewMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/publishedRules", () => ({
  getReadablePublishedRule: (...args: unknown[]) =>
    getReadablePublishedRuleMock(...args),
  getAcceptedStakeholderInviteView: (...args: unknown[]) =>
    getInviteViewMock(...args),
}));
vi.mock("../../lib/server/session", () => ({
  getSessionUser: async () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: getSessionUserMock(),
    isInviteSession: false,
  }),
}));
vi.mock("../../lib/server/ruleTemplates", () => ({
  getRuleTemplateBySlug: (...args: unknown[]) =>
    getRuleTemplateBySlugMock(...args),
}));

import { metadata as notFoundMetadata } from "../../app/not-found";
import { metadata as marketingNotFoundMetadata } from "../../app/(marketing)/not-found";
import { metadata as appNotFoundMetadata } from "../../app/(app)/not-found";
import { metadata as adminNotFoundMetadata } from "../../app/(admin)/not-found";
import { metadata as caseStudyNotFoundMetadata } from "../../app/(marketing-case-study)/not-found";
import { generateMetadata as caseStudyRuleMetadata } from "../../app/(marketing-case-study)/use-cases/[slug]/rule/page";
import { generateMetadata as inviteMetadata } from "../../app/(app)/invite/[ruleId]/page";
import { generateMetadata as createStepMetadata } from "../../app/(app)/create/[screenId]/page";
import { generateMetadata as monitorMetadata } from "../../app/(admin)/monitor/page";
import { generateMetadata as ruleCountsMetadata } from "../../app/(admin)/rule-counts/page";
import { generateMetadata as weeklyCountsMetadata } from "../../app/(admin)/weekly-counts/page";
import { generateMetadata as workshopInquiriesMetadata } from "../../app/(admin)/workshop-inquiries/page";
import { generateMetadata as blogMetadata } from "../../app/(marketing)/blog/[slug]/page";
import { generateMetadata as useCaseMetadata } from "../../app/(marketing)/use-cases/[slug]/page";
import { generateMetadata as ruleMetadata } from "../../app/(marketing)/rules/[id]/page";
import { metadata as templatesMetadata } from "../../app/(marketing)/templates/page";
import { metadata as createTemplatesMetadata } from "../../app/(app)/create/templates/page";
import { metadata as createMetadata } from "../../app/(app)/create/layout";
import { metadata as loginMetadata } from "../../app/(app)/login/layout";
import { generateMetadata as templateReviewMetadata } from "../../app/(app)/create/review-template/[slug]/layout";

const missing = { params: Promise.resolve({ slug: "no-such-page" }) };
const consensus = {
  id: "t",
  slug: "consensus",
  title: "Consensus",
  category: null,
  description: "Members decide together.",
  body: { sections: [] },
  sortOrder: 1,
  featured: true,
};
const consensusMetadata = () =>
  templateReviewMetadata({
    children: null,
    params: Promise.resolve({ slug: "consensus" }),
  });
const ruleParams = { params: Promise.resolve({ id: "rule-1" }) };

function rule(isListed: boolean) {
  return {
    rule: { id: "rule-1", title: "QA Tenants Union", summary: null, isListed },
  };
}

beforeEach(() => {
  getReadablePublishedRuleMock.mockReset();
  getRuleTemplateBySlugMock.mockReset();
  getInviteViewMock.mockReset().mockResolvedValue(null);
  getSessionUserMock.mockReset().mockReturnValue(null);
});

describe("pages that search must not list", () => {
  it("says the same on every missing page", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(null);
    getRuleTemplateBySlugMock.mockResolvedValue(null);
    getSessionUserMock.mockReturnValue({ id: "u1", email: "a@example.org" });
    vi.stubEnv("NODE_ENV", "production");
    const pages: Record<string, Metadata> = {
      root: notFoundMetadata,
      marketing: marketingNotFoundMetadata,
      app: appNotFoundMetadata,
      admin: adminNotFoundMetadata,
      caseStudy: caseStudyNotFoundMetadata,
      blog: await blogMetadata(missing),
      useCase: await useCaseMetadata(missing),
      useCaseRule: await caseStudyRuleMetadata(missing),
      rule: await ruleMetadata(ruleParams),
      invite: await inviteMetadata({
        params: Promise.resolve({ ruleId: "nope" }),
        searchParams: Promise.resolve({}),
      }),
      createStep: await createStepMetadata({
        params: Promise.resolve({ screenId: "nope" }),
      }),
      monitor: await monitorMetadata(),
      ruleCounts: await ruleCountsMetadata(),
      weeklyCounts: await weeklyCountsMetadata(),
      workshopInquiries: await workshopInquiriesMetadata(),
    };
    vi.unstubAllEnvs();
    for (const [name, page] of Object.entries(pages)) {
      expect(page, name).toEqual(NOT_FOUND_METADATA);
    }
  });

  it("says noindex itself on a missing template, where Next adds none", async () => {
    getRuleTemplateBySlugMock.mockResolvedValue(null);
    expect(
      await templateReviewMetadata({ children: null, ...missing }),
    ).toEqual({ ...NOT_FOUND_METADATA, robots: { index: false } });
  });

  it("does not call a page missing when the lookup failed", async () => {
    const down = new Error("unavailable");
    getReadablePublishedRuleMock.mockRejectedValue(down);
    getRuleTemplateBySlugMock.mockRejectedValue(down);
    await expect(ruleMetadata(ruleParams)).rejects.toThrow("unavailable");
    expect(getReadablePublishedRuleMock).toHaveBeenCalledWith(
      expect.objectContaining({ throwOnFailedLookup: true }),
    );
    await expect(
      templateReviewMetadata({ children: null, ...missing }),
    ).rejects.toThrow("unavailable");
  });

  it("marks a private or shared-by-link Rule noindex, and leaves a public one alone", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(rule(false));
    expect((await ruleMetadata(ruleParams)).robots).toEqual(NO_INDEX_ROBOTS);

    getReadablePublishedRuleMock.mockResolvedValue(rule(true));
    expect((await ruleMetadata(ruleParams)).robots).toBeUndefined();
  });

  it("lets search list a template's page", async () => {
    getRuleTemplateBySlugMock.mockResolvedValue(consensus);
    expect((await consensusMetadata()).robots).toEqual({
      index: true,
      follow: true,
    });
  });

  it("keeps staging closed to search whatever a page says about itself", () => {
    const { rules } = buildRobots("staging.communityrule.info");
    expect(rules).toContainEqual({
      userAgent: "*",
      allow: "/r/",
      disallow: "/",
    });
  });
});

describe("titles and share images", () => {
  it("passes the site name on to the pages under /create and /login", () => {
    expect(createMetadata.title).toEqual({
      default: metadataMessages.create.title,
      template: "%s — CommunityRule",
    });
    expect(loginMetadata.title).toEqual({
      default: metadataMessages.login.title,
      template: "%s — CommunityRule",
    });
  });

  it("names a template's page after the template", async () => {
    getRuleTemplateBySlugMock.mockResolvedValue(consensus);
    expect((await consensusMetadata()).title).toBe("Consensus template");
  });

  it("uses the one share image on both templates pages", () => {
    for (const page of [templatesMetadata, createTemplatesMetadata]) {
      expect(page.openGraph?.images).toEqual([
        expect.objectContaining({ url: "/assets/marketing/og-image.png" }),
      ]);
    }
  });
});
