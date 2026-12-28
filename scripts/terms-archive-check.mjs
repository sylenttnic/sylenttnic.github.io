#!/usr/bin/env node
// Fails when the /webdesign/ terms changed version and the version they replaced
// is not archived.
//
// A customer keeps the terms in force on the day they started (terms section 14),
// so docs/terms-archive/ is the record of what each one agreed to. The 19 December
// 2026 terms went out without archiving the 7 December ones, so the release steps
// in docs/terms-archive/README.md are checked here, not only written down.
//
// The archive's table must be an unbroken chain: every row has its folder with
// both page sources, each source carries a date no later than its row's, each
// version was superseded on the day the next took effect, and the last row was
// superseded on the day the published terms page names.
//
// Each page is also judged on its own date (the 19 December release changed the
// terms alone, so the refunds page rightly keeps 7 December). For terms and refunds
// alike: the page states exactly one Effective date; that is the date the README's
// "Current versions" table gives it; the page is byte for byte its copy in the newest
// folder, so an edit nobody archived is refused; and a page whose words differ from
// the version before carries a later date than that version did. A page's date is this
// release's, or the one it carried before.
//
// The refunds page has versions of its own (W728). A release that changes it alone gets
// a folder of its own, refunds-<date>/, and a row under "Refunds-only versions"; its
// versions are then read in one line, by date, across the terms folders and those. And
// an archived copy is a record: once committed it is never edited or removed (compared
// with the bytes on the default branch), so an edit saved under an old date is refused.
//
// The pipeline repo's scripts/webdesign-terms-control.mjs runs `problems` from here,
// so these rules are stated once.
//
// It proves it can fail before it reads the repo: each fixture below is a release
// with one step skipped, and each must be refused.
//
// Usage: node scripts/terms-archive-check.mjs    (part of `npm run check:copy`)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PAGES = { terms: "app/webdesign/terms/page.tsx", refunds: "app/webdesign/refunds/page.tsx" };
const PAGE = PAGES.terms;
const ARCHIVE = "docs/terms-archive";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "19 December 2026" as "2026-12-19", or null. */
const iso = (words) => {
  const m = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/.exec(words.trim());
  const month = m ? MONTHS.indexOf(m[2]) + 1 : 0;
  return month ? `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
const effective = (source) => {
  const m = /Effective (\d{1,2} [A-Z][a-z]+ \d{4})/.exec(source);
  return m ? iso(m[1]) : null;
};

/** What a page says, and where its links go, without its code: a changed class or import is not a changed term. */
const words = (source) => source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^import .*$/gm, " ").replace(/<[^>]*?\bhref=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})[^>]*>/g, " [$1$2$3] ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/** Each page against its own date: `newest` is the current version's folder, `before` the last superseded one. */
function pageProblems(root, table, newest, before, refundsLast) {
  const out = [];
  for (const [page, file] of Object.entries(PAGES)) {
    const source = readFileSync(join(root, file), "utf8");
    const dates = [...source.matchAll(/\bEffective\b\s*(\d{1,2} [A-Z][a-z]+ \d{4})?/g)].map((m) => (m[1] ? iso(m[1]) : null));
    if (dates.length !== 1 || !dates[0]) { out.push(`${file} must state exactly one "Effective <day> <month> <year>" (it has ${dates.length}${dates.length === 1 ? ", with no date that can be read" : ""})`); continue; }
    const [date] = dates;
    const listed = [...table.matchAll(new RegExp(`^\\| ${page} \\| ([^|]+) \\|`, "gm"))].map((m) => iso(m[1]));
    if (listed.length !== 1 || listed[0] !== date) out.push(`${file} is Effective ${date}, and ${ARCHIVE}/README.md "Current versions" gives ${page} ${listed.length === 1 ? listed[0] : `${listed.length} rows`}`);
    const at = page === "refunds" ? refundsLast : newest;
    const copy = join(root, ARCHIVE, at, `${page}.page.tsx`);
    if (!existsSync(copy)) out.push(`${ARCHIVE}/${at}/${page}.page.tsx is missing: a release archives both pages, changed or not`);
    else if (readFileSync(copy, "utf8") !== source) out.push(`${file} is not its archived copy ${ARCHIVE}/${at}/${page}.page.tsx: a page is edited, dated and archived in one act`);
    if (page === "refunds") continue;   // its versions are read in one line, below
    const old = join(root, ARCHIVE, before, `${page}.page.tsx`);
    if (!existsSync(old)) continue;   // the chain above names it as missing
    const was = readFileSync(old, "utf8");
    if (words(was) !== words(source) && !(date > (effective(was) ?? "9999"))) out.push(`${file} does not say what the ${before} version said, and its Effective date (${date}) is not later than that copy's (${effective(was)})`);
  }
  return out;
}

/** Every version the refunds page has had, oldest first: its copy in each terms folder, and each release of its own. */
function refundsProblems(root, table, versions) {
  const out = [];
  const own = [...table.matchAll(/^\| refunds (\d{4}-\d{2}-\d{2}) \| ([^|]+) \|/gm)].map((m) => ({ at: m[1], from: iso(m[2]), folder: `refunds-${m[1]}` }));
  for (const o of own) {
    if (o.from !== o.at) out.push(`the refunds-only row for ${o.at} has a date that cannot be read or does not match its version`);
    if (versions.includes(o.at)) out.push(`the refunds-only row for ${o.at} has the date of a terms release: that release's folder holds both pages`);
  }
  const line = [...versions.map((v) => ({ at: v, folder: v })), ...own].sort((a, b) => (a.at < b.at ? -1 : 1));
  let was = null;
  for (const v of line) {
    const file = join(root, ARCHIVE, v.folder, "refunds.page.tsx");
    if (!existsSync(file)) { out.push(`${ARCHIVE}/${v.folder}/refunds.page.tsx is missing`); continue; }
    const source = readFileSync(file, "utf8"), date = effective(source);
    /* a copy is dated by the release that made it, or was not touched by it */
    if (date !== v.at && (v.folder !== v.at || (was && date !== was.date))) out.push(`${ARCHIVE}/${v.folder}/refunds.page.tsx is Effective ${date}, which is neither its release's date (${v.at}) nor the date it carried before (${was?.date ?? "none"}): a release of the refunds page alone gets its own folder (${ARCHIVE}/README.md)`);
    if (was && words(was.source) !== words(source) && !(date > (was.date ?? "9999"))) out.push(`${ARCHIVE}/${v.folder}/refunds.page.tsx does not say what the ${was.at} copy said, and its Effective date (${date}) is not later than that copy's (${was.date})`);
    was = { at: v.at, date, source };
  }
  return { out, own: own.map((o) => o.folder), last: line.at(-1).folder };
}

/** Archived copies already committed that this tree edits or removes: { problems, compared: the commits read }. */
export function editedArchive(root) {
  const git = (...args) => { try { return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
  /* against the default branch; on its tip (a deploy), or where that branch is not known here, against the commit before */
  const head = git("rev-parse", "HEAD"), trunk = git("merge-base", "HEAD", "origin/main");
  const bases = [trunk && trunk !== head ? trunk : git("rev-parse", "--verify", "HEAD~1"), trunk || head].filter(Boolean);
  const found = new Set();
  for (const base of bases) {
    const diff = git("diff", "--no-renames", "--name-status", "--diff-filter=MDT", base, "--", ARCHIVE);
    if (diff === null) { found.add(`the archive could not be compared with ${base.slice(0, 8)}`); continue; }
    for (const l of diff.split("\n").filter(Boolean)) { const [state, file] = l.split("\t"); if (file !== `${ARCHIVE}/README.md`) found.add(`${file} was ${state === "D" ? "removed" : "edited"} after it was archived (${base.slice(0, 8)}): the copy is what customers agreed to. Give the page a new date and a new folder`); }
  }
  return { problems: [...found], compared: trunk ? bases : [] };
}

export function problems(root) {
  const out = [];
  const current = effective(readFileSync(join(root, PAGE), "utf8"));
  if (!current) return [`${PAGE} names no "Effective <day> <month> <year>"`];
  const table = readFileSync(join(root, ARCHIVE, "README.md"), "utf8");
  const rows = [...table.matchAll(/^\| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => ({ version: m[1], from: iso(m[2]), until: iso(m[3]) }));
  if (!rows.length) return [`${ARCHIVE}/README.md has no version rows`];
  const today = new Date(Date.now() + 14 * 36e5).toISOString().slice(0, 10);   // the day it already is somewhere
  for (const [page, file] of Object.entries(PAGES)) { const d = effective(readFileSync(join(root, file), "utf8")); if (d && d > today) out.push(`${file} is Effective ${d}, a day that has not come: a page is dated the day it ships (${page})`); }
  rows.forEach((row, i) => {
    if (row.from !== row.version || !row.until) out.push(`the row for ${row.version} has a date that cannot be read or does not match its version`);
    for (const page of ["terms", "refunds"]) {
      const file = join(root, ARCHIVE, row.version, `${page}.page.tsx`);
      if (!existsSync(file)) { out.push(`${ARCHIVE}/${row.version}/${page}.page.tsx is missing`); continue; }
      const dated = effective(readFileSync(file, "utf8"));
      if (page === "terms" ? dated !== row.version : !dated || dated > row.version) out.push(`${ARCHIVE}/${row.version}/${page}.page.tsx is dated ${dated}, not ${row.version}`);
    }
    const next = rows[i + 1]?.version ?? current;
    if (row.until !== next) out.push(rows[i + 1]
      ? `the row for ${row.version} says it was superseded on ${row.until}, and the next version is ${next}`
      : `the terms page is Effective ${next}, and the archive's last version (${row.version}) was superseded on ${row.until}: the version in between is not archived (steps 1 to 4 of ${ARCHIVE}/README.md)`);
  });
  const refunds = refundsProblems(root, table, [...rows.map((r) => r.version), current]);
  for (const d of readdirSync(join(root, ARCHIVE), { withFileTypes: true })) if (d.isDirectory() && d.name !== current && !refunds.own.includes(d.name) && !rows.some((r) => r.version === d.name)) out.push(`${ARCHIVE}/${d.name}/ has no row in the README`);
  return [...out, ...refunds.out, ...pageProblems(root, table, current, rows.at(-1).version, refunds.last)];
}

function provesItCanFail() {
  const page = (date, text = "The same words.") => `<p>Sylentt &middot; Effective ${date}</p><p>${text}</p>`;
  const current = (terms, refunds) => `## Current versions\n\n| Page | Effective |\n|---|---|\n| terms | ${terms} |\n| refunds | ${refunds} |\n`;
  const ROWS = "| Version | Effective | Superseded | Files |\n|---|---|---|---|\n| 2026-01-02 | 2 January 2026 | 5 February 2026 | x |\n| 2026-02-05 | 5 February 2026 | 9 March 2026 | x |\n";
  const refundsOnly = ({ put }) => {   // 12 March: the refunds page alone
    put(PAGES.refunds, page("12 March 2026", "Later words.")); put(`${ARCHIVE}/refunds-2026-03-12/refunds.page.tsx`, page("12 March 2026", "Later words."));
    put(`${ARCHIVE}/README.md`, `${ROWS}| refunds 2026-03-12 | 12 March 2026 | x |\n${current("9 March 2026", "12 March 2026")}`);
  };
  const termsAfter = ({ put }, refunds) => {   // 1 April: the terms again, the refunds page carried along
    for (const [name, text] of [["terms", page("1 April 2026", "Newer words.")], ["refunds", refunds]]) { put(PAGES[name], text); put(`${ARCHIVE}/2026-04-01/${name}.page.tsx`, text); }
    put(`${ARCHIVE}/README.md`, `${ROWS}| 2026-03-09 | 9 March 2026 | 1 April 2026 | x |\n| refunds 2026-03-12 | 12 March 2026 | x |\n${current("1 April 2026", refunds.includes("12 March") ? "12 March 2026" : "2 January 2026")}`);
  };
  const run = (change) => {
    const root = mkdtempSync(join(tmpdir(), "terms-archive-"));
    try {
      const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
      // the passing case is the 19 December one: the terms moved on, the refunds page did not change
      const release = (name, text) => { put(PAGES[name], text); put(`${ARCHIVE}/2026-03-09/${name}.page.tsx`, text); };
      release("terms", page("9 March 2026", "New words."));
      release("refunds", page("2 January 2026"));
      put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "2 January 2026"));
      for (const [v, d] of [["2026-01-02", "2 January 2026"], ["2026-02-05", "5 February 2026"]]) for (const p of ["terms", "refunds"]) put(`${ARCHIVE}/${v}/${p}.page.tsx`, page(p === "refunds" ? "2 January 2026" : d));
      change({ put, release, drop: (f) => rmSync(join(root, f), { recursive: true }) });
      return problems(root).length;
    } finally { rmSync(root, { recursive: true, force: true }); }
  };
  const mustFail = {
    "a new version with the old one not archived": ({ put }) => put(PAGE, page("19 March 2026")),
    "a row with no folder": ({ drop }) => drop(`${ARCHIVE}/2026-02-05`),
    "a folder with no row": ({ put }) => put(`${ARCHIVE}/2026-03-01/terms.page.tsx`, page("1 March 2026")),
    "the new terms saved in the old version's folder": ({ put }) => put(`${ARCHIVE}/2026-02-05/terms.page.tsx`, page("9 March 2026")),
    "a version missing from the middle": ({ put }) => put(`${ARCHIVE}/README.md`, "| 2026-01-02 | 2 January 2026 | 1 February 2026 | x |\n| 2026-02-05 | 5 February 2026 | 9 March 2026 | x |\n"),
    "a terms page with no date": ({ put }) => put(PAGE, "<p>Sylentt</p>"),
    "refunds words changed and archived in a terms release, the date forgotten": ({ release }) => release("refunds", page("2 January 2026", "Other words.")),
    "refunds words changed with neither a date nor a copy": ({ put }) => put(PAGES.refunds, page("2 January 2026", "Other words.")),
    "a silent edit of the terms": ({ put }) => put(PAGE, page("9 March 2026", "New words, amended.")),
    "the refunds page rolled back to an older copy": ({ release, put }) => { release("refunds", page("9 March 2026", "Other words.")); put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "9 March 2026")); put(PAGES.refunds, page("2 January 2026")); },
    "a refunds page with no date": ({ release }) => release("refunds", "<p>Sylentt</p><p>The same words.</p>"),
    "two dates on one page": ({ release }) => release("refunds", `${page("2 January 2026")}<p>Effective 9 March 2026</p>`),
    "a refunds-only release that overwrites its copy": ({ release, put }) => { release("refunds", page("12 March 2026", "Later words.")); put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "12 March 2026")); },
    "a refunds page given a date of no release": ({ release, put }) => { release("refunds", page("20 February 2026", "Other words.")); put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "20 February 2026")); },
    "the unchanged page left out of the newest folder": ({ drop }) => drop(`${ARCHIVE}/2026-03-09/refunds.page.tsx`),
    "a README that gives the page another date": ({ put }) => put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "9 March 2026")),
    "a changed link target under the old date": ({ release }) => release("refunds", page("2 January 2026", 'The same <a href="/other/">words.</a>')),
    "a refunds-only release with no folder": (t) => { refundsOnly(t); t.drop(`${ARCHIVE}/refunds-2026-03-12`); },
    "a refunds-only release with no row": (t) => { refundsOnly(t); t.put(`${ARCHIVE}/README.md`, ROWS + current("9 March 2026", "12 March 2026")); },
    "a refunds-only folder holding the old words": (t) => { refundsOnly(t); t.put(`${ARCHIVE}/refunds-2026-03-12/refunds.page.tsx`, page("2 January 2026")); },
    "a refunds-only release amended under its own date": (t) => { refundsOnly(t); t.put(PAGES.refunds, page("12 March 2026", "Later words, amended.")); },
    "a refunds-only release dated by a terms release": (t) => { t.release("refunds", page("9 March 2026", "Later words.")); t.put(`${ARCHIVE}/refunds-2026-03-09/refunds.page.tsx`, page("9 March 2026", "Later words.")); t.put(`${ARCHIVE}/README.md`, ROWS + "| refunds 2026-03-09 | 9 March 2026 | x |\n" + current("9 March 2026", "9 March 2026")); },
    "a terms release after it that brings the old refunds words back": (t) => { refundsOnly(t); termsAfter(t, page("2 January 2026")); },
    "a refunds-only release dated ahead": (t) => { refundsOnly(t); const far = page("2 January 2099", "Later words."); t.put(PAGES.refunds, far); t.put(`${ARCHIVE}/refunds-2099-01-02/refunds.page.tsx`, far); t.drop(`${ARCHIVE}/refunds-2026-03-12`); t.put(`${ARCHIVE}/README.md`, `${ROWS}| refunds 2099-01-02 | 2 January 2099 | x |\n${current("9 March 2026", "2 January 2099")}`); },
    "a README with no current versions": ({ put }) => put(`${ARCHIVE}/README.md`, ROWS),
  };
  const missed = Object.entries(mustFail).filter(([, change]) => run(change) === 0).map(([name]) => name);
  if (run(() => {}) !== 0) missed.push("a complete archive, which was refused");
  if (run(refundsOnly) !== 0) missed.push("a complete refunds-only release, which was refused");
  if (run((t) => { refundsOnly(t); termsAfter(t, page("12 March 2026", "Later words.")); }) !== 0) missed.push("a terms release after a refunds-only one, which was refused");
  if (run(({ release }) => release("refunds", page("2 January 2026").replace("<p>The", '<p className="x">The'))) !== 0) missed.push("a changed class name, which was refused");
  /* an edit saved into a committed copy, with the page: complete by every rule above, so only the committed bytes show it */
  const repo = mkdtempSync(join(tmpdir(), "terms-archive-git-"));
  try {
    const git = (...a) => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a], { stdio: "ignore" });
    const put = (file, text) => { mkdirSync(dirname(join(repo, file)), { recursive: true }); writeFileSync(join(repo, file), text); };
    git("init", "-q"); put(`${ARCHIVE}/2026-03-09/terms.page.tsx`, "a"); put(`${ARCHIVE}/README.md`, "r"); git("add", "-A"); git("commit", "-q", "-m", "one");
    put(`${ARCHIVE}/README.md`, "r2"); put(`${ARCHIVE}/2026-04-01/terms.page.tsx`, "b");
    if (editedArchive(repo).problems.length) missed.push("a new folder and a README row, which were refused");
    put(`${ARCHIVE}/2026-03-09/terms.page.tsx`, "a, amended");
    if (!editedArchive(repo).problems.length) missed.push("an archived copy edited in the working tree");
    git("add", "-A"); git("commit", "-q", "-m", "two");
    if (!editedArchive(repo).problems.length) missed.push("an archived copy edited in the last commit");
    git("rm", "-q", `${ARCHIVE}/2026-04-01/terms.page.tsx`);
    if (!editedArchive(repo).problems.some((p) => /removed/.test(p))) missed.push("an archived copy removed");
  } finally { rmSync(repo, { recursive: true, force: true }); }
  return missed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const missed = provesItCanFail();
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const committed = editedArchive(root);
  const found = [...problems(root), ...committed.problems];
  if (committed.compared.length < 2) console.log("terms-archive-check: NOT COMPARED with the default branch's earlier commits (this checkout does not hold them): the landing gate, which has them, refuses an edited copy.");
  for (const m of missed) console.error(`terms-archive-check: its own test does not hold: ${m}`);
  for (const f of found) console.error(`terms-archive-check: ${f}`);
  if (missed.length || found.length) process.exit(1);
  console.log("terms-archive-check: every replaced version of the terms is archived, and each page is its own archived copy under its own date.");
}
