/**
 * Where the addresses of the earlier CommunityRule site lead. An address left
 * out gives Page not found. `next.config.mjs` reads this, so it is not TypeScript.
 */

const BOOKLET = "/assets/marketing/governance-booklet.pdf";

/** Each template by its old name. Older links spell some with an underscore. */
const TEMPLATE_BY_OLD_NAME = {
  "benevolent-dictator": "benevolent-dictator",
  benevolent_dictator: "benevolent-dictator",
  circles: "consensus-clusters",
  consensus: "consensus",
  "do-ocracy": "do-ocracy",
  "elected-board": "elected-board",
  elected_board: "elected-board",
  jury: "sortition-jury",
  petition: "petition",
  "self-appointed-board": "self-appointed-board",
  "self-appointed_board": "self-appointed-board",
};

/** The page of each template, by its old name. */
export const TEMPLATE_PAGE_BY_OLD_NAME = new Map(
  Object.entries(TEMPLATE_BY_OLD_NAME).map(([oldName, slug]) => [
    oldName,
    `/create/review-template/${slug}`,
  ]),
);

/**
 * `/create?r=<number>` showed a saved Rule. A redirect here would take `?r=`
 * along to the new address, so a route answers these links.
 */
export const OLD_RULE_LINKS = {
  source: "/create",
  has: [{ type: "query", key: "r" }],
  destination: "/api/old-rule-link",
};

const templatePages = [...TEMPLATE_PAGE_BY_OLD_NAME].flatMap(([oldName, page]) =>
  [
    `/templates/${oldName}`,
    `/templates/${oldName}.html`,
    // `/rules/<id>` and `/create/<step>` are in use, so only these names.
    `/rules/${oldName}`,
    `/rule/${oldName}`,
    `/create/${oldName}`,
  ].map((source) => ({ source, destination: page })),
);

const pages = [
  ["/rules", "/templates"],
  ["/rules/trias-politica", "/templates"],
  ["/template", "/templates"],
  ["/templates/trias-politica", "/templates"],
  ["/templates/trias_politica", "/templates"],
  ["/modules", "/templates"],
  ["/modules/:name", "/templates"],
  ["/library", "/learn"],
  ["/guides", "/learn"],
  ["/guides/mutual-aid", "/learn"],
  ["/guides/git-repo", "/learn"],
  ["/guides/first-rule", "/how-it-works"],
  ["/guides/governance-workshop", "/how-it-works"],
  ["/guides/modules", "/how-it-works"],
  ["/guides/publish-rule", "/how-it-works"],
  ["/about/faq", "/learn#faq"],
  ["/contribute", "/about"],
  ["/rule-builder", "/create"],
  ["/rule-picker", "/create"],
  ["/rule-writer", "/create"],
  ["/book", BOOKLET],
  ["/assets/book/gov-booklet-MASTER.pdf", BOOKLET],
  ["/assets/book/gov-booklet-MASTER-print.pdf", BOOKLET],
].map(([source, destination]) => ({ source, destination }));

export const OLD_SITE_REDIRECTS = [...templatePages, ...pages].map(
  (redirect) => ({ ...redirect, permanent: true }),
);
