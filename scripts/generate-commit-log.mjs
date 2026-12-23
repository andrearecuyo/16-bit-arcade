/**
 * Writes docs/commit-log.md: one entry per git commit, from the very first commit to HEAD,
 * newest first. Log only - no code is stored here. To see exactly what a change did:
 *     git show <hash>
 * To get the project as it was at that change:
 *     git checkout <hash>      (or: git restore --source <hash> -- <path>)
 *
 * Run:  pnpm commit-log     (then commit docs/commit-log.md with the next change)
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const SEP = "\u001e"; // record separator between commits
const FLD = "\u001f"; // field separator inside a commit

const raw = git(
  "log", "--no-merges", "--date=format:%Y-%m-%d %H:%M", "--numstat",
  `--format=${SEP}%H${FLD}%h${FLD}%ad${FLD}%an${FLD}%s${FLD}%b${FLD}`,
);

const MAX_FILES = 25;
const entries = raw.split(SEP).filter((r) => r.trim()).map((rec) => {
  const [full, short, date, author, subject, body, tail = ""] = rec.split(FLD);
  const lines = tail.split("\n").map((l) => l.trim()).filter(Boolean);
  let add = 0, del = 0;
  const files = [];
  for (const l of lines) {
    const m = l.match(/^(\d+|-)	(\d+|-)	(.+)$/);
    if (!m) continue;
    add += m[1] === "-" ? 0 : Number(m[1]);
    del += m[2] === "-" ? 0 : Number(m[2]);
    files.push(m[3]);
  }
  const stat = files.length ? `${files.length} file${files.length === 1 ? "" : "s"}, +${add} / -${del} lines` : "";
  return { full, short, date, author, subject: subject.trim(), body: body.trim(), stat, files };
});

const out = [];
out.push("# Commit log", "");
out.push(
  "Automatic log of every change in this repository, from the first commit to the latest. " +
    "Newest first. Log only: to see what a change did run `git show <hash>`; to get the code as it was " +
    "then run `git checkout <hash>`. Regenerate with `pnpm commit-log` (an entry appears once its commit exists, " +
    "so the newest commit shows up the next time the log is regenerated).",
  "",
  `Commits listed: ${entries.length}`,
  "",
);

let day = "";
for (const e of entries) {
  const d = e.date.slice(0, 10);
  if (d !== day) {
    day = d;
    out.push(`## ${d}`, "");
  }
  out.push(`### \`${e.short}\` ${e.date.slice(11)} - ${e.subject}`, "");
  out.push(`Author: ${e.author} | Full hash: \`${e.full}\``, "");
  if (e.stat) out.push(`Changed: ${e.stat}`, "");
  if (e.body) {
    out.push("<details><summary>Details</summary>", "", e.body, "", "</details>", "");
  }
  if (e.files.length) {
    const shown = e.files.slice(0, MAX_FILES).map((f) => `- ${f}`);
    if (e.files.length > MAX_FILES) shown.push(`- ... and ${e.files.length - MAX_FILES} more`);
    out.push("<details><summary>Files</summary>", "", ...shown, "", "</details>", "");
  }
}

writeFileSync("docs/commit-log.md", out.join("\n"));
console.log(`docs/commit-log.md written: ${entries.length} commits`);
