/** Reads the HTML the earlier site kept its oldest Rules in. Only words come out. */

const TAG =
  /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
const ATTRIBUTE =
  /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const VOID_TAGS = new Set(["br", "hr", "img", "input", "link", "meta", "wbr"]);
const HIDDEN_TAGS = new Set(["script", "style", "template", "noscript"]);
const BLOCK_TAGS = new Set(
  "address article blockquote div dl h1 h2 h3 h4 h5 h6 hr ol p pre section table ul".split(
    " ",
  ),
);
const LINE_TAGS = new Set(["br", "dd", "dt", "li", "tr"]);
const MAX_DEPTH = 200;

const ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  bdquo: "\u201e",
  commat: "@",
  gt: ">",
  ldquo: "\u201c",
  lt: "<",
  nbsp: " ",
  period: ".",
  quot: '"',
  rdquo: "\u201d",
  shy: "\u00ad",
};

/** Browsers read a number without its semicolon too. */
export function decodeEntities(text: string): string {
  return text.replace(
    /&(?:#x([0-9a-f]{1,32});?|#(\d{1,32});?|([a-z]{2,6});)/gi,
    (whole, hex?: string, decimal?: string, name?: string) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? whole;
      const code = hex ? parseInt(hex, 16) : Number(decimal);
      return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    },
  );
}

type Element = {
  tag: string;
  attributes: Record<string, string>;
  children: (Element | string)[];
};

function readAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const [, name, double, single, bare] of source.matchAll(ATTRIBUTE)) {
    attributes[name.toLowerCase()] ??= decodeEntities(
      double ?? single ?? bare ?? "",
    );
  }
  return attributes;
}

function readHtml(html: string): Element {
  const root: Element = { tag: "", attributes: {}, children: [] };
  const open = [root];
  let from = 0;
  const addText = (text: string) => {
    if (text) open[open.length - 1].children.push(decodeEntities(text));
  };
  for (const match of html.matchAll(TAG)) {
    addText(html.slice(from, match.index));
    from = match.index + match[0].length;
    const [, closing, name, attributes] = match;
    if (!name) continue;
    const tag = name.toLowerCase();
    if (closing) {
      const at = open.findLastIndex((element) => element.tag === tag);
      if (at > 0) open.length = at;
      continue;
    }
    const element = {
      tag,
      attributes: readAttributes(attributes),
      children: [],
    };
    open[open.length - 1].children.push(element);
    if (VOID_TAGS.has(tag)) continue;
    if (open.length > MAX_DEPTH) throw new Error("Too deeply nested.");
    open.push(element);
  }
  addText(html.slice(from));
  return root;
}

function wordsIn(element: Element, skip?: (_: Element) => boolean): string {
  if (HIDDEN_TAGS.has(element.tag)) return "";
  const words = element.children
    .map((child) => {
      if (typeof child === "string") return child.replace(/\s+/g, " ");
      return skip?.(child) ? "" : wordsIn(child, skip);
    })
    .join("");
  if (LINE_TAGS.has(element.tag)) return `${words}\n`;
  if (BLOCK_TAGS.has(element.tag)) return `\n\n${words}\n\n`;
  const { href } = element.attributes;
  if (element.tag === "a" && /^https?:\/\//i.test(href ?? "")) {
    return words.includes(href) ? words : `${words} (${href})`;
  }
  return words;
}

/** The words of a piece of HTML, with a blank line between paragraphs. */
export function htmlWords(html: string): string {
  return wordsIn(readHtml(html));
}

export type HtmlModule = { name: string; text: string; modules: HtmlModule[] };

const isModule = (element: Element) =>
  element.attributes.class?.trim().split(/\s+/)[0] === "module";

function modulesIn(element: Element): HtmlModule[] {
  return element.children.flatMap((child) => {
    if (typeof child === "string") return [];
    if (!isModule(child)) return modulesIn(child);
    const name = child.children.find(
      (inner): inner is Element =>
        typeof inner !== "string" && inner.attributes.id === "module-name",
    );
    return {
      name: name ? wordsIn(name) : wordsIn(child, isModule),
      // The old page took tags out of this attribute and kept its line breaks.
      text: (name?.attributes.title ?? "")
        .replace(/<br ?\/?>/gi, "\n")
        .replace(/<\/?[a-z][^>]*>/gi, ""),
      modules: modulesIn(child),
    };
  });
}

/** The parts of a Rule, then any words that stand outside all of them. */
export function readHtmlModules(html: string): HtmlModule[] {
  const root = readHtml(html);
  const outside = wordsIn(root, isModule).trim();
  return [
    ...modulesIn(root),
    ...(outside ? [{ name: "", text: outside, modules: [] }] : []),
  ];
}
