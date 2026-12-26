#!/usr/bin/env node
/* account-undo-quoted-test (W303): a quoted request never takes Undo away from the live change before it. Offline; can fail (C4).
     node scripts/account-undo-quoted-test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/webdesign/account');
const FILE = path.join(DIR, 'undo-logic.ts');
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const R = (n, state) => ({ n, state });
const holds = (L) => L.undoOffered([R(1, 'done'), R(2, 'quoted')], 1);
const L = await import(pathToFileURL(FILE).href);
say(holds(L), 'offered on the live change before a quoted request');
say(!L.undoOffered([R(1, 'done'), R(2, 'quoted')], 2) && !L.undoOffered([R(1, 'quoted')], 1), 'never on the quoted request itself');
say(!L.undoOffered([R(1, 'done'), R(2, 'confirmed')], 1) && !L.undoOffered([R(1, 'done'), R(2, 'stuck')], 1), 'a later request that was made or is being made still ends it');
say(!L.undoOffered([R(1, 'done'), R(2, 'quoted')], 1, false), 'never where the account read says undo: false');
const src = fs.readFileSync(FILE, 'utf8'), from = "requests.filter((r) => r.state !== 'quoted' && r.state !== 'over-limit')";
const tmp = path.join(DIR, `.undo-logic-w303-mutant-${process.pid}.ts`);
fs.writeFileSync(tmp, src.replace(from, 'requests'));
try { say(src.includes(from) && !holds(await import(pathToFileURL(tmp).href)), 'mutant: without the filter the first arm fails'); } finally { fs.rmSync(tmp, { force: true }); }
console.log(bad ? `account-undo-quoted-test: ${bad} FAILED` : 'account-undo-quoted-test: every arm holds');
process.exit(bad ? 1 : 0);
