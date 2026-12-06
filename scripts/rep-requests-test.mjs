#!/usr/bin/env node
/* rep-requests-test (W552): the "Request a change" pages at 360 px, in Chromium, with the reps Worker answered by a small
   stateful fake through page.route (no real session or request is touched). The live proof against the real Worker is
   worker-reps/proof/w552.mjs in sylentt-smb-site-generation.
     npm run build && node scripts/rep-requests-test.mjs              (serves out/ on a local port)
     node scripts/rep-requests-test.mjs --base https://sylentt.com    (the served pages; the Worker still faked)
   Arms, each able to fail:
     1. signed out: the page shows the sign-in form and no request;
     2. contractor A files a request with a screenshot (sent as a JPEG, never the raw file), sees it Received in his list;
        an empty "what" is refused on the page; a declined request shows its reason, a queued one never shows an item id;
     3. contractor B's page holds none of A's requests;
     4. the admin page lists every request with who filed it, "From you" on Nic's own, the work item it became;
     5. the Requests tab is in the portal's bottom bar and the admin nav; both pages noindex and nothing wider than 360 px. */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { serve } from './rep-portal-test.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argBase = (() => { const i = process.argv.indexOf('--base'); return i > 0 ? process.argv[i + 1] : null; })();
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
/* a 1x1 PNG */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');

function fakeWorker() {
  const users = { 'cookie-a': { id: 1, email: 'a@test.example', name: 'A', role: 'contractor' }, 'cookie-b': { id: 2, email: 'b@test.example', name: 'B', role: 'contractor' }, 'cookie-n': { id: 3, email: 'nic@test.example', name: 'Nic', role: 'admin' } };
  const st = { reqs: [
    { id: 1, user_id: 3, requester: 'owner', what: 'Nic asks for a count of waiting requests.', page: null, why: null, status: 'queued', status_note: 'placed first', item: 'W900', created_at: '2026-12-05T10:00:00Z', has_screenshot: false },
    { id: 2, user_id: 1, requester: 'contractor', what: 'A asked for dark mode.', page: 'Sweep', why: null, status: 'declined', status_note: 'Not something we will change this year.', item: null, created_at: '2026-12-05T11:00:00Z', has_screenshot: false },
    { id: 3, user_id: 1, requester: 'contractor', what: 'A asked for claim dates.', page: 'Leads', why: null, status: 'queued', status_note: 'planned', item: 'W901', created_at: '2026-12-05T12:00:00Z', has_screenshot: false }
  ], posts: [], nid: 3 };
  async function handle(route) {
    const req = route.request(); const u = new URL(req.url()); const p = u.pathname, m = req.method();
    const user = users[(req.headers().cookie || '').match(/sid=([\w-]+)/)?.[1]];
    const cors = { 'access-control-allow-origin': req.headers().origin || '*', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
    const send = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (!user) return send(401, { error: 'signed-out' });
    if (p === '/me') return send(200, { user });
    if (p === '/requests' && m === 'POST') {
      const b = JSON.parse(req.postData() || '{}'); st.posts.push(b);
      if (!b.what) return send(400, { error: 'what-required' });
      const r = { id: ++st.nid, user_id: user.id, requester: user.role === 'admin' ? 'owner' : 'contractor', what: b.what, page: b.page ?? null, why: b.why ?? null, status: 'received', status_note: null, item: null, created_at: new Date().toISOString(), has_screenshot: Boolean(b.screenshot) };
      st.reqs.push(r); return send(201, { ok: true, request: { id: r.id, status: 'received' } });
    }
    if (p === '/requests' && m === 'GET') {
      const mine = st.reqs.filter((r) => user.role === 'admin' || r.user_id === user.id).sort((a, b) => b.id - a.id)
        .map((r) => { const o = { ...r }; if (user.role === 'admin') { const f = Object.values(users).find((x) => x.id === r.user_id); o.filed_by = f.email; o.filed_by_name = f.name; } else delete o.item; return o; });
      return send(200, { rows: mine, next: null });
    }
    return send(404, { error: 'not-found' });
  }
  return { st, handle };
}

async function main() {
  let base = argBase; let server = null;
  if (!base) { const out = path.join(ROOT, 'out'); if (!fs.existsSync(out)) { console.error('no out/: run npm run build'); process.exit(2); } server = await serve(out); base = server.base; }
  const fake = fakeWorker();
  const browser = await chromium.launch();
  const ctx = async (cookie) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    if (cookie) await c.addCookies([{ name: 'sid', value: cookie, domain: 'reps.sylentt.com', path: '/', secure: true, sameSite: 'None' }]);
    await c.route('https://reps.sylentt.com/**', fake.handle);
    return c;
  };
  const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth);

  /* 1 */
  const S = await (await ctx(null)).newPage();
  await S.goto(`${base}/webdesign/rep/requests/`); await S.getByTestId('signin').waitFor();
  say((await S.getByTestId('request-row').count()) === 0, 'signed out: the sign-in form and no request');

  /* 2 */
  const pa = await (await ctx('cookie-a')).newPage();
  await pa.goto(`${base}/webdesign/rep/requests/`); await pa.getByTestId('request-form').waitFor();
  await pa.getByTestId('request-row').first().waitFor();
  await pa.getByTestId('request-submit').click();
  say(await pa.getByText('Say what should change.').isVisible() && fake.st.posts.length === 0, 'A: an empty request is refused on the page, nothing sent');
  await pa.fill('#req-what', 'The Leads list should show when each claim ends.');
  await pa.fill('#req-page', 'Leads');
  await pa.fill('#req-why', 'So I can visit before a claim lapses.');
  await pa.getByTestId('request-shot').setInputFiles({ name: 'screen.png', mimeType: 'image/png', buffer: PNG });
  await pa.getByTestId('request-shot-ready').waitFor();
  await pa.getByTestId('request-submit').click();
  await pa.getByText('Request 4 sent.', { exact: false }).waitFor();
  const post = fake.st.posts.at(-1);
  const shotBytes = Buffer.from(post?.screenshot?.b64 || '', 'base64');
  say(post?.what === 'The Leads list should show when each claim ends.' && post.page === 'Leads' && post.screenshot?.type === 'image/jpeg' && shotBytes[0] === 0xff && shotBytes[1] === 0xd8, 'A: the request goes with what, page, why and the screenshot as a JPEG');
  await pa.locator('[data-testid="request-row"][data-id="4"]').waitFor();
  say(await pa.locator('[data-testid="request-row"][data-id="4"] [data-testid="request-status"]').innerText() === 'Received', 'A: the new request reads Received in his list');
  say((await pa.locator('[data-testid="request-row"][data-id="2"] [data-testid="request-note"]').innerText()).startsWith('Not something'), 'A: a declined request shows its reason');
  const aText = await pa.getByTestId('request-list').innerText();
  say(!/W90\d/.test(aText) && !aText.includes('Nic asks'), 'A: no item id and none of Nic\'s requests on his page');
  const tabs = await pa.locator('nav a').allInnerTexts();
  say(tabs.includes('Requests') && (await pa.locator('nav a[aria-current="page"]').innerText()) === 'Requests', 'the Requests tab is in the bottom bar and marks this page');
  const robots = await pa.locator('meta[name="robots"]').getAttribute('content');
  say(/noindex/.test(robots || '') && (await wide(pa)) <= 360, `rep/requests: noindex, ${await wide(pa)}px wide`);
  await pa.goto(`${base}/webdesign/rep/sweep/`); await pa.waitForLoadState('networkidle');
  say((await wide(pa)) <= 360, `the bottom bar with five tabs fits 360 px (${await wide(pa)}px)`);

  /* 3 */
  const pb = await (await ctx('cookie-b')).newPage();
  await pb.goto(`${base}/webdesign/rep/requests/`); await pb.getByText("You haven't sent any requests yet.").waitFor();
  say(!(await pb.content()).includes('claim ends') && (await pb.getByTestId('request-row').count()) === 0, 'B: none of A\'s requests on B\'s page');

  /* 4 */
  const pn = await (await ctx('cookie-n')).newPage();
  await pn.goto(`${base}/webdesign/admin/requests/`); await pn.getByTestId('request-row').first().waitFor();
  const nText = await pn.getByTestId('request-list').innerText();
  say((await pn.getByTestId('request-row').count()) === 4 && nText.includes('From you') && nText.includes('From A') && nText.includes('Work item W901'), 'admin: every request, who filed it, From you on his own, the work item');
  say((await pn.locator('nav a').allInnerTexts()).includes('Requests'), 'admin: Requests is in the admin nav');
  const nr = await pn.locator('meta[name="robots"]').getAttribute('content');
  say(/noindex/.test(nr || ''), 'admin/requests: noindex');

  await browser.close(); server?.s.close();
  console.log(bad ? `rep-requests-test: ${bad} FAILED` : 'rep-requests-test: all arms pass');
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
