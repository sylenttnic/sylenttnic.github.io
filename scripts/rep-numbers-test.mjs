#!/usr/bin/env node
/* rep-numbers-test (W549): My numbers at 360 px in Chromium against the stateful fake Worker of rep-portal-test.mjs.
     npm run build && node scripts/rep-numbers-test.mjs  [--base https://sylentt.com] [--shots dir]
   Arms, each able to fail:
     1. the figures count up and END at the served values (the visible digits and the screen-reader value), and a
        non-zero figure starts below its value (it counts);
     2. a new paid sale plays the fireworks once, naming the business; the second visit plays nothing; another device
        (a fresh browser context, same contractor) plays nothing, because the seen mark is the Worker's;
     3. the mutant that clears the seen mark is caught: with it cleared the celebration replays;
     4. contractor B's paid sale never celebrates for A, and A's never for B; a refunded sale never celebrates;
     5. a contractor with nothing yet gets the empty state and plain zeros;
     6. prefers-reduced-motion: final figures at once, no canvas, the still celebration. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { serve, fakeWorker } from './rep-portal-test.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots');
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };

async function main() {
  let server = null, base = arg('--base');
  if (!base) { const out = path.join(ROOT, 'out'); if (!fs.existsSync(out)) { console.error('no out/: run npm run build'); process.exit(2); } server = await serve(out); base = server.base; }
  const browser = await chromium.launch();
  const fake = fakeWorker();
  const st = fake.st;
  const lead = (name, uid) => { const l = { id: ++st.nid, name, created_by: uid }; st.leads.push(l); st.claims.push({ id: ++st.nid, lead_id: l.id, user_id: uid }); st.acts.push({ id: ++st.nid, lead_id: l.id, user_id: uid, kind: 'visit' }); return l; };
  const sale = (l, uid, state, fee = 75000) => { const s = { id: ++st.nid, lead_id: l.id, user_id: uid, kind: 'plan', build_fee_cents: fee, state }; st.sales.push(s); return s; };
  const ctx = async (cookie, opts = {}) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...opts });
    if (cookie) await c.addCookies([{ name: 'sid', value: cookie, domain: 'reps.sylentt.com', path: '/', secure: true, sameSite: 'None' }]);
    await c.route('https://reps.sylentt.com/**', fake.handle);
    return c;
  };
  const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
  const open = async (c) => { const p = await c.newPage(); await p.goto(`${base}/webdesign/rep/numbers/`); await p.getByTestId('n-held').waitFor({ state: 'attached', timeout: 15000 }); return p; };
  const settled = (p) => p.waitForFunction(() => [...document.querySelectorAll('[data-testid$="-shown"]')].every((e) => e.getAttribute('data-done') === '1'), null, { timeout: 8000 });
  const shown = (p, id) => p.getByTestId(`${id}-shown`).innerText();
  const final = (p, id) => p.getByTestId(id).textContent();
  const celebrated = async (p) => { await p.waitForTimeout(600); return (await p.getByTestId('celebration').count()) ? await p.getByTestId('celebration').innerText() : null; };

  /* 5. A, before anything: the empty state */
  {
    const c = await ctx('cookie-a'); const p = await open(c);
    say(await p.getByTestId('n-empty').isVisible() && (await shown(p, 'n-sales')) === '0' && (await shown(p, 'n-fees')) === '$0' && (await p.getByTestId('n-empty-commission').count()) === 1, 'nothing yet: the empty state, the commission line and plain zeros');
    say((await p.getByTestId('celebration').count()) === 0, 'nothing yet: no celebration');
    await shot(p, 'w549-01-empty'); await c.close();
  }

  /* world: A has a refunded sale and one new paid sale; B has a paid sale of his own */
  const la = lead('Fake Alpha Barber', 1), lr = lead('Fake Refunded Diner', 1), lb = lead('Fake Bravo Bakery', 2);
  sale(lr, 1, 'refunded', 90000);
  const sa = sale(la, 1, 'paid', 75000);
  const sb = sale(lb, 2, 'paid', 120000);

  /* 1 and 2: first visit */
  {
    const c = await ctx('cookie-a'); const p = await open(c);
    const early = await shown(p, 'n-fees');
    await p.getByTestId('celebration').waitFor({ timeout: 8000 });
    const fw = await p.getByTestId('fireworks').count();
    await p.waitForTimeout(400); await shot(p, 'w549-02-fireworks');
    const text = await p.getByTestId('celebration').innerText();
    say(fw === 1 && (await p.getByTestId('celebration').getAttribute('data-mode')) === 'fireworks', 'first visit after the paid sale: the fireworks canvas plays');
    say(text.includes('Fake Alpha Barber') && !text.includes('Fake Refunded Diner') && !text.includes('Fake Bravo Bakery'), 'the celebration names A\'s paid sale only (not the refunded one, not B\'s)');
    await settled(p);
    const vals = { fees: [await shown(p, 'n-fees'), await final(p, 'n-fees')], sales: [await shown(p, 'n-sales'), await final(p, 'n-sales')], held: [await shown(p, 'n-held'), await final(p, 'n-held')], contacts: [await shown(p, 'n-contacts'), await final(p, 'n-contacts')] };
    say(vals.fees.every((v) => v === '$750') && vals.sales.every((v) => v === '1') && vals.held.every((v) => v === '$375') && vals.contacts.every((v) => v === '2'), `the figures end at the served values ${JSON.stringify(vals)}`);
    say(early !== '$750', `the fees figure counted up (read ${early} on load)`);
    await p.waitForFunction(() => !document.querySelector('[data-testid="fireworks"]'), null, { timeout: 8000 });
    say(true, 'the fireworks end by themselves');
    await shot(p, 'w549-03-after');
    say(st.seen.has(`1:${sa.id}`), 'the seen mark is on the Worker (per contractor, per sale)');
    await p.getByTestId('celebrate-close').click();
    say((await p.getByTestId('celebration').count()) === 0, 'the close button dismisses it');
    /* second visit, same device */
    await p.reload(); await p.getByTestId('n-held').waitFor({ state: 'attached' });
    say((await celebrated(p)) === null, 'second visit: no fireworks');
    await c.close();
  }
  {
    const c = await ctx('cookie-a'); const p = await open(c);
    say((await celebrated(p)) === null, 'another device (fresh context): no fireworks');
    /* 3. mutant: the seen mark cleared */
    st.seen.delete(`1:${sa.id}`);
    await p.reload(); await p.getByTestId('n-held').waitFor({ state: 'attached' });
    say((await celebrated(p)) !== null, 'mutant (seen mark cleared) caught: the celebration replays, so arm 2 can fail');
    await c.close();
  }

  /* 4. B: his own sale only */
  {
    const c = await ctx('cookie-b'); const p = await open(c);
    const t = await celebrated(p);
    say(t !== null && t.includes('Fake Bravo Bakery') && !t.includes('Fake Alpha Barber'), 'B: his own sale celebrates, A\'s never');
    await c.close();
    say(!st.seen.has(`2:${sa.id}`) && st.seen.has(`2:${sb.id}`), 'seen marks never cross contractors');
  }

  /* 6. reduced motion: a new sale for A */
  {
    const l2 = lead('Fake Charlie Cafe', 1); sale(l2, 1, 'paid', 100000);
    const c = await ctx('cookie-a', { reducedMotion: 'reduce' }); const p = await open(c);
    await p.getByTestId('celebration').waitFor({ timeout: 8000 });
    const first = await shown(p, 'n-fees');
    say(first === '$1,750' && (await p.getByTestId('fireworks').count()) === 0 && (await p.getByTestId('celebration').getAttribute('data-mode')) === 'still' && (await p.getByTestId('burst').count()) === 1, `reduced motion: final figures at once (${first}), no canvas, the still celebration`);
    const anim = await p.evaluate(() => [...document.querySelectorAll('.rep-pop, .rep-cel')].map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none'));
    say(anim.length === 0, `reduced motion: no CSS animation runs (${anim.join(',') || 'none'})`);
    await shot(p, 'w549-04-reduced-motion');
    await c.close();
  }
  await browser.close(); server?.s.close();
  console.log(bad ? `rep-numbers-test: ${bad} FAILED` : 'rep-numbers-test: all arms pass');
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
