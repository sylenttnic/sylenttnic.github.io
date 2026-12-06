#!/usr/bin/env node
/* rep-name-test (W547, Nic's words in W547): the contractor's first name in the portal's words. Offline, in Chromium at 360 px,
   with the reps Worker faked (rep-portal-test.mjs's fake, its /me answered here):
     1. the fill rule: the same cases as the reps Worker's test/first-name.test.mjs, each shape with a name and without;
     2. two contractors, Sam and Kim, each see their own name on every page that greets them, and never the other's;
     3. a contractor with no name set sees words that read well (no raw {first_name}, no "Hi ," or stranded comma);
     4. signed out, no page carries a name.
   Mutants: a raw {first_name} and "Hi ," are caught by the check arm 3 uses.
     npm run build && node scripts/rep-name-test.mjs */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { serve, fakeWorker } from './rep-portal-test.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const BROKEN = /\{first_name\}|\bHi ,|[^\S\n],|,\s*[.!?]|,,/;

/* The rule, as lib.ts has it (read from the source so the test runs the shipped code). */
const lib = fs.readFileSync(path.join(ROOT, 'app/webdesign/rep/lib.ts'), 'utf8');
const body = lib.match(/export function withName\(s: string, first: string \| null \| undefined\): string \{([^]*?)\n\}/)[1].replace(/: string/g, '');
const withName = new Function('s', 'first', body);

const PAGES = ['', 'sweep/', 'leads/', 'numbers/', 'playbook/', 'build/?lead=1', 'close/?lead=1', 'requests/'];
const GREETS = { '': 'Good to see you', 'sweep/': 'find businesses around', 'leads/': 'these are the businesses', 'numbers/': "here's everything" };

async function main() {
  const cases = [['{first_name}, start with Part 1.', 'Sam, start with Part 1.', 'Start with Part 1.'], ['Nice work, {first_name}.', 'Nice work, Sam.', 'Nice work.'],
    ['Hi {first_name},\n\nThe preview', 'Hi Sam,\n\nThe preview', 'Hi,\n\nThe preview'], ['Done. {first_name}, next.', 'Done. Sam, next.', 'Done. Next.'], ['<p><em>{first_name}, read</em></p>', '<p><em>Sam, read</em></p>', '<p><em>Read</em></p>']];
  say(cases.every(([s, a, b]) => withName(s, 'Sam') === a && withName(s, '') === b && withName(s, null) === b), 'the fill rule: every shape, with a name and without (the Worker\'s cases)');
  say(BROKEN.test('Hi {first_name},') && BROKEN.test('Hi , there') && BROKEN.test('Nice work, .'), 'mutants: a raw variable, "Hi ," and a stranded comma are caught');

  const out = path.join(ROOT, 'out'); if (!fs.existsSync(out)) { console.error('no out/: run npm run build'); process.exit(2); }
  const server = await serve(out);
  const browser = await chromium.launch();
  const read = async (me) => {
    const fake = fakeWorker();
    const c = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, serviceWorkers: 'block' });
    if (me) await c.addCookies([{ name: 'sid', value: 'cookie-a', domain: 'reps.sylentt.com', path: '/', secure: true, sameSite: 'None' }]);
    await c.route('https://reps.sylentt.com/**', fake.handle);
    const cors = (r) => ({ 'access-control-allow-origin': r.request().headers().origin || '*', 'access-control-allow-credentials': 'true' });
    await c.route('https://reps.sylentt.com/me', (r) => (me ? r.fulfill({ status: 200, contentType: 'application/json', headers: cors(r), body: JSON.stringify({ user: { id: 1, email: 'a@test.example', role: 'contractor', ...me } }) }) : r.fulfill({ status: 401, contentType: 'application/json', headers: cors(r), body: '{"error":"signed-out"}' })));
    await c.route('https://reps.sylentt.com/playbook', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: cors(r), body: JSON.stringify({ playbook: { version: 'Version 5', date: '2026-12-06', html: `<p>${withName('{first_name}, read Part 1 once.', me?.first_name)}</p>` } }) }));
    const page = await c.newPage();
    const texts = {};
    for (const p of PAGES) {
      await page.goto(`${server.base}/webdesign/rep/${p}`, { waitUntil: 'networkidle' });
      await page.locator(me ? 'nav[aria-label]' : '[data-testid="signin"]').first().waitFor({ timeout: 15000 });
      if (me && GREETS[p]) await page.getByText(new RegExp(GREETS[p], 'i')).first().waitFor({ timeout: 15000 });
      texts[p] = await page.evaluate(() => document.body.innerText);
    }
    await c.close();
    return texts;
  };
  const sam = await read({ name: 'Samuel Ortiz', first_name: 'Sam' });
  const kim = await read({ name: 'Kimberly Lee', first_name: 'Kim' });
  for (const p of PAGES) {
    say(/\bSam\b/.test(sam[p]) && !/\bKim\b/.test(sam[p]), `Sam on /${p}: his name, not Kim's`);
    say(/\bKim\b/.test(kim[p]) && !/\bSam\b/.test(kim[p]), `Kim on /${p}: her name, not Sam's`);
  }
  const none = await read({ name: null, first_name: null });
  for (const p of PAGES) say(!BROKEN.test(none[p]), `no name set, /${p}: reads well (${JSON.stringify((none[p].match(BROKEN) || [''])[0])})`);
  say(/Good to see you\./.test(none['']) && /Find businesses around/.test(none['sweep/']), 'no name: "Good to see you." and "Find businesses around ..."');
  const out0 = await read(null);
  say(PAGES.every((p) => !/\bSam\b|\bKim\b|first_name/.test(out0[p])), 'signed out: no page carries a name');
  await browser.close(); server.s.close();
  console.log(bad ? `rep-name-test: ${bad} FAILED` : 'rep-name-test: all arms pass');
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
