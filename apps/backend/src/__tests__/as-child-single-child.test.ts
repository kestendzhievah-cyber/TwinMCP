/**
 * `asChild` (Radix Slot) renders its props onto exactly one child element.
 * Two children throw React error #143 during render, which took the home
 * page down to the error boundary (hero CTA: <Link> + overlay <span>).
 * Typecheck and build do not catch it, so scan every .tsx here.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" ? [] : tsxFiles(p);
    return e.name.endsWith(".tsx") ? [p] : [];
  });
}

function multiChildAsChild(file: string): string[] {
  const src = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node)) {
      const asChild = node.openingElement.attributes.properties.some(
        (a) =>
          ts.isJsxAttribute(a) &&
          a.name.getText() === "asChild" &&
          a.initializer?.getText() !== "{false}"
      );
      if (asChild) {
        const kids = node.children.filter((c) => !(ts.isJsxText(c) && c.getText().trim() === ""));
        if (kids.length !== 1 || ts.isJsxText(kids[0])) {
          const { line } = src.getLineAndCharacterOfPosition(node.getStart());
          found.push(`${relative(SRC, file)}:${line + 1} (${kids.length} children)`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(src);
  return found;
}

describe("asChild", () => {
  it("always wraps exactly one element", () => {
    expect(tsxFiles(SRC).flatMap(multiChildAsChild)).toEqual([]);
  });
});
