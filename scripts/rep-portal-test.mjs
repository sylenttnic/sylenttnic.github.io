#!/usr/bin/env node
/* rep-portal-test (W529): the contractor portal's pages at 360 px, in Chromium, with the reps Worker (reps.sylentt.com)
   answered by a small stateful fake through page.route, so no real session, lead or sale is touched. The live proof,
   against the real Worker, is worker-reps/proof/w529.mjs in sylentt-smb-site-generation.
     npm run build && node scripts/rep-portal-test.mjs              (serves out/ on a local port)
     node scripts/rep-portal-test.mjs --base https://sylentt.com    (the served pages; the Worker still faked)
   Arms, each able to fail:
     1. signed out: every page shows the sign-in form and no lead name; the sign-in posts the email;
     2. contractor A's day at 360 px: sweep (the picker opens on 250 m and the first sweep asks for 250, W544; location, list, map), add a no-listing lead (claimed), log a visit and a
        follow-up, the walk-in build (a photo is not sent until its consent box is ticked; the attestations go with the
        facts), the preview ready, close (band warning outside $500 to $2,000, the QR and link), confirm the owner, the
        page flips to Paid by itself, my numbers;
     3. contractor B sees none of A's leads, and A's lead card reads not found for B;
     4. every page carries noindex, no site navbar or footer, and nothing wider than 360 px. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argBase = (() => { const i = process.argv.indexOf('--base'); return i > 0 ? process.argv[i + 1] : null; })();
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };

export function serve(dir) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  return new Promise((res) => {
    const s = http.createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let f = path.join(dir, p);
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { rsp.writeHead(404); rsp.end('nf'); return; }
      rsp.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rsp);
    }).listen(0, () => res({ s, base: `http://127.0.0.1:${s.address().port}` }));
  });
}

/* ---- the fake Worker: two contractors, a world of leads, claims, activities, builds, sales ---- */
export function fakeWorker() {
  const st = { leads: [], claims: [], acts: [], builds: [], sales: [], uploads: [], nid: 100, logins: [], sweeps: [], seen: new Set(), wn: [], wnSeen: new Set(), wnPosts: [] };
  const users = { 'cookie-a': { id: 1, email: 'a@test.example', name: 'A', role: 'contractor' }, 'cookie-b': { id: 2, email: 'b@test.example', name: 'B', role: 'contractor' } };
  const id = () => ++st.nid;
  const now = () => new Date().toISOString();
  const live = (leadId) => st.claims.find((c) => c.lead_id === leadId && !c.released_at);
  const sweepLeads = [
    { place_id: 'p1', name: 'Fake Diner', lat: 41.2235, lng: -111.9730, rating: 4.6, reviews: 80, ease: 100, reasons: ['No website on its Google listing'] },
    { place_id: 'p2', name: 'Fake Plumbing', lat: 41.2210, lng: -111.9760, rating: 3.9, reviews: 12, ease: 70, reasons: ['Breaks on a phone (no mobile layout)'] }
  ];
  async function handle(route) {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname, m = req.method();
    const cookie = (req.headers().cookie || '').match(/sid=([\w-]+)/)?.[1];
    const user = users[cookie];
    const cors = { 'access-control-allow-origin': req.headers().origin || '*', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
    const send = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (p === '/auth/login') { st.logins.push(JSON.parse(req.postData() || '{}').email); return send(200, { ok: true }); }
    if (!user) return send(401, { ok: false, error: 'signed-out' });
    const body = () => { try { return JSON.parse(req.postData() || '{}'); } catch { return {}; } };
    const mineLead = (l) => l && (l.created_by === user.id || st.claims.some((c) => c.lead_id === l.id && c.user_id === user.id));
    if (p === '/me') return send(200, { user });
    /* W561: what's new, seen kept per user as the Worker keeps it */
    if (p === '/whats-new' && m === 'GET') { const un = st.wn.filter((e) => !st.wnSeen.has(`${user.id}:${e.id}`)); const tabs = {}; un.forEach((e) => { tabs[e.tab] = true; }); return send(200, { tabs, unseen: un.filter((e) => e.section), recent: st.wn }); }
    if (p === '/whats-new/seen' && m === 'POST') { const b = body(); st.wnPosts.push([user.id, b.tab]); const mk = st.wn.filter((e) => e.tab === b.tab && !st.wnSeen.has(`${user.id}:${e.id}`)); mk.forEach((e) => st.wnSeen.add(`${user.id}:${e.id}`)); return send(200, { ok: true, marked: mk.length }); }
    if (p === '/auth/logout') return send(200, { ok: true });
    if (p === '/sweep') {
      const out = sweepLeads.map((s) => {
        let l = st.leads.find((x) => x.place_id === s.place_id);
        if (!l) { l = { id: id(), place_id: s.place_id, name: s.name, lat: s.lat, lng: s.lng, rating: s.rating, reviews: s.reviews, created_by: user.id }; st.leads.push(l); }
        const c = live(l.id);
        return { id: l.id, name: l.name, lat: l.lat, lng: l.lng, rating: l.rating, reviews: l.reviews, ease_score: s.ease, reasons: s.reasons, history: s.place_id === 'p2' ? 'Emailed a preview on 2026-10-12' : null, blocked: null, claim: c ? (c.user_id === user.id ? 'yours' : 'taken') : null, claimable: !c };
      });
      st.sweeps.push({ user: user.id, radius: body().radius });
      return send(200, { ok: true, leads: out, radius: body().radius });
    }
    if (p === '/leads' && m === 'POST') { const b = body(); const l = { id: id(), place_id: null, name: b.name, phone: b.phone ?? null, address: b.address ?? null, created_by: user.id }; st.leads.push(l); return send(201, { ok: true, id: l.id }); }
    let r;
    if ((r = p.match(/^\/leads\/(\d+)\/claim$/))) { const lid = +r[1]; const c = live(lid); if (c && c.user_id !== user.id) return send(409, { error: 'taken' }); if (!c) st.claims.push({ id: id(), lead_id: lid, user_id: user.id, claimed_at: now(), expires_at: new Date(Date.now() + 30 * 864e5).toISOString() }); return send(201, { ok: true }); }
    if ((r = p.match(/^\/claims\/(\d+)\/release$/))) { const c = st.claims.find((x) => x.id === +r[1] && x.user_id === user.id); if (c) c.released_at = now(); return send(200, { ok: true }); }
    if ((r = p.match(/^\/leads\/(\d+)\/activities$/))) {
      const lid = +r[1];
      if (!mineLead(st.leads.find((l) => l.id === lid))) return send(404, { error: 'not-found' });
      if (m === 'POST') { const b = body(); st.acts.push({ id: id(), lead_id: lid, user_id: user.id, kind: b.kind, body: b.body ?? null, due_at: b.due_at || null, created_at: now() }); return send(201, { ok: true }); }
      return send(200, { rows: st.acts.filter((a) => a.lead_id === lid && a.user_id === user.id).reverse() });
    }
    if ((r = p.match(/^\/leads\/(\d+)$/))) { const l = st.leads.find((x) => x.id === +r[1]); return mineLead(l) ? send(200, { lead: l }) : send(404, { error: 'not-found' }); }
    if (p === '/pipeline') {
      const rows = st.claims.filter((c) => c.user_id === user.id && !c.released_at).reverse().map((c) => {
        const l = st.leads.find((x) => x.id === c.lead_id);
        const b = st.builds.filter((x) => x.lead_id === l.id && x.user_id === user.id).at(-1);
        const s = st.sales.filter((x) => x.lead_id === l.id && x.user_id === user.id).at(-1);
        const a = st.acts.filter((x) => x.lead_id === l.id && x.user_id === user.id);
        const last = a.at(-1);
        return { claim_id: c.id, claimed_at: c.claimed_at, expires_at: c.expires_at, ...l, build_state: b?.state ?? null, preview_url: b?.preview_url ?? null, sale_state: s?.state ?? null, follow_up_due: last?.kind === 'follow_up' ? last.due_at : null, last_kind: last?.kind ?? null };
      });
      return send(200, { rows, next: null });
    }
    if (p === '/follow-ups') {
      const rows = st.acts.filter((a) => a.user_id === user.id && a.kind === 'follow_up' && Date.parse(a.due_at) <= Date.now() + 864e5 && !st.acts.some((x) => x.lead_id === a.lead_id && x.user_id === user.id && x.id > a.id))
        .map((a) => ({ ...a, name: st.leads.find((l) => l.id === a.lead_id).name }));
      return send(200, { rows });
    }
    if (p === '/uploads' && m === 'POST') { if (u.searchParams.get('owner_consent') !== '1') return send(400, { error: 'owner-consent-required' }); st.uploads.push({ id: id(), lead_id: +u.searchParams.get('lead_id'), user_id: user.id }); return send(201, { ok: true }); }
    if (p === '/uploads') return send(200, { rows: st.uploads.filter((x) => x.lead_id === +u.searchParams.get('lead_id') && x.user_id === user.id && !x.removed) });
    if ((r = p.match(/^\/uploads\/(\d+)\/remove$/))) { const x = st.uploads.find((y) => y.id === +r[1] && y.user_id === user.id); if (x) x.removed = true; return send(200, { ok: true }); }
    if (p === '/builds' && m === 'POST') {
      const b = body();
      if (b.facts && (b.facts.owner_words !== true || b.facts.no_listing !== true)) return send(400, { error: 'owner-words-unconfirmed' });
      st.lastBuild = b; const x = { id: id(), lead_id: b.lead_id, user_id: user.id, kind: b.facts ? 'walk-in' : 'listing', state: 'fired', preview_url: null, requested_at: now() }; st.builds.push(x); return send(201, { ok: true, build: x });
    }
    if (p === '/builds') return send(200, { rows: st.builds.filter((x) => x.user_id === user.id).reverse(), next: null });
    if (p === '/sales' && m === 'POST') { const b = body(); if (![1, 2, 3].includes(b.design)) return send(409, { error: 'design-first' }); const s = { id: id(), lead_id: b.lead_id, user_id: user.id, kind: b.kind, build_fee_cents: b.fee_cents, design: b.design, state: 'pending', owner_confirmed_at: null }; st.sales.push(s); return send(201, { ok: true, sale: s, pay_url: `https://reps.sylentt.com/rep/pay/s${s.id}.${'x'.repeat(43)}`, link_expires_at: new Date(Date.now() + 7 * 864e5).toISOString() }); }
    if (p === '/sales') return send(200, { rows: st.sales.filter((x) => x.user_id === user.id).reverse(), next: null });
    if ((r = p.match(/^\/sales\/(\d+)\/confirm-owner$/))) { const s = st.sales.find((x) => x.id === +r[1] && x.user_id === user.id); if (!s) return send(404, { error: 'not-found' }); s.owner_confirmed_at = now(); return send(200, { ok: true, owner_confirmed_at: s.owner_confirmed_at }); }
    if ((r = p.match(/^\/sales\/(\d+)$/))) { const s = st.sales.find((x) => x.id === +r[1] && x.user_id === user.id); return s ? send(200, { sale: s }) : send(404, { error: 'not-found' }); }
    /* W549: the celebration list and its server-side seen mark, per contractor and per sale (paid only). */
    if (p === '/celebrations' && m === 'GET') return send(200, { sales: st.sales.filter((s) => s.user_id === user.id && s.state === 'paid' && !st.seen.has(`${user.id}:${s.id}`)).reverse()
      .map((s) => ({ id: s.id, business: st.leads.find((l) => l.id === s.lead_id)?.name ?? null, kind: s.kind, fee_cents: s.build_fee_cents, paid_at: now() })) });
    if (p === '/celebrations/seen' && m === 'POST') { let marked = 0; for (const sid of body().sale_ids || []) { const s = st.sales.find((x) => x.id === sid && x.user_id === user.id && x.state === 'paid'); if (s && !st.seen.has(`${user.id}:${s.id}`)) { st.seen.add(`${user.id}:${s.id}`); marked++; } } return send(200, { ok: true, marked }); }
    if (p === '/numbers') {
      const paid = st.sales.filter((s) => s.user_id === user.id && s.state === 'paid');
      return send(200, { numbers: { contacts: new Set(st.acts.filter((a) => a.user_id === user.id).map((a) => a.lead_id)).size, builds: 0, previews: st.builds.filter((b) => b.user_id === user.id && b.state === 'ready').length, sales_paid: paid.length, sales_pending: 0, fees_cents: paid.reduce((t, s) => t + s.build_fee_cents, 0),
        commission: { held: { cents: paid.reduce((t, s) => t + s.build_fee_cents / 2, 0), n: paid.length }, payable: { cents: 0, n: 0 }, paid: { cents: 0, n: 0 } }, follow_ups_due: 0 }, guidance: { min_cents: 50000, max_cents: 200000 } });
    }
    return send(404, { error: 'not-found' });
  }
  return { st, handle };
}

const PAGES = ['', 'sweep/', 'leads/', 'lead/?id=1', 'build/?lead=1', 'close/?lead=1', 'numbers/'];

async function main() {
  let server = null, base = argBase;
  if (!base) { const out = path.join(ROOT, 'out'); if (!fs.existsSync(out)) { console.error('no out/: run npm run build'); process.exit(2); } server = await serve(out); base = server.base; }
  const browser = await chromium.launch();
  const fake = fakeWorker();
  const ctx = async (cookie, extra = {}) => {
    const c = await browser.newContext({ ...extra, viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, geolocation: { latitude: 41.2230, longitude: -111.9738 }, permissions: ['geolocation'], serviceWorkers: 'block' });
    if (cookie) await c.addCookies([{ name: 'sid', value: cookie, domain: 'reps.sylentt.com', path: '/', secure: true, sameSite: 'None' }]);   /* the local server is another site; sylentt.com and reps.sylentt.com are one site, where the Worker's Lax cookie goes */
    await c.route('https://reps.sylentt.com/**', fake.handle);
    await c.route(/googletagmanager|google-analytics|facebook/, (r) => r.fulfill({ status: 204 }));
    return c;
  };
  const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); } };
  const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth);

  /* 1. signed out */
  {
    const c = await ctx(null); const page = await c.newPage();
    for (const p of PAGES) {
      await page.goto(`${base}/webdesign/rep/${p}`);
      await page.getByTestId('signin').waitFor({ timeout: 10000 });
      say(!(await page.content()).includes('Fake Diner'), `signed out ${p || '/'}: sign-in form, no lead`);
    }
    await page.fill('#email', 'a@test.example'); await page.getByRole('button', { name: 'Send sign-in link' }).click();
    await page.getByText('Check your email').waitFor();
    say(fake.st.logins.includes('a@test.example'), 'sign-in posts the email to /auth/login');
    await c.close();
  }

  /* 2. A's day */
  const A = await ctx('cookie-a'); const pa = await A.newPage();
  await pa.goto(`${base}/webdesign/rep/`); await pa.getByTestId('signed-in-as').waitFor(); await shot(pa, '01-home-a');
  say(await pa.locator('nav[aria-label="Main sections"] a').count() === 5, 'home: five tabs (Playbook, W532; Requests, W552)');
  await pa.goto(`${base}/webdesign/rep/sweep/`); await pa.getByTestId('sweep-go').waitFor();
  say(await pa.locator('#radius').inputValue() === '250', 'sweep: the picker opens on 250 m (W544)');
  say((await pa.locator('#radius option').evaluateAll((os) => os.map((o) => o.value))).includes('2000'), 'sweep: 2 km can still be picked');
  await pa.getByTestId('sweep-go').click();
  await pa.getByTestId('sweep-count').waitFor();
  say(fake.st.sweeps.at(-1)?.radius === 250, 'sweep: the first sweep, picker untouched, asks for 250 m (W544)');
  say((await pa.getByTestId('sweep-card').count()) === 2, 'sweep: two ranked cards');
  say((await pa.getByTestId('sweep-card').first().innerText()).includes('Ease 100'), 'sweep: the easiest first, with its score');
  say((await pa.content()).includes('Emailed a preview on 2026-10-12'), 'sweep: history shown');
  await shot(pa, '02-sweep-list');
  await pa.getByTestId('view-map').click(); await pa.getByTestId('sweep-map').waitFor(); await shot(pa, '03-sweep-map');
  say(await pa.locator('[data-testid="sweep-map"] a').count() === 2, 'sweep: the map plots both');
  await pa.getByTestId('claim').first().click(); await pa.getByText('Yours').first().waitFor();
  say(true, 'sweep: claim turns the card to Yours');

  await pa.goto(`${base}/webdesign/rep/leads/`); await pa.getByTestId('leads-count').waitFor();
  await pa.fill('#add-name', 'Fake Walk-in Barber'); await pa.fill('#add-phone', '801-555-0100');
  await pa.getByRole('button', { name: 'Add and claim' }).click();
  await pa.waitForURL(/\/lead\/\?id=\d+/); await pa.getByTestId('lead-name').waitFor();
  const leadId = Number(new URL(pa.url()).searchParams.get('id'));
  say((await pa.getByTestId('lead-name').innerText()) === 'Fake Walk-in Barber', 'walk-in lead added and claimed, card opens');
  await pa.getByTestId('log-save').click(); await pa.getByText('Saved.').waitFor();
  await pa.getByLabel('Follow up').check();
  await pa.fill('#due', '2026-01-02T10:00'); await pa.fill('#note', 'Back Thursday'); await pa.getByTestId('log-save').click();
  await pa.locator('[data-testid="history"] li').nth(1).waitFor();
  say((await pa.getByTestId('history').innerText()).includes('Back Thursday'), 'lead card: visit and follow-up logged, history shows them');
  await shot(pa, '04-lead-card');

  await pa.getByTestId('go-build').click(); await pa.getByTestId('walkin-form').waitFor();
  await pa.fill('#f-trade', 'barber'); await pa.fill('#f-city', 'Ogden'); await pa.fill('#f-state', 'ut'); await pa.fill('#f-services', 'Haircuts\nBeard trims');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await pa.getByTestId('photo-input').setInputFiles({ name: 'shop.png', mimeType: 'image/png', buffer: png });
  await pa.getByTestId('photo-send').click();
  await pa.getByText('Tick the box before this photo is sent.').waitFor();
  say(fake.st.uploads.length === 0, 'build: an unticked photo is not sent');
  await pa.getByTestId('photo-consent').check(); await pa.getByTestId('photo-send').click();
  await pa.getByTestId('photos-sent').waitFor();
  say(fake.st.uploads.length === 1, 'build: the ticked photo is sent with owner_consent=1');
  await shot(pa, '05-build-form');
  await pa.getByTestId('attest-owner').check(); await pa.getByTestId('attest-nolisting').check();
  await pa.getByTestId('build-submit').click(); await pa.getByTestId('build-done').waitFor();
  const f = fake.st.lastBuild?.facts || {};
  say(f.owner_words === true && f.no_listing === true && f.state === 'UT' && f.services?.length === 2, 'build: the facts carry both attestations, the state upper-cased, services as a list');
  await shot(pa, '06-build-done');

  fake.st.builds.find((b) => b.lead_id === leadId).state = 'ready';
  fake.st.builds.find((b) => b.lead_id === leadId).preview_url = 'https://fake-walkin-barber-ogden-ut.webdesign.sylentt.com';
  await pa.goto(`${base}/webdesign/rep/lead/?id=${leadId}`); await pa.getByTestId('preview-link').waitFor();
  say((await pa.getByTestId('build-state').innerText()) === 'Preview ready', 'lead card: preview ready with its link');
  await pa.getByTestId('go-close').click(); await pa.getByTestId('close-form').waitFor();
  await pa.fill('[data-testid="fee"]', '300');
  say((await pa.content()).includes('$300 is outside the usual $500 to $2,000'), 'close: band warning below $500');
  await pa.fill('[data-testid="fee"]', '750');
  say(!(await pa.content()).includes('is outside the usual'), 'close: no warning inside the band');
  /* W557: no link until the design the owner chose is picked; each option opens that design */
  await pa.getByTestId('make-link').click();
  say((await pa.content()).includes('Pick the design the owner chose.') && !fake.st.sales.some((x) => x.lead_id === leadId), 'close: no design picked, no sale and the screen says why');
  say((await pa.getByTestId('design-see-2').getAttribute('href')) === 'https://fake-walkin-barber-ogden-ut.webdesign.sylentt.com/v2/' && (await pa.getByTestId('design-see-1').getAttribute('href')) === 'https://fake-walkin-barber-ogden-ut.webdesign.sylentt.com/', 'close: each design option opens that design of the preview');
  await pa.getByTestId('design-2').check();
  await pa.getByTestId('make-link').click(); await pa.locator('[data-testid="qr"] svg').waitFor();
  say((await pa.getByTestId('pay-url').inputValue()).startsWith('https://reps.sylentt.com/rep/pay/s'), 'close: the QR and the pay link');
  say(fake.st.sales.find((x) => x.lead_id === leadId)?.design === 2, 'close: the sale records the design picked (2)');
  await shot(pa, '07-close-qr');
  await pa.getByTestId('confirm-owner').click(); await pa.getByTestId('confirmed').waitFor();
  say(true, 'close: Confirm I met the owner, recorded');
  fake.st.sales.find((s) => s.lead_id === leadId).state = 'paid';
  await pa.getByTestId('paid').waitFor({ timeout: 12000 });
  say(true, 'close: the page flips to Paid by itself');
  await shot(pa, '08-close-paid');
  await pa.goto(`${base}/webdesign/rep/numbers/`); await pa.getByTestId('n-held').waitFor();
  say((await pa.getByTestId('n-held').innerText()) === '$375' && (await pa.getByTestId('n-sales').innerText()) === '1', 'numbers: one sale, $375 held');
  await shot(pa, '09-numbers');
  await pa.goto(`${base}/webdesign/rep/leads/`); await pa.getByTestId('lead-row').first().waitFor();
  await pa.getByRole('button', { name: 'Sold' }).click();
  say((await pa.getByTestId('leads-list').innerText()).includes('Fake Walk-in Barber') && (await pa.getByTestId('lead-row').count()) === 1, 'leads: Sold filter shows the sale');
  await shot(pa, '10-leads');

  /* 3. B */
  const B = await ctx('cookie-b'); const pb = await B.newPage();
  await pb.goto(`${base}/webdesign/rep/leads/`); await pb.getByTestId('leads-count').waitFor();
  say(!(await pb.content()).includes('Fake Walk-in Barber'), 'B: none of A\'s leads in Leads');
  await pb.goto(`${base}/webdesign/rep/lead/?id=${leadId}`); await pb.getByText("This lead isn't yours, or it doesn't exist.").waitFor();
  say(!(await pb.content()).includes('Fake Walk-in Barber'), 'B: A\'s lead card reads not found');
  /* W544: B's own first sweep also opens on 250 m, and A's claim reads Taken for B, never Yours */
  await pb.goto(`${base}/webdesign/rep/sweep/`); await pb.getByTestId('sweep-go').waitFor();
  say(await pb.locator('#radius').inputValue() === '250', 'B: the picker opens on 250 m');
  await pb.getByTestId('sweep-go').click(); await pb.getByTestId('sweep-count').waitFor();
  say(fake.st.sweeps.at(-1)?.user === 2 && fake.st.sweeps.at(-1)?.radius === 250, 'B: B\'s sweep asks for 250 m, as B');
  const bCards = await pb.getByTestId('sweep-card').allInnerTexts();
  say(bCards.some((t) => t.includes('Taken')) && !bCards.some((t) => t.includes('Yours')), 'B: A\'s claim reads Taken for B, not Yours');

  /* 4. noindex, no site chrome, nothing wider than 360 px */
  for (const p of PAGES.map((x) => x.replace('id=1', `id=${leadId}`).replace('lead=1', `lead=${leadId}`))) {
    await pa.goto(`${base}/webdesign/rep/${p}`); await pa.waitForLoadState('networkidle');
    const robots = await pa.locator('meta[name="robots"]').getAttribute('content');
    const w = await wide(pa);
    say(/noindex/.test(robots || '') && (await pa.locator('footer').count()) === 0 && w <= 360, `${p || '/'}: noindex, no site footer, ${w}px wide`);
  }

  /* 5. W558: the tab bar's five labels keep apart and inside their columns, and Sign out stays on one line, at 360 and 320 px */
  const frame = () => pa.evaluate(() => {
    const labels = [...document.querySelectorAll('[data-tab-label]')].map((e) => ({ b: e.getBoundingClientRect(), col: e.closest('li').getBoundingClientRect(), fs: parseFloat(getComputedStyle(e).fontSize) }));
    const gaps = labels.slice(1).map((l, i) => l.b.left - labels[i].b.right);
    const inside = labels.every((l) => l.b.left >= l.col.left - 0.5 && l.b.right <= l.col.right + 0.5);
    const so = document.querySelector('[data-testid="signout"]');
    const r = document.createRange(); r.selectNodeContents(so);
    const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
    return { n: labels.length, minGap: Math.min(...gaps), inside, minFont: Math.min(...labels.map((l) => l.fs)), signoutLines: lines };
  });
  const frameOk = (f) => f.n === 5 && f.minGap >= 8 && f.inside && f.minFont >= 12 && f.signoutLines === 1;
  await pa.goto(`${base}/webdesign/rep/numbers/`); await pa.waitForLoadState('networkidle');
  for (const width of [360, 320]) {
    await pa.setViewportSize({ width, height: 780 });
    const f = await frame();
    say(frameOk(f), `frame ${width}px: five labels ${f.minGap.toFixed(1)}px apart at least, each inside its column, ${f.minFont}px or more, Sign out on ${f.signoutLines} line`);
    await shot(pa, `w558-frame-${width}`);
  }
  await pa.setViewportSize({ width: 360, height: 780 });
  await pa.addStyleTag({ content: '[data-testid="tabbar"]{display:flex!important}[data-testid="tabbar"] li{flex:1 1 0%}[data-testid="tabbar"] a{font-size:16px!important}[data-tab-label]{white-space:normal!important}[data-testid="signout"]{white-space:normal!important}' });
  say(!frameOk(await frame()), 'frame mutant (the old styles) caught at 360px');
  /* 6. W561: what's new. One entry on Leads with a section; A's dot clears when A opens Leads, B's stays */
  fake.st.wn = [{ id: 't-wn', shipped_on: new Date().toISOString().slice(0, 10), tab: 'leads', section: 'add-walkin', title: 'Add a walk-in', body: 'Add a business you walked into.' }];
  const dotInfo = (page) => page.evaluate(() => {
    const dots = [...document.querySelectorAll('.wn-dot')].map((d) => d.getAttribute('data-testid'));
    const d = document.querySelector('.wn-dot');
    if (!d) return { dots };
    const cs = getComputedStyle(d);
    const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bar = getComputedStyle(d.closest('nav')).backgroundColor;
    const [L1, L2] = [lum(cs.backgroundColor), lum(bar)].sort((a, b) => b - a);
    const its = cs.animationIterationCount === 'infinite' ? Infinity : parseFloat(cs.animationIterationCount || '1');
    const total = cs.animationName === 'none' ? 0 : parseFloat(cs.animationDuration) * its + parseFloat(cs.animationDelay || '0');
    const link = d.closest('a');
    return { dots, contrast: (L1 + 0.05) / (L2 + 0.05), anim: cs.animationName, total, name: link.textContent.replace(/\s+/g, ' ').trim() };
  });
  const dotOk = (i) => i.dots.length === 1 && i.dots[0] === 'wn-dot-leads' && i.contrast >= 3 && i.total <= 5 && /new/.test(i.name);
  const A1 = await ctx('cookie-a'); const a1 = await A1.newPage();
  await a1.goto(`${base}/webdesign/rep/numbers/`); await a1.locator('.wn-dot').waitFor();
  const i1 = await dotInfo(a1);
  say(dotOk(i1), `whats-new: A sees the dot on Leads only (${i1.dots.join()}), contrast ${i1.contrast?.toFixed(2)}:1, pulse ${i1.total}s, name "${i1.name}"`);
  await shot(a1, 'w561-dot-360');
  await A1.close();
  const RM = await ctx('cookie-a', { reducedMotion: 'reduce' }); const rm = await RM.newPage();
  await rm.goto(`${base}/webdesign/rep/numbers/`); await rm.locator('.wn-dot').waitFor();
  say((await dotInfo(rm)).anim === 'none', 'whats-new: reduced motion, the dot does not pulse');
  await RM.close();
  /* mutants: an endless pulse and a low-contrast dot fail the judge */
  const MX = await ctx('cookie-a'); const mx = await MX.newPage();
  await mx.goto(`${base}/webdesign/rep/numbers/`); await mx.locator('.wn-dot').waitFor();
  await mx.addStyleTag({ content: '.wn-dot{animation-iteration-count:infinite!important}' });
  say(!dotOk(await dotInfo(mx)), 'whats-new mutant: an endless pulse caught');
  await mx.addStyleTag({ content: '.wn-dot{animation-iteration-count:3!important;background:#f4d6d6!important}' });
  say(!dotOk(await dotInfo(mx)), 'whats-new mutant: a low-contrast dot caught');
  await MX.close();
  /* mutant: the page not posting seen (the POST swallowed): the dot comes back */
  const MP = await ctx('cookie-a'); await MP.route('https://reps.sylentt.com/whats-new/seen', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}', headers: { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true' } }));
  const mp = await MP.newPage(); await mp.goto(`${base}/webdesign/rep/leads/`); await mp.waitForLoadState('networkidle');
  await mp.goto(`${base}/webdesign/rep/numbers/`); await mp.waitForLoadState('networkidle');
  say((await mp.locator('.wn-dot').count()) === 1, 'whats-new mutant: no seen posted, the dot returns (the reload arm below would fail)');
  await MP.close();
  /* A opens Leads: the section is marked once, seen is posted, and the dot and label are gone after */
  const A2 = await ctx('cookie-a'); const a2 = await A2.newPage();
  await a2.goto(`${base}/webdesign/rep/leads/`); await a2.locator('#add-walkin [data-wn-label]').waitFor({ timeout: 8000 }).catch(() => {});
  const marked = await a2.locator('#add-walkin [data-wn-label]').count();
  await shot(a2, 'w561-section-360');
  await a2.waitForLoadState('networkidle');
  say(marked === 1 && fake.st.wnPosts.some(([u, t]) => u === 1 && t === 'leads'), 'whats-new: A opens Leads, the section shows "New" once and seen is posted');
  await a2.reload(); await a2.waitForLoadState('networkidle');
  await a2.goto(`${base}/webdesign/rep/numbers/`); await a2.waitForLoadState('networkidle');
  say((await a2.locator('.wn-dot').count()) === 0, 'whats-new: after A opened Leads, no dot for A');
  await a2.goto(`${base}/webdesign/rep/leads/`); await a2.waitForLoadState('networkidle');
  say((await a2.locator('[data-wn-label]').count()) === 0, 'whats-new: and no label on the second visit');
  await A2.close();
  const A3 = await ctx('cookie-a'); const a3 = await A3.newPage();
  await a3.goto(`${base}/webdesign/rep/numbers/`); await a3.waitForLoadState('networkidle');
  say((await a3.locator('.wn-dot').count()) === 0, 'whats-new: A on a second device sees no dot (seen is kept by the server, not the browser)');
  await A3.close();
  const B2 = await ctx('cookie-b'); const b2 = await B2.newPage();
  await b2.goto(`${base}/webdesign/rep/numbers/`); await b2.locator('.wn-dot').waitFor({ timeout: 8000 }).catch(() => {});
  say((await b2.locator('.wn-dot-leads, [data-testid="wn-dot-leads"]').count()) === 1, 'whats-new: B still sees the dot after A cleared his');
  await b2.goto(`${base}/webdesign/rep/`); await b2.getByTestId('whats-new').waitFor();
  const home = await b2.getByTestId('whats-new').innerText();
  say(home.includes('Add a walk-in') && (await b2.getByTestId('whats-new').locator('a').first().getAttribute('href')) === '/webdesign/rep/leads/#add-walkin', 'whats-new: the home list shows the entry, linking to its tab and section');
  await shot(b2, 'w561-home-360');
  await B2.close();
  fake.st.wn = [];
  const E = await ctx('cookie-b'); const ep = await E.newPage();
  await ep.goto(`${base}/webdesign/rep/`); await ep.getByTestId('whats-new-empty').waitFor();
  say(true, 'whats-new: the empty state reads when nothing is new');
  await E.close();

  await browser.close(); server?.s.close();
  console.log(bad ? `rep-portal-test: ${bad} FAILED` : 'rep-portal-test: all arms pass');
  process.exit(bad ? 1 : 0);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
