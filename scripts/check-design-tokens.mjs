import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const baselinePath = join(root, "scripts/design-tokens-baseline.txt");
const paletteUtility =
  /(?:^|:)(?:bg|text|border(?:-[xytrblse])?|divide|outline|(?:inset-)?ring(?:-offset)?|shadow|fill|stroke|decoration|accent|caret|placeholder|from|via|to)-(?:(?:black|white)|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950))(?:\/(?:\d+|\[[\d.]+\]))?!?$/;
const pixelUtility = /(?:^|:)-?([a-z][a-z0-9-]*)-\[(-?\d+(?:\.\d+)?)px\]!?$/;
const spacingUtility =
  /^(?:(?:min-|max-)?[wh]|size|basis|inset(?:-[xy])?|top|right|bottom|left|start|end|[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|translate-[xy]|scroll-[pm][xytrblse]?|leading)$/;
const hexValue = /(?<![\w-])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])/gi;
const standaloneHex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

function hasNativePixelUtility(utility, pixels) {
  if (spacingUtility.test(utility)) return pixels % 2 === 0;
  if (/^(?:rounded)(?:-[a-z]{1,2})?$/.test(utility)) {
    return [0, 2, 4, 6, 8, 12, 16, 24, 32, 9999].includes(pixels);
  }
  if (utility === "text")
    return [12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72, 96, 128].includes(pixels);
  return (
    /^(?:border(?:-[xytrblse])?|outline|ring(?:-offset)?)$/.test(utility) &&
    Number.isInteger(pixels) &&
    pixels >= 0
  );
}

function scanClasses(value, report) {
  for (const token of value.split(/\s+/)) {
    const pixels = token.match(pixelUtility);
    if (pixels && hasNativePixelUtility(pixels[1], Number(pixels[2]))) {
      report("arbitrary pixels", token);
    }
    if (paletteUtility.test(token) || (token.includes("-[") && token.match(hexValue))) {
      report("literal color", token);
    }
  }
}

function scanSource(file, content, report) {
  if (file.endsWith(".css")) {
    const css = content.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
    for (const apply of css.matchAll(/@apply\s+([^;{}]+);/g)) {
      scanClasses(apply[1], (rule, token) => report(rule, token, apply.index));
    }
    for (const declaration of css.matchAll(/(?:^|[;{])\s*[a-z][\w-]*:\s*([^;{}]+)/gi)) {
      for (const color of declaration[1].matchAll(hexValue)) {
        report("literal color", color[0], declaration.index + declaration[0].indexOf(color[0]));
      }
    }
    return;
  }

  const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      const position = node.getStart(source);
      scanClasses(node.text, (rule, token) => report(rule, token, position));
      if (standaloneHex.test(node.text)) {
        report("literal color", node.text, position);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

const findings = new Map();
for (const entry of readdirSync(join(root, "src"), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:[cm]?[jt]sx?|css)$/.test(entry.name)) continue;
  if (/\.(?:test|spec)\.[jt]sx?$/.test(entry.name)) continue;

  const file = join(entry.parentPath, entry.name);
  const name = relative(root, file).replaceAll("\\", "/");
  const content = readFileSync(file, "utf8");
  scanSource(file, content, (rule, token, offset) => {
    const key = `${name}\t${rule}\t${token}`;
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
    if (!row || row.startsWith("#") || row.startsWith("#")) continue;
    const separator = row.lastIndexOf("\t");
    baseline.set(row.slice(0, separator), Number(row.slice(separator + 1)));
  }

  let regressions = 0;
  for (const [key, locations] of findings) {
    const allowed = baseline.get(key) ?? 0;
    if (locations.length <= allowed) continue;

    const [file, rule, token] = key.split("\t");
    const excess = locations.length - allowed;
    console.error(`${file}:${locations.join(",")} ${rule}: ${token} (${excess} over baseline)`);
    regressions += excess;
  }
  if (regressions) {
    console.error(
      `Found ${regressions} design-token regression(s). Use named theme tokens or native utilities.`,
    );
    process.exitCode = 1;
  } else {
    console.log("No design-token regressions against the baseline.");
  }
}
