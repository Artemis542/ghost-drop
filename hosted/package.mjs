import { readFileSync, writeFileSync, mkdirSync, cpSync } from "node:fs";
const [input, output] = process.argv.slice(2);
const html = readFileSync(input, "utf8");
if (!html.includes("Public demo") || !html.includes('id="licenses"'))
  throw Error("Expected demo build with notices");
mkdirSync(output + "/dist/server", { recursive: true });
cpSync("hosted/drizzle", output + "/drizzle", { recursive: true });
writeFileSync(
  output + "/dist/server/index.js",
  readFileSync("hosted/worker.js", "utf8") +
    "\nconst HTML=" +
    JSON.stringify(html) +
    ";\n",
);
