import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROUTE_FILE =
  /(^|\/)(page|layout|template|loading|error|not-found|default)\.tsx$/;
const ENDINGS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

/** Every file under `folder` that Next.js draws an address from. */
export function routeFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => ROUTE_FILE.test(file))
    .map((file) => path.join(folder, file));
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

export function visit(node: ts.Node, each: (_node: ts.Node) => void): void {
  each(node);
  node.forEachChild((child) => visit(child, each));
}

const onlyTypes = (names: readonly ts.Node[] | undefined): boolean =>
  Boolean(names?.length) &&
  names!.every(
    (name) =>
      (ts.isImportSpecifier(name) || ts.isExportSpecifier(name)) &&
      name.isTypeOnly,
  );

/** The repository's own files that `source` imports, now or later. */
function importedFiles(
  source: ts.SourceFile,
): { file: string; isLater: boolean }[] {
  const names: { name: string; isLater: boolean }[] = [];
  const add = (node: ts.Node | undefined, isLater = false) => {
    if (node && ts.isStringLiteralLike(node)) {
      names.push({ name: node.text, isLater });
    }
  };
  visit(source, (node) => {
    if (ts.isImportDeclaration(node)) {
      const { importClause } = node;
      const named = importClause?.namedBindings;
      const isTypes =
        importClause?.isTypeOnly ||
        (!importClause?.name &&
          named &&
          ts.isNamedImports(named) &&
          onlyTypes(named.elements));
      if (!isTypes) add(node.moduleSpecifier);
    } else if (ts.isExportDeclaration(node)) {
      const named = node.exportClause;
      const isTypes =
        node.isTypeOnly ||
        (named && ts.isNamedExports(named) && onlyTypes(named.elements));
      if (!isTypes) add(node.moduleSpecifier);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword
    ) {
      add(node.arguments[0], true);
    }
  });
  return names.flatMap(({ name, isLater }) => {
    if (!name.startsWith(".")) return [];
    const base = path.resolve(path.dirname(source.fileName), name);
    const file = ENDINGS.map((ending) => base + ending).find(
      (each) => existsSync(each) && statSync(each).isFile(),
    );
    return file ? [{ file, isLater }] : [];
  });
}

const isScript = (file: string): boolean => /\.tsx?$/.test(file);

/** `entries` and every script they import, also the ones loaded later. */
export function withImports(entries: string[]): ts.SourceFile[] {
  const seen = new Map<string, ts.SourceFile>();
  const waiting = entries.map((file) => path.resolve(file));
  for (let file = waiting.pop(); file; file = waiting.pop()) {
    if (seen.has(file) || !isScript(file)) continue;
    const source = parse(file);
    seen.set(file, source);
    waiting.push(...importedFiles(source).map((each) => each.file));
  }
  return [...seen.values()];
}

const isForTheBrowser = ({ statements }: ts.SourceFile): boolean =>
  statements.some(
    (each) =>
      ts.isExpressionStatement(each) &&
      ts.isStringLiteral(each.expression) &&
      each.expression.text === "use client",
  );

/**
 * The repository's files that the browser gets together with `entries`: from
 * the first "use client" on, without what is loaded later.
 */
export function browserFiles(entries: string[]): string[] {
  const onServer = new Set<string>();
  const sent = new Set<string>();
  const walk = (file: string, fromBrowser: boolean): void => {
    if (sent.has(file) || (!fromBrowser && onServer.has(file))) return;
    const source = isScript(file) ? parse(file) : null;
    const isSent = fromBrowser || (source !== null && isForTheBrowser(source));
    (isSent ? sent : onServer).add(file);
    if (!source) return;
    for (const each of importedFiles(source)) {
      if (!isSent || !each.isLater) walk(each.file, isSent);
    }
  };
  for (const entry of entries) walk(path.resolve(entry), false);
  return [...sent].map((file) => path.relative(process.cwd(), file));
}
