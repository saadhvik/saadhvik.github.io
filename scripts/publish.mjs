// Puts the built site on the main branch, which is the branch GitHub Pages serves. The code stays on the source branch.
// Usage: commit, then npm run build && npm run publish-site, then push main and source.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const index = join(mkdtempSync(join(tmpdir(), "site-")), "index");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
/** The same, with a separate list of files, so the code you have checked out is left alone. */
const apart = (...args) => execFileSync("git", args, { encoding: "utf8", env: { ...process.env, GIT_INDEX_FILE: index } }).trim();

if (git("status", "--porcelain")) throw new Error("Commit your changes first, so the site matches the code.");
// Without this file GitHub Pages skips every folder whose name starts with an underscore.
if (!existsSync("dist/.nojekyll")) throw new Error("dist/.nojekyll is missing. Run npm run build.");

const from = git("rev-parse", "--short", "HEAD");
writeFileSync("dist/README.md", `# saadhvik.github.io

The portfolio of Saadhvik Muddana, AI engineer. Live at **[saadhvik.github.io](https://saadhvik.github.io)**.

This branch holds the finished pages, built from commit \`${from}\`. The code, the tests and how it all works are on the **[source branch](https://github.com/saadhvik/saadhvik.github.io/tree/source)**.
`);
apart("--work-tree=dist", "add", "--all", "--force", ".");
const tree = apart("write-tree");
if (tree === git("rev-parse", "main^{tree}")) console.log("main already has this build.");
else {
  const commit = git("commit-tree", tree, "-p", "main", "-m", process.argv[2] ?? `Publish ${from}`);
  git("update-ref", "refs/heads/main", commit);
  console.log(`main is now ${commit.slice(0, 7)}, built from ${from}.`);
}
