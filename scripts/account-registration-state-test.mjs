#!/usr/bin/env node
/* account-registration-state-test (W688 (5)): a new domain whose registration was started and is not recorded done, on the account
   page in Chromium, with the Worker (clients.sylentt.com) answered by page.route. Nothing real is touched.
     npm run build && node scripts/account-registration-state-test.mjs
   Arms: started and stalled each show their own title and body with the name filled, no form and no button, whatever is on file;
   bought outranks both; null, or a state this page does not know, shows the saved block as before (negative). */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'out');
const R = (await import(pathToFileURL(path.join(ROOT, 'app/webdesign/account/words.ts')).href)).WORDS.registrant;
const NAME = 'regtestplumbing.com', named = (s) => s.split('{name}').join(NAME);
const ACCOUNT = { name: 'Registrant Test Co', ready: true, plan: 'paying', trial_ends: null, design: 1, site_url: 'https://example.com/', requests: [], start_paid: null, start_paid_pending: false };
const ND = { ok: true, wanted: true, offer: [], offer_at: 1, pick: { name: NAME, firstYearCents: 1044, renewalCents: 1044 }, registrant_on_file: true, bought: false, registration: null };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

let bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(OUT, p);
  if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch();
async function section(nd) {
  const page = await browser.newPage();
  await page.addInitScript(() => sessionStorage.setItem('sylentt-owner-session', 'sess-good'));
  await page.route('https://clients.sylentt.com/**', (route) => {
    const u = new URL(route.request().url()), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = { '/owner/account': ACCOUNT, '/owner/new-domain': nd }[u.pathname];
    return route.fulfill({ status: body ? 200 : 404, contentType: 'application/json', headers, body: JSON.stringify(body ?? {}) });
  });
  await page.goto(`http://127.0.0.1:${srv.address().port}/webdesign/account/`);
  const sec = page.locator('section[aria-labelledby="acct-registrant"]');
  await sec.waitFor({ timeout: 10000 });
  const got = { text: await sec.innerText(), controls: await sec.locator('form, button').count() };
  await page.close();
  return got;
}
try {
  for (const state of ['started', 'stalled']) for (const onFile of [true, false]) {
    const { text, controls } = await section({ ...ND, registration: state, registrant_on_file: onFile });
    say(text.includes(named(R[state].title)) && text.includes(named(R[state].body)) && !text.includes('{name}') && controls === 0, `${state}, details ${onFile ? '' : 'not '}on file: its own block with the name, no form and no button`);
  }
  const b = await section({ ...ND, registration: 'stalled', bought: true });
  say(b.text.includes(named(R.bought.title)) && !b.text.includes(named(R.stalled.title)), 'bought outranks a mark left standing');
  for (const registration of [null, 'something-new', undefined]) {
    const s = await section({ ...ND, registration });
    say(s.text.includes(R.saved.title) && s.controls === 1, `registration ${registration}: the saved block, as before (negative)`);
  }
} finally { await browser.close(); srv.close(); }
console.log(bad ? `account-registration-state-test: ${bad} FAILED` : 'account-registration-state-test: all arms hold');
process.exitCode = bad ? 1 : 0;
