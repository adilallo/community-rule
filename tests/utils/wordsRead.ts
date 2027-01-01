import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import messages from "../../messages/en/index";

const ROUTE_FILE =
  /(^|\/)(page|layout|template|loading|error|not-found|default)\.tsx$/;
const ENDINGS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

/** Every file under `folder` that Next.js draws an address from. */
export function routeFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => ROUTE_FILE.test(file))
    .map((file) => path.join(folder, file));
}

/** The words at a dotted path, or `undefined`. */
export function wordsAt(bundle: unknown, key: string): unknown {
  return key
    .split(".")
    .filter(Boolean)
    .reduce<unknown>(
      (value, step) => (value as Record<string, unknown> | undefined)?.[step],
      bundle,
    );
}

const FOLDERS = [
  "pages",
  "modals",
  "create",
  "create.community",
  "create.customRule",
  "create.reviewAndComplete",
];

/** The dotted path of every JSON file in `bundle`. */
export function setsIn(bundle: object, at = ""): string[] {
  return Object.entries(bundle).flatMap(([name, value]) => {
    const key = join(at, name);
    return FOLDERS.includes(key) ? setsIn(value as object, key) : [key];
  });
}

function parse(file: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}

function visit(node: ts.Node, each: (_node: ts.Node) => void): void {
  each(node);
  node.forEachChild((child) => visit(child, each));
}

function importedFiles(source: ts.SourceFile): string[] {
  const names: string[] = [];
  visit(source, (node) => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
      names.push((node.moduleSpecifier as ts.StringLiteral).text);
    } else if (ts.isExportDeclaration(node) && !node.isTypeOnly) {
      if (node.moduleSpecifier) {
        names.push((node.moduleSpecifier as ts.StringLiteral).text);
      }
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      names.push(node.arguments[0].text);
    }
  });
  return names.flatMap((name) => {
    if (!name.startsWith(".")) return [];
    const base = path.resolve(path.dirname(source.fileName), name);
    const file = ENDINGS.map((ending) => base + ending).find(
      (each) => existsSync(each) && statSync(each).isFile(),
    );
    return file && /\.tsx?$/.test(file) ? [file] : [];
  });
}

/** `entries` and every file they import, also the ones loaded later. */
function withImports(entries: string[]): ts.SourceFile[] {
  const seen = new Map<string, ts.SourceFile>();
  const waiting = entries.map((file) => path.resolve(file));
  for (let file = waiting.pop(); file; file = waiting.pop()) {
    if (seen.has(file)) continue;
    const source = parse(file);
    seen.set(file, source);
    waiting.push(...importedFiles(source));
  }
  return [...seen.values()];
}

const join = (...steps: string[]): string => steps.filter(Boolean).join(".");

/** `value.a.b` as its outermost node and the steps taken. */
function stepsFrom(node: ts.Node): { top: ts.Node; steps: string[] } {
  const steps: string[] = [];
  let top = node;
  while (
    ts.isPropertyAccessExpression(top.parent) &&
    top.parent.expression === top
  ) {
    top = top.parent;
    steps.push((top as ts.PropertyAccessExpression).name.text);
  }
  return { top, steps };
}

/** In the list of a hook's dependencies, where nothing is read. */
function isDependency(node: ts.Node): boolean {
  const list = node.parent;
  return (
    ts.isArrayLiteralExpression(list) &&
    ts.isCallExpression(list.parent) &&
    list.parent.arguments.length > 1 &&
    list.parent.arguments.at(-1) === list
  );
}

function usesOf(declared: ts.Identifier): ts.Identifier[] {
  let scope: ts.Node = declared;
  while (!ts.isBlock(scope) && !ts.isSourceFile(scope)) scope = scope.parent;
  const uses: ts.Identifier[] = [];
  visit(scope, (node) => {
    if (!ts.isIdentifier(node) || node.text !== declared.text) return;
    if (node === declared) return;
    const { parent } = node;
    const isOnlyAName =
      (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
      (ts.isPropertyAssignment(parent) && parent.name === node) ||
      ts.isJsxAttribute(parent) ||
      (ts.isBindingElement(parent) && parent.propertyName === node);
    if (!isOnlyAName && !isDependency(node)) uses.push(node);
  });
  return uses;
}

/** The dotted paths read from `node`, which holds the words at `at`. */
function readFrom(node: ts.Node, at: string): string[] {
  const { top, steps } = stepsFrom(node);
  const { parent } = top;
  if (ts.isCallExpression(parent) && parent.expression === top) {
    // `words.list.map(…)` reads `words.list`.
    return [join(at, ...steps.slice(0, -1))];
  }
  const key = join(at, ...steps);
  if (!ts.isVariableDeclaration(parent) || parent.initializer !== top) {
    return [key];
  }
  const readByName = (name: ts.BindingName, from: string): string[] => {
    if (ts.isIdentifier(name)) {
      return usesOf(name).flatMap((use) => readFrom(use, from));
    }
    return name.elements.flatMap((element) => {
      if (!ts.isBindingElement(element) || element.dotDotDotToken) {
        return [from];
      }
      const step = element.propertyName ?? element.name;
      return readByName(element.name, join(from, step.getText()));
    });
  };
  return readByName(parent.name, key);
}

function wordsReadIn(source: ts.SourceFile, handedOn: string[]): string[] {
  const read: string[] = [];
  visit(source, (node) => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return;
    const { text: hook } = node.expression;
    if (hook === "useMessages") read.push(...readFrom(node, ""));
    if (hook !== "useTranslation") return;

    const [namespace] = node.arguments;
    if (namespace) {
      read.push(
        ...(ts.isStringLiteralLike(namespace) ? [namespace.text] : handedOn),
      );
      return;
    }
    const { name } = node.parent as ts.VariableDeclaration;
    for (const use of usesOf(name as ts.Identifier)) {
      const [key] = ts.isCallExpression(use.parent) ? use.parent.arguments : [];
      // An empty path stands for all words, which no small set has.
      read.push(key && ts.isStringLiteralLike(key) ? key.text : "");
    }
  });
  return read;
}

/** Sets of words named in these files, for components that are told which to read. */
function namedSets(sources: ts.SourceFile[]): string[] {
  const named = new Set<string>();
  for (const source of sources) {
    visit(source, (node) => {
      if (!ts.isStringLiteralLike(node) || ts.isCallExpression(node.parent)) {
        return;
      }
      if (!/^\w+(\.\w+)+$/.test(node.text)) return;
      if (typeof wordsAt(messages, node.text) === "object") {
        named.add(node.text);
      }
    });
  }
  return [...named];
}

/**
 * The words that `entries` and all they import read from `MessagesProvider`,
 * as dotted path → the files that read it. A path to a group of words means the
 * whole group is used; an empty path means the reader could not be followed.
 */
export function wordsRead(entries: string[]): Map<string, string[]> {
  const sources = withImports(entries).filter(
    ({ fileName }) => !fileName.endsWith("contexts/MessagesContext.tsx"),
  );
  const handedOn = namedSets(sources);
  const read = new Map<string, string[]>();
  for (const source of sources) {
    const file = path.relative(process.cwd(), source.fileName);
    for (const key of new Set(wordsReadIn(source, handedOn))) {
      read.set(key, [...(read.get(key) ?? []), file]);
    }
  }
  return read;
}
