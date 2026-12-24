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
// It proves it can fail before it reads the repo: each fixture below is a release
// with one step skipped, and each must be refused.
//
// Usage: node scripts/terms-archive-check.mjs    (part of `npm run check:copy`)

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PAGE = "app/webdesign/terms/page.tsx";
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

export function problems(root) {
  const out = [];
  const current = effective(readFileSync(join(root, PAGE), "utf8"));
  if (!current) return [`${PAGE} names no "Effective <day> <month> <year>"`];
  const table = readFileSync(join(root, ARCHIVE, "README.md"), "utf8");
  const rows = [...table.matchAll(/^\| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => ({ version: m[1], from: iso(m[2]), until: iso(m[3]) }));
  if (!rows.length) return [`${ARCHIVE}/README.md has no version rows`];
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
  for (const d of readdirSync(join(root, ARCHIVE), { withFileTypes: true })) if (d.isDirectory() && !rows.some((r) => r.version === d.name)) out.push(`${ARCHIVE}/${d.name}/ has no row in the README`);
  return out;
}

function provesItCanFail() {
  const page = (date) => `<p>Sylentt &middot; Effective ${date}</p>`;
  const run = (change) => {
    const root = mkdtempSync(join(tmpdir(), "terms-archive-"));
    try {
      const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
      put(PAGE, page("9 March 2026"));
      put(`${ARCHIVE}/README.md`, "| Version | Effective | Superseded | Files |\n|---|---|---|---|\n| 2026-01-02 | 2 January 2026 | 5 February 2026 | x |\n| 2026-02-05 | 5 February 2026 | 9 March 2026 | x |\n");
      for (const [v, d] of [["2026-01-02", "2 January 2026"], ["2026-02-05", "5 February 2026"]]) for (const p of ["terms", "refunds"]) put(`${ARCHIVE}/${v}/${p}.page.tsx`, page(p === "refunds" ? "2 January 2026" : d));
      change({ put, drop: (f) => rmSync(join(root, f), { recursive: true }) });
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
  };
  const missed = Object.entries(mustFail).filter(([, change]) => run(change) === 0).map(([name]) => name);
  if (run(() => {}) !== 0) missed.push("a complete archive, which was refused");
  return missed;
}

const missed = provesItCanFail();
const found = problems(join(dirname(fileURLToPath(import.meta.url)), ".."));
for (const m of missed) console.error(`terms-archive-check: its own test does not hold: ${m}`);
for (const f of found) console.error(`terms-archive-check: ${f}`);
if (missed.length || found.length) process.exit(1);
console.log("terms-archive-check: every replaced version of the terms is archived.");
