// Snapshot the repo's own history for the CrocByte timeline and stats: commits and merged pull
// requests on main, and the day each app got its first commit, into src/lib/milestones.json.
// Git only, no GitHub API (no key, no rate limit). Run before a deploy:
//   pnpm --filter @empire/hub milestones
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../../..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });

// origin/main when fetched, else the local main: both are what visitors see once deployed
const ref = (() => {
  try {
    git("rev-parse", "--verify", "--quiet", "origin/main");
    return "origin/main";
  } catch {
    return "main";
  }
})();

const subjects = git("log", ref, "--format=%s").split("\n").filter(Boolean);
// squash merges end in "(#123)", merge commits read "Merge pull request #123"
const prs = new Set();
for (const s of subjects) {
  const m = /\(#(\d+)\)\s*$/.exec(s) ?? /^Merge pull request #(\d+)/.exec(s);
  if (m) prs.add(m[1]);
}

const apps = readdirSync(join(root, "apps"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const dates = git("log", ref, "--format=%as", "--", `apps/${d.name}`).trim().split("\n");
    return { slug: d.name, since: dates.at(-1) ?? "" };
  })
  .filter((a) => a.since)
  .sort((a, b) => a.since.localeCompare(b.since) || a.slug.localeCompare(b.slug));

const first = git("log", ref, "--reverse", "--format=%as").split("\n")[0];
const data = {
  generated: new Date().toISOString().slice(0, 10),
  first,
  commits: subjects.length,
  pullRequests: prs.size,
  apps,
};
if (data.commits === 0) throw new Error("no commits found");

// written the way prettier lays it out, so format:check stays green after a rerun
const file = join(import.meta.dirname, "../src/lib/milestones.json");
const prettier = await import("prettier");
const options = (await prettier.resolveConfig(file)) ?? {};
writeFileSync(file, await prettier.format(JSON.stringify(data), { ...options, parser: "json" }));
console.log(
  `${String(data.commits)} commits, ${String(data.pullRequests)} PRs, ${String(apps.length)} apps since ${first}`,
);
