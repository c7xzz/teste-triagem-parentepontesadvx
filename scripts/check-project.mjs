import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let ts;
try { ts = require("typescript"); }
catch {
  const { execFileSync } = require("node:child_process");
  const globalPath = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  ts = require(join(globalPath, "typescript"));
}
const raiz = process.cwd();
const falhas = [];
let verificados = 0;
function walk(dir) {
  for (const entrada of readdirSync(dir)) {
    if (entrada === "node_modules" || entrada === ".next") continue;
    const p = join(dir, entrada);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(p) && !p.endsWith("next-env.d.ts")) {
      const conteudo = readFileSync(p, "utf8");
      const arvore = ts.createSourceFile(p, conteudo, ts.ScriptTarget.Latest, true, p.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      for (const erro of arvore.parseDiagnostics) falhas.push(`${relative(raiz,p)}: ${ts.flattenDiagnosticMessageText(erro.messageText," ")}`);
      verificados++;
    }
  }
}
walk(raiz);
for (const f of ["package.json", "sql/001_init.sql", ".env.example", "README.md"]) {
  if (!readFileSync(join(raiz,f),"utf8").trim()) falhas.push(`${f} está vazio`);
}
console.log(`${verificados} arquivos TypeScript/TSX analisados sintaticamente.`);
if (falhas.length) { console.error(falhas.join("\n")); process.exit(1); }
console.log("Estrutura e sintaxe verificadas. Ainda é necessário executar npm install, build e testes manuais.");
