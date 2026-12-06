#!/usr/bin/env node
/* rep-playbook-test (W532): the contractor's Playbook page at 360 px in Chromium, with the reps Worker faked through
   page.route (GET /me, GET /playbook). The live proof against the real Worker and the trunk kit is
   worker-reps/proof/w532.mjs in sylentt-smb-site-generation.
     npm run build && node scripts/rep-playbook-test.mjs --playbook <path to worker-reps/src/playbook.gen.js>
   Arms, each able to fail: signed out shows the sign-in and no kit; signed in, Playbook is the current tab, the version
   line shows, the kit's HTML is rendered as given, the questions start folded and Show all answers opens them all;
   noindex; nothing wider than 360 px. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { serve } from './rep-portal-test.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const genPath = arg('--playbook') || path.resolve('../sylentt-smb-site-generation/worker-reps/src/playbook.gen.js');
const { PLAYBOOK } = await import(pathToFileURL(path.resolve(genPath)).href);
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };

const { s, base } = await serve(path.resolve('out'));
const browser = await chromium.launch();
async function open(signedIn) {
  const c = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, serviceWorkers: 'block' });
  await c.route('https://reps.sylentt.com/**', (r) => {
    const p = new URL(r.request().url()).pathname;
    const body = (st, j) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(j), headers: { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true' } });
    if (!signedIn) return body(401, { ok: false, error: 'signed-out' });
    if (p === '/me') return body(200, { user: { id: 2, email: 'a@example.test', name: 'A', role: 'contractor' } });
    if (p === '/playbook') return body(200, { playbook: PLAYBOOK });
    return body(404, { ok: false, error: 'not-found' });
  });
  const page = await c.newPage();
  await page.goto(`${base}/webdesign/rep/playbook/`);
  return { c, page };
}
try {
  { const { c, page } = await open(false);
    await page.getByTestId('signin').waitFor();
    say((await page.getByTestId('playbook').count()) === 0 && !(await page.content()).includes('Part 2'), 'signed out: sign-in form, no kit');
    await c.close(); }
  { const { c, page } = await open(true);
    await page.getByTestId('playbook-kit').waitFor();
    const nav = page.locator('nav a[href="/webdesign/rep/playbook/"]');
    say((await nav.getAttribute('aria-current')) === 'page' && (await nav.innerText()).trim() === 'Playbook', 'Playbook is the current tab');
    const v = await page.getByTestId('playbook-version').innerText();
    say(v.includes(PLAYBOOK.version) && v.includes(PLAYBOOK.date), `version line: ${v}`);
    say((await page.locator('[data-testid="playbook-kit"] h2').count()) >= 5, 'the kit is rendered');
    const qa = page.locator('details.qa'); const n = await qa.count();
    say(n >= 18 && (await qa.evaluateAll((d) => d.filter((x) => x.open).length)) === 0, `${n} questions, folded`);
    await page.getByTestId('open-all').click();
    say((await qa.evaluateAll((d) => d.filter((x) => x.open).length)) === n, 'Show all answers opens them all');
    say(/noindex/.test(await page.locator('meta[name="robots"]').first().getAttribute('content') || ''), 'noindex');
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    say(w <= 360, `${w}px wide at 360`);
    if (arg('--shots')) await page.screenshot({ path: path.join(arg('--shots'), 'playbook-local.png'), fullPage: true });
    await c.close(); }
} finally { await browser.close(); s.close(); }
console.log(bad ? `rep-playbook-test: ${bad} FAIL` : 'rep-playbook-test: PASS');
process.exit(bad ? 1 : 0);
