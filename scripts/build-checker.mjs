// Turns lib/redflags.ts into plain JavaScript for the public checker page, so the site and the app share one set of rules.
//   npm run checker
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

export function compileChecker() {
  const src = readFileSync(new URL("../lib/redflags.ts", import.meta.url), "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { target: "ES2020", module: "ESNext", removeComments: true } }).outputText;
  return "// Made from lib/redflags.ts by `npm run checker`. Edit that file, not this one.\n" + js;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL("../docs/check/", import.meta.url), { recursive: true });
  writeFileSync(new URL("../docs/check/redflags.js", import.meta.url), compileChecker());
  console.log("docs/check/redflags.js is up to date");
}
