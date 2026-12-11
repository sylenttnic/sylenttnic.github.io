#!/usr/bin/env node
/* welcome-words-test (W543 (3), decision-critic T3 in sylentt-smb-site-generation runs/contractor-portal/checks/W526-admission-critic.md):
   the welcome page's "this wasn't me" and failed-link words are true for a cold $9.99 customer and a contractor-sold customer
   alike (the page cannot tell them apart), and are the copywriter's (runs/contractor-portal/copy/W543-words.json there),
   pinned here. Reads app/webdesign/welcome/words.ts as data.
     node scripts/welcome-words-test.mjs            the words
     node scripts/welcome-words-test.mjs --mutant   the pre-W543 words in their place must FAIL (shows the test can fail) */
import fs from 'node:fs';

const PINNED = {
  notme_done: "The plan is cancelled at once, and your preview is exactly as it was. Nothing more is charged. If you paid a build fee and cancelled within 14 days of paying, it is refunded in full to the card that paid it, and Stripe says a refund takes 5 to 10 business days to reach the card. If it was more than 14 days, the fee is not refunded automatically: reply to the email this link came in, and Nic decides.",
  confirm_failed: "It may have expired, been used already, or not be valid. If nobody has confirmed, a reminder goes on day 7 to the same address this link was sent to. You can also write to support@sylentt.com with the business name."
};
const QUIET = 'Your site is already live, so this link did not cancel anything. If something is wrong, reply to the email this link came in.';
const OLD = {
  notme_done: 'The plan is cancelled at once. Nothing is charged, and your preview is exactly as it was.',
  confirm_failed: "It may have expired, been used already, or not be valid. If nobody has confirmed, a reminder goes to the business's public address on day 7. You can also write to support@sylentt.com with the business name."
};

function words(src) {
  const body = src.slice(src.indexOf('export const WORDS =') + 'export const WORDS ='.length).trim().replace(/;?\s*$/, '').replace(/\s+as const$/, '');
  return JSON.parse(body);
}

export function check(W) {
  const bad = [];
  for (const [k, want] of Object.entries(PINNED)) if (W[k]?.body !== want) bad.push(`${k}: not the copywriter's W543 body`);
  const nm = W.notme_done?.body ?? '';
  /* a contractor-sold customer paid a build fee: an unconditional "nothing is charged" is false for him */
  if (/(^|\. )Nothing is charged/.test(nm)) bad.push('notme_done: says nothing is charged, false for a contractor-sold customer');
  /* a contractor-sold customer's reminder goes to the address paid with, never "the business's public address" */
  if (/public address/.test(W.confirm_failed?.body ?? '')) bad.push("confirm_failed: names the public address, false for a contractor-sold customer");
  /* W600 (3): the words for a click Nic is NOT told about (a second click, a stale-sale link) never say he is, and are the
     copywriter's (runs/contractor-portal/copy/W600-notme-live-quiet-words.json there) */
  if (W.notme_live_quiet?.body !== QUIET) bad.push("notme_live_quiet: not the copywriter's W600 body");
  if (/\bNic\b|\btold\b|notif/i.test(W.notme_live_quiet?.body ?? '')) bad.push('notme_live_quiet: says Nic is told, untrue for the click it is shown on');
  for (const [k, v] of Object.entries(W)) if (/[–—]/.test(JSON.stringify(v))) bad.push(`${k}: a long dash`);
  return bad;
}

const W = words(fs.readFileSync(new URL('../app/webdesign/welcome/words.ts', import.meta.url), 'utf8'));
if (process.argv.includes('--mutant')) {
  const M = structuredClone(W);
  for (const [k, v] of Object.entries(OLD)) M[k].body = v;
  if (process.argv.includes('--quiet')) { for (const k of Object.keys(OLD)) M[k].body = W[k].body; M.notme_live_quiet = { ...W.notme_live }; }   /* W600 (3): the always-told words in the quiet place */
  const bad = check(M);
  console.log(bad.length ? `welcome-words-test --mutant: caught (${bad.length}): ${bad.join('; ')}` : 'welcome-words-test --mutant: NOT caught');
  process.exit(bad.length ? 0 : 1);
}
const bad = check(W);
console.log(bad.length ? `welcome-words-test: FAIL\n  ${bad.join('\n  ')}` : 'welcome-words-test: CLEAN (notme_done, confirm_failed, notme_live_quiet; no long dash)');
process.exit(bad.length ? 1 : 0);
