#!/usr/bin/env node
/* admin-portal-test (W530): Nic's admin pages in Chromium with the reps Worker faked through page.route, so no real row
   is touched. The live proof against the real Worker is worker-reps/proof/w530.mjs in sylentt-smb-site-generation.
     npm run build && node scripts/admin-portal-test.mjs
   Arms, each able to fail: signed out, every page shows the sign-in and nothing else; a contractor session sees the
   admins-only notice and the pages ask the Worker for no /admin/ route; as admin, every page renders its data without a
   page error, at 360 px and 1280 px, noindex, with no site navbar or footer; the refund button shows on every
   paid plan sale, whatever its window, and on no outright or refunded one (W570 CF2: the Worker judges the window), and posts the
   day the customer asked to /sales/:id/refund after the confirm; a territory drawn by four taps posts a closed
   polygon; a payout posts the ticked commission. */
import path from 'node:path';
import { createRequire } from 'node:module';
import { serve } from './rep-portal-test.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); };
const PAGES = ['', 'contractors/', 'territories/', 'sales/', 'payouts/', 'spend/', 'hubspot/', 'settings/'];
const USERS = [{ id: 1, email: 'nic@example.test', name: 'Nic', role: 'admin', status: 'active', created_at: '2026-12-01' }, { id: 2, email: 'a@example.test', name: 'Avery', role: 'contractor', status: 'active', created_at: '2026-12-01' }];
const DATA = {
  '/admin/users': { users: USERS }, '/admin/users/2/rates': { rates: [{ id: 1, rate: 0.5, effective_from: '2026-12-01T00:00:00Z' }], in_force: { id: 1, rate: 0.5, effective_from: '2026-12-01T00:00:00Z' } },
  '/admin/territories': { territories: [{ id: 1, name: 'Ogden', no_auto_builds: true, polygon: { type: 'Polygon', coordinates: [[[-112, 41.2], [-111.9, 41.2], [-111.9, 41.3], [-112, 41.3], [-112, 41.2]]] }, members: [{ id: 2, email: 'a@example.test', name: 'Avery' }] }] },
  '/admin/leads': { rows: [{ id: 7, name: 'Test Barber', trade: 'barber', lat: 41.22, lng: -111.97, claimed_by: 2, expires_at: '2026-12-30T00:00:00Z', last_activity_at: '2026-12-05T00:00:00Z', sales_paid: 1 }], next: null },
  '/admin/sales': { rows: [{ id: 12, lead_name: 'Test Barber', user_id: 2, kind: 'plan', build_fee_cents: 75000, state: 'paid', paid_at: '2026-12-05T00:00:00Z', refund_window_ends_at: '2026-12-19T00:00:00Z', commission_cents: 37500, commission_state: 'held', refundable: true },
    { id: 11, lead_name: 'Old Shop', user_id: 2, kind: 'plan', build_fee_cents: 90000, state: 'paid', paid_at: '2026-11-01T00:00:00Z', refund_window_ends_at: '2026-11-15T00:00:00Z', commission_cents: 45000, commission_state: 'payable', refundable: false },
    { id: 10, lead_name: 'Outright Shop', user_id: 2, kind: 'outright', build_fee_cents: 90000, state: 'paid', paid_at: '2026-12-05T00:00:00Z', refund_window_ends_at: null, commission_cents: 45000, commission_state: 'payable', refundable: false },
    { id: 9, lead_name: 'Refunded Shop', user_id: 2, kind: 'plan', build_fee_cents: 75000, state: 'refunded', paid_at: '2026-12-05T00:00:00Z', refund_window_ends_at: '2026-12-19T00:00:00Z', commission_cents: 0, commission_state: 'void', refundable: false }], next: null },
  '/admin/ledger': { contractors: [{ user_id: 2, totals: { held: { cents: 37500 }, payable: { cents: 45000 }, paid: { cents: 0 }, void: { cents: 0 }, clawback_open_cents: 0, clawback_netted_cents: 0, owed_cents: 45000, reconciles: true }, commissions: [{ id: 5, sale_id: 11, amount_cents: 45000, state: 'payable', created_at: '2026-11-01' }], adjustments: [], payouts: [] }], sales: [] },
  '/admin/spend': { month: '2026-12', cap_cents: 5000, total_cents: 64, calls: 2, left_cents: 4936, by_user: [{ user_id: 2, email: 'a@example.test', name: 'Avery', cents: 64, n: 2 }], by_api: [{ api: 'places_nearby', cents: 64, n: 2 }], rows: [{ id: 1, user_id: 2, api: 'places_nearby', est_cents: 32, at: '2026-12-05T00:00:00Z' }] },
  '/admin/hubspot': { queued: 1, done: 20, dead: 1, dead_rows: [{ id: 3, entity: 'lead', entity_id: 7, attempts: 8, last_error: 'hubspot 400', created_at: '2026-12-04T00:00:00Z' }] },
  '/admin/settings': { settings: { refund_window_days: { value: 14, updated_at: null, note: 'refund window from payment (days)' }, plan_price_id: { value: 'price_x', updated_at: null, note: 'Stripe Price id' }, ease_weights: { value: { no_site: 100 }, updated_at: null, note: 'ease weights' } } },
  '/admin/audit': { rows: [{ id: 1, who: 1, what: 'user.create', before: null, after: { id: 2 }, at: '2026-12-01T00:00:00Z' }], next: null },
};

const { s, base } = await serve(path.resolve('out'));
const browser = await chromium.launch();
async function ctx(role, width = 360) {
  const c = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
  const posts = []; const adminReads = [];
  await c.route('https://reps.sylentt.com/**', async (r) => {
    const u = new URL(r.request().url()); const p = u.pathname; const m = r.request().method();
    const body = (st, j) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(j), headers: { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true' } });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST' } });
    if (!role) return body(401, { ok: false, error: 'signed-out' });
    if (p === '/me') return body(200, { user: USERS[role === 'admin' ? 0 : 1] });
    if (p.startsWith('/admin/')) adminReads.push(p);
    if (role !== 'admin' && (p.startsWith('/admin/') || p.endsWith('/refund'))) return body(403, { ok: false, error: 'forbidden' });
    if (m === 'POST') { posts.push({ p, b: r.request().postDataJSON() }); return body(p === '/admin/territories' ? 201 : 200, { ok: true, payout: { total_cents: 45000 }, changed: [] }); }
    return body(DATA[p] ? 200 : 404, DATA[p] || { ok: false, error: 'not-found' });
  });
  return { c, posts, adminReads };
}
const go = async (page, p) => { await page.goto(`${base}/webdesign/admin/${p}`); };
try {
  { const { c } = await ctx(null); const page = await c.newPage();
    for (const p of PAGES) { await go(page, p); await page.getByTestId('signin').waitFor(); }
    say((await page.locator('nav[aria-label="Admin sections"]').count()) === 0, 'signed out: every page shows the sign-in, no admin navigation');
    await c.close(); }
  { const { c, adminReads } = await ctx('contractor'); const page = await c.newPage();
    for (const p of PAGES) { await go(page, p); await page.getByTestId('not-admin').waitFor(); }
    say(adminReads.length === 0, `a contractor sees "admins only" on every page and the pages ask for no /admin/ route (${adminReads.length})`);
    await c.close(); }
  for (const width of [360, 1280]) {
    const { c, posts } = await ctx('admin', width); const page = await c.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    for (const p of PAGES) {
      await go(page, p); await page.locator('nav[aria-label="Admin sections"]').waitFor(); await page.waitForTimeout(400);
      const robots = await page.locator('meta[name="robots"]').first().getAttribute('content');
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      const footer = await page.locator('footer').count();
      say(/noindex/.test(robots || '') && w <= width && footer === 0 && !(await page.getByRole('status').filter({ hasText: 'Loading' }).count()), `${width}px ${p || 'home'}: renders, noindex, no footer, ${w}px wide`);
    }
    if (width === 360) {
      await go(page, 'sales/'); await page.getByTestId('tab-sales').click(); await page.getByTestId('sale-12').waitFor();
      await page.getByTestId('sale-9').waitFor(); const shown = []; for (const id of [12, 11, 10, 9]) if (await page.getByTestId(`refund-${id}`).count()) shown.push(id);
      say(shown.join() === '12,11', `refund shows on every paid plan sale, inside its window or not, and on no outright or refunded one (${shown.join()})`);
      await page.getByTestId('refund-12').click(); await page.getByTestId('refund-asked-12').fill('2026-12-10'); await page.getByTestId('refund-yes-12').click(); await page.waitForTimeout(300);
      say(posts.some((x) => x.p === '/sales/12/refund' && x.b?.requested_at === '2026-12-10T00:00:00.000Z'), 'the confirmed refund posts the day the customer asked to /sales/12/refund');
      await go(page, 'territories/'); await page.getByTestId('t-new').click();
      await page.fill('#t-name', 'Test area');
      await page.getByTestId('plot').scrollIntoViewIfNeeded(); const box = await page.getByTestId('plot').boundingBox();
      for (const [fx, fy] of [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]]) await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
      await page.getByTestId('t-save').click(); await page.waitForTimeout(300);
      const t = posts.find((x) => x.p === '/admin/territories');
      const ring = t?.b?.polygon?.coordinates?.[0] || [];
      say(ring.length === 5 && JSON.stringify(ring[0]) === JSON.stringify(ring[4]) && t.b.no_auto_builds === true, `four taps post a closed polygon (${ring.length} points) with the switch on`);
      await go(page, 'payouts/'); await page.selectOption('#p-user', '2'); await page.getByTestId('pick-5').check(); await page.fill('#p-ref', 'T-1'); await page.getByTestId('p-submit').click(); await page.waitForTimeout(300);
      const po = posts.find((x) => x.p === '/admin/payouts');
      say(po && po.b.user_id === 2 && JSON.stringify(po.b.commission_ids) === '[5]' && po.b.reference === 'T-1', 'a payout posts the ticked commission and its reference');
    }
    say(errors.length === 0, `${width}px: no page errors ${errors.join(' | ')}`);
    await c.close();
  }
} finally { await browser.close(); s.close(); }
console.log(bad ? `admin-portal-test: ${bad} FAIL` : 'admin-portal-test: PASS');
process.exit(bad ? 1 : 0);
