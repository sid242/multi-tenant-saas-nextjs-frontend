import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const baselinePath = join(root, "scripts/typography-baseline.txt");
const excludedFiles = new Set([
  "src/components/ui/typography.tsx",
  "src/app/global-error.tsx",
  "src/components/organisms/blog-article.tsx",
]);
const rawTypographyTags = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p"]);

function scanFile(file, content, report) {
  const source = ts.createSourceFile(
    file,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  function visit(node) {
    if (ts.isJsxOpeningElement(node) && ts.isIdentifier(node.tagName)) {
      const tag = node.tagName.text;
      if (rawTypographyTags.has(tag)) {
        report(tag, node.getStart(source));
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

const findings = new Map();
for (const entry of readdirSync(join(root, "src"), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".tsx")) continue;
  if (/\.(?:test|spec)\.tsx$/.test(entry.name)) continue;

  const file = join(entry.parentPath, entry.name);
  const name = relative(root, file).replaceAll("\\", "/");
  if (excludedFiles.has(name)) continue;

  const content = readFileSync(file, "utf8");
  scanFile(file, content, (tag, offset) => {
    const key = `${name}\t${tag}`;
    const locations = findings.get(key) ?? [];
    locations.push(content.slice(0, offset).split("\n").length);
    findings.set(key, locations);
  });
}

if (process.argv.includes("--inventory")) {
  for (const key of [...findings.keys()].sort()) {
    console.log(`${key}\t${findings.get(key).length}`);
  }
} else {
  const baseline = new Map();
  for (const rawRow of readFileSync(baselinePath, "utf8").trimEnd().split(/\r?\n/)) {
    const row = rawRow.trim();
    if (!row || row.startsWith("#")) continue;
    const separator = row.lastIndexOf("\t");
    baseline.set(row.slice(0, separator), Number(row.slice(separator + 1)));
  }

  let regressions = 0;
  for (const [key, locations] of findings) {
    const allowed = baseline.get(key) ?? 0;
    if (locations.length <= allowed) continue;

    const [file, tag] = key.split("\t");
    const excess = locations.length - allowed;
    console.error(`${file}:${locations.join(",")} raw <${tag}> (${excess} over baseline)`);
    regressions += excess;
  }
  if (regressions) {
    console.error(
      `Found ${regressions} raw <h1..h6>/<p> typography regression(s). Use <Typography> from '@/components/ui/typography'.`,
    );
    process.exitCode = 1;
  } else {
    console.log("No raw typography regressions against the baseline.");
  }
}
