/**
 * Vérifie que l'application est entièrement bilingue (lancé par `npm run build`) :
 * - chaque texte passé à tr(), trn() ou labels() a sa traduction dans src/lib/i18n-en.ts ;
 * - les valeurs entre accolades sont les mêmes dans les deux langues ;
 * - aucun texte n'est écrit directement dans un écran sans passer par tr().
 */
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";

// Déjà bilingues à leur façon : le site vitrine et les textes légaux ont leurs deux versions complètes.
const OWN_TEXTS = new Set(["Landing.tsx", "DictationDemo.tsx", "ChantierCanvas.tsx", "GlyphBackground.tsx", "vitrine-i18n.ts", "legal-textes.ts"]);
const files = ["src/App.tsx", ...["src/pages", "src/lib"].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`))]
  .filter((f) => !OWN_TEXTS.has(f.split("/").pop()) && !f.endsWith("i18n-en.ts"));

const keys = new Map();
const problems = [];
const add = (node, where) => node && ts.isStringLiteralLike(node) && keys.set(node.text, where);

for (const file of files) {
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const at = (n) => `${file}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
  (function visit(n) {
    if (ts.isCallExpression(n)) {
      const name = n.expression.getText();
      if (name === "tr") add(n.arguments[0], at(n));
      if (name === "trn") (add(n.arguments[1], at(n)), add(n.arguments[2], at(n)));
      if (name === "labels" && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0]))
        n.arguments[0].properties.forEach((p) => ts.isPropertyAssignment(p) && add(p.initializer, at(p)));
    }
    if (ts.isJsxText(n) && /\p{L}{3,}/u.test(n.text) && !/^\s*(FCFA|F)\s*$/.test(n.text)) problems.push(`${at(n)} : texte sans tr() « ${n.text.trim()} »`);
    if (ts.isJsxAttribute(n) && ["placeholder", "aria-label", "title", "label"].includes(n.name.getText()) && n.initializer
        && ts.isStringLiteral(n.initializer) && n.initializer.text !== "Langue / Language") problems.push(`${at(n)} : texte sans tr() « ${n.initializer.text} »`);
    ts.forEachChild(n, visit);
  })(sf);
}

const dict = new Map();
const source = ts.createSourceFile("en", readFileSync("src/lib/i18n-en.ts", "utf8"), ts.ScriptTarget.Latest, true);
(function visit(n) {
  if (ts.isPropertyAssignment(n)) dict.set(n.name.text, n.initializer.text);
  ts.forEachChild(n, visit);
})(source);

const holes = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
for (const [key, where] of keys) {
  if (!dict.has(key)) problems.push(`${where} : sans traduction anglaise « ${key} »`);
  else if (holes(key) !== holes(dict.get(key))) problems.push(`${where} : valeurs différentes « ${key} »`);
}
for (const key of dict.keys()) if (!keys.has(key)) problems.push(`i18n-en.ts : traduction inutilisée « ${key} »`);

if (process.argv.includes("--cles")) console.log([...keys.keys()].join("\n"));
else if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
} else console.log(`Langues : ${keys.size} textes, tous en français et en anglais.`);
