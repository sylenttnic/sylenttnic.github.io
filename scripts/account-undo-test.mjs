#!/usr/bin/env node
/* account-undo-test (W300): the account page's Undo. Offline; each arm can fail (C4).
     node --experimental-strip-types scripts/account-undo-test.mjs   (Node 22; exit 0 = every arm holds)
   - offered on the newest request only, and only while it is live (done);
   - the Worker's answers map to the right words (undo-logic.ts), and every key has its words in WORDS.undo;
   - /change/undo is posted only from sendUndo, which only the confirm button calls. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'app/webdesign/account');
const L = await import(pathToFileURL(path.join(DIR, 'undo-logic.ts')).href);
const { WORDS } = await import(pathToFileURL(path.join(DIR, 'words.ts')).href);
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const R = (n, state) => ({ n, state });

say(L.undoOffered([R(1, 'done'), R(2, 'done')], 2) && !L.undoOffered([R(1, 'done'), R(2, 'done')], 1), 'offered on the newest request only');
say(!L.undoOffered([R(1, 'done'), R(2, 'ready')], 2) && !L.undoOffered([R(1, 'done'), R(2, 'ready')], 1), 'not while the newest is not live, and never on an earlier one');
say(!L.undoOffered([R(1, 'undone')], 1) && !L.undoOffered([], 1), 'not on an undone change; nothing with no request');
/* W469: where the account read says undo: false (a live-mode client), no Undo, even on the newest live change; true or absent as before */
say(!L.undoOffered([R(1, 'done')], 1, false) && L.undoOffered([R(1, 'done')], 1, true) && L.undoOffered([R(1, 'done')], 1), 'W469: no Undo where the account read says undo: false; offered as before with true or nothing');
say(/undoOffered\(acct\.requests, r\.n, acct\.undo\)/.test(fs.readFileSync(path.join(DIR, 'AccountClient.tsx'), 'utf8')), 'W469: the page passes the account read\'s undo to undoOffered');
{ const src = fs.readFileSync(path.join(DIR, 'undo-logic.ts'), 'utf8'); const tmp = path.join(DIR, `.undo-logic-w469-mutant-${process.pid}.ts`);
  fs.writeFileSync(tmp, src.replace('if (undo === false || !requests.length) return false;', 'if (!requests.length) return false;'));
  try { const M = await import(pathToFileURL(tmp).href); say(M.undoOffered([R(1, 'done')], 1, false), 'W469 mutant: without the undo test a live-mode owner is offered Undo, so the arm above can fail'); } finally { fs.rmSync(tmp, { force: true }); } }
for (const [st, b, key] of [[200, { ok: true, asked_at: 'x' }, 'asked'], [200, { ok: true, already: true }, 'asked'], [409, { ok: false, reason: 'not-latest' }, 'not_latest'], [409, { ok: false, reason: 'not-live' }, 'not_live'], [409, { ok: false, reason: 'ended' }, 'ended'], [404, { ok: false, reason: 'no-change' }, 'nothing'], [400, { ok: false, reason: 'which-change' }, 'nothing'], [500, {}, 'failed'], [200, { ok: false }, 'failed']]) {
  const o = L.undoOutcome(st, b); say(o.kind === 'done' && o.key === key, `HTTP ${st} ${JSON.stringify(b).slice(0, 36)} reads ${key}`);
}
say(L.undoOutcome(401, {}).kind === 'signed-out', 'unsigned: signed out');
for (const k of ['button', 'confirm_question', 'confirm_yes', 'confirm_no', 'asked', 'not_latest', 'not_live', 'ended', 'nothing', 'failed']) say(typeof WORDS.undo?.[k] === 'string' && WORDS.undo[k].trim() && !/[–—]/.test(WORDS.undo[k]), `WORDS.undo.${k} present, no long dash`);
const src = fs.readFileSync(path.join(DIR, 'AccountClient.tsx'), 'utf8');
const posts = src.match(/\/change\/undo/g) ?? [];
say(posts.length === 1 && /async function sendUndo\(n: number\) \{[\s\S]{0,600}\/change\/undo/.test(src), '/change/undo is posted from sendUndo only');
const calls = src.match(/sendUndo\(/g) ?? [];
say(calls.length === 2 && /onClick=\{\(\) => sendUndo\(r\.n\)\}[^>]*>\{WORDS\.undo\.confirm_yes\}/.test(src), 'sendUndo is called only by the confirm button');
say(!/useEffect\([\s\S]{0,400}sendUndo/.test(src), 'never sent from an effect');
{ // W728: two tests of this page that the gate's list does not name are run by this one, which it does
  const { spawnSync } = await import('node:child_process');
  for (const t of ['account-undo-quoted-test', 'account-quote-label-test']) { const r = spawnSync(process.execPath, [path.join(ROOT, `scripts/${t}.mjs`)], { stdio: 'inherit' }); say(r.status === 0, `${t} holds`); }
}
console.log(bad ? `account-undo-test: ${bad} FAILED` : 'account-undo-test: every arm holds');
process.exit(bad ? 1 : 0);
