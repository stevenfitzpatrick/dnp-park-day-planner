import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { __unstable__loadDesignSystem as loadDesignSystem } from "@tailwindcss/node";

const source = fileURLToPath(new URL("../src/", import.meta.url));
const styles = `${source}shared/styles`;
const design = await loadDesignSystem(readFileSync(`${styles}/index.css`, "utf8"), {
  base: styles,
});
const shouldFix = process.argv.includes("--fix");

const STRINGS = /"(?:[^"\\\n]|\\.)*"|`[^`]*`/g;
const APPLIED = /@apply [^;]+;/g;
const INTERPOLATION = /(\$\{[^}]*\})/;
const WORD = /[^\s"`;]+/g;
const PIXELS = /\d*\.?\d+px/g;

const problems = [];

function canonical(name) {
  if (design.candidatesToCss([name])[0] === null) return name;
  const [better] = design.canonicalizeCandidates([name], { rem: 16 });
  const keepsPixelSizes = (name.match(PIXELS) ?? []).every((size) => better.includes(size));
  return keepsPixelSizes ? better : name;
}

function check(text, start, report) {
  return text.replace(WORD, (name, offset) => {
    const better = canonical(name);
    if (better !== name) report(start + offset, name, better);
    return better;
  });
}

function checkString(text, start, report) {
  let offset = start;
  return text
    .split(INTERPOLATION)
    .map((part) => {
      const at = offset;
      offset += part.length;
      if (!part.startsWith("${")) return check(part, at, report);
      return part.replace(STRINGS, (inner, index) => checkString(inner, at + index, report));
    })
    .join("");
}

for (const file of readdirSync(source, { recursive: true }).sort()) {
  if (!/\.(tsx?|css)$/.test(file)) continue;
  const path = source + file;
  const before = readFileSync(path, "utf8");
  const report = (index, name, better) => {
    const line = before.slice(0, index).split("\n").length;
    problems.push(`src/${file}:${line}  ${name} should be ${better}`);
  };
  const after = before.replace(file.endsWith(".css") ? APPLIED : STRINGS, (text, index) =>
    checkString(text, index, report),
  );
  if (shouldFix && after !== before) writeFileSync(path, after);
}

if (problems.length > 0) {
  console.log(problems.join("\n"));
  const count = `${problems.length} Tailwind ${problems.length === 1 ? "class" : "classes"}`;
  console.log(
    shouldFix ? `Rewrote ${count}.` : `${count} to rewrite. Run \`pnpm format\` to fix them.`,
  );
  if (!shouldFix) process.exitCode = 1;
}
