#!/usr/bin/env node
/* account-quote-label-test (W711): an item the Worker marks quoted is shown under the quote label, with the quote note above Send, and
   the kind the page sends is still its own. Offline; can fail (C4).
     node scripts/account-quote-label-test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/webdesign/account');
const FILE = path.join(DIR, 'chat-logic.ts');
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const it = (kind, quoted) => ({ kind, target: 'site', wanted: 'x', ...(quoted ? { quoted: true } : {}) });
const list = (...items) => ({ ok: true, conversation: 'conversation-1', proposal: { items, out_of_scope: [], questions: [] } });
const shown = (L, ...items) => { const o = L.chatOutcome(200, list(...items)); return { labels: o.proposal.items.map(L.kindOf).join(), sent: L.kindsOf(o.proposal).join(), note: L.hasNewWork(o.proposal) }; };
const ARMS = {
  'a marked colours item takes the quote label and the note': (L) => { const s = shown(L, it('colours', true)); return s.labels === 'new-work' && s.note; },
  'an unmarked one keeps its own label, with no note': (L) => { const s = shown(L, it('colours')); return s.labels === 'colours' && !s.note; },
  'a mixed list labels only the quoted half': (L) => shown(L, it('words'), it('layout', true)).labels === 'words,new-work',
  'the kinds sent are the items own': (L) => shown(L, it('words'), it('layout', true)).sent === 'words,layout',
  'only true is a mark': (L) => shown(L, { ...it('fonts'), quoted: 'no' }).labels === 'fonts',
};
const L = await import(pathToFileURL(FILE).href);
for (const [what, arm] of Object.entries(ARMS)) say(arm(L), what);
const words = fs.readFileSync(path.join(DIR, 'words.ts'), 'utf8');
say(/"new-work": "Outside the plan: asks for a quote"/.test(words) && words.includes('For anything marked \\"Outside the plan: asks for a quote\\"'), 'the label and the note that names it are the ones already on the page');
const src = fs.readFileSync(FILE, 'utf8');
for (const [what, from, to] of [['the mark is not read', " || i.quoted === true", ''], ['every item is read as quoted', 'i.quoted === true', 'true'], ['the label is sent as the kind', 'p.items.map((i) => i.kind)', 'p.items.map((i) => kindOf(i))']]) {
  const tmp = path.join(DIR, `.chat-logic-w711-mutant-${process.pid}-${bad}-${what.length}.ts`);
  fs.writeFileSync(tmp, src.replace(from, to));
  try { const M = await import(pathToFileURL(tmp).href); say(src.includes(from) && Object.values(ARMS).some((arm) => !arm(M)), `mutant caught: ${what}`); } finally { fs.rmSync(tmp, { force: true }); }
}
console.log(bad ? `account-quote-label-test: ${bad} FAILED` : 'account-quote-label-test: every arm holds');
process.exit(bad ? 1 : 0);
