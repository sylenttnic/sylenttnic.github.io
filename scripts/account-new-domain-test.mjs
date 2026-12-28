#!/usr/bin/env node
/* account-new-domain-test (W724): asking for a new domain and picking one on the account page, in Chromium, with the Worker
   (clients.sylentt.com) answered by page.route. Nothing real is touched. account-registrant-test runs it, so the gate does.
     npm run build && node scripts/account-new-domain-test.mjs
   Arms: each state shows its own block and only its own; nothing is sent on load; the ask and the pick each send one POST with the
   session; each refusal shows its line; no block for an owner with a domain of their own, an ended plan, an older Worker that does not
   say, or a registration begun; a form already open when a registration starts closes on the 409, with the reason. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'out');
const { new_domain: N, registrant: R } = (await import(pathToFileURL(path.join(ROOT, 'app/webdesign/account/words.ts')).href)).WORDS;
const COM = { name: 'regtestplumbing.com', firstYearCents: 1044, renewalCents: 1144 }, NET = { name: 'regtestplumbing.net', firstYearCents: 1300, renewalCents: 1300 };
const ACCOUNT = { name: 'New Domain Test Co', ready: true, plan: 'trial', trial_ends: null, design: 1, site_url: 'https://example.com/', requests: [], start_paid: null, start_paid_pending: false };
const ND = { ok: true, wanted: false, offer: [], offer_at: null, pick: null, registrant_on_file: false, bought: false, existing: false, registration: null };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const named = (s, n) => s.split('{name}').join(n);

/* the arm after each wait reads the page and fails by itself; this says why it had to */
const late = (e) => console.log(`  the line did not show in time: ${String(e.message).split('\n')[0]}`);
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
async function open(nd, { plan = 'trial', post = { status: 200, body: {} } } = {}) {
  const page = await browser.newPage(), sent = [];
  await page.addInitScript(() => sessionStorage.setItem('sylentt-owner-session', 'sess-good'));
  await page.route('https://clients.sylentt.com/**', (route) => {
    const q = route.request(), u = new URL(q.url()), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const reply = (status, body) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });
    if (q.method() === 'POST') { sent.push({ path: u.pathname, auth: q.headers().authorization, body: JSON.parse(q.postData() ?? 'null') }); return reply(post.status, post.body); }
    if (u.pathname === '/owner/account') return reply(200, { ...ACCOUNT, plan });
    if (u.pathname === '/owner/new-domain') return reply(200, nd);
    return reply(404, {});
  });
  await page.goto(`http://127.0.0.1:${srv.address().port}/webdesign/account/`);
  await page.waitForLoadState('networkidle');
  await page.locator('#acct-changes').waitFor({ timeout: 10000 });
  return { page, sent, sec: page.locator('section[aria-labelledby="acct-new-domain"]'), reg: page.locator('section[aria-labelledby="acct-registrant"]') };
}
const TITLES = { ask: N.ask.body, looking: N.looking.title, 'none-found': N.none.title, choose: N.choose.title, picked: named(N.picked.title, COM.name) };
const seen = async (sec) => { const t = (await sec.count()) ? await sec.innerText() : ''; return { t, states: Object.keys(TITLES).filter((k) => t.includes(TITLES[k])).join() }; };
try {
  for (const [state, nd] of [['ask', {}], ['looking', { wanted: true }], ['none-found', { wanted: true, offer_at: 1 }], ['choose', { wanted: true, offer_at: 1, offer: [COM, NET] }], ['picked', { wanted: true, offer_at: 1, offer: [COM, NET], pick: COM }]]) {
    const { page, sent, sec, reg } = await open({ ...ND, ...nd }), s = await seen(sec);
    say(s.states === state && !/\{(name|price)\}/.test(s.t) && sent.length === 0 && (await reg.count()) === (state === 'picked' ? 1 : 0), `${state}: its own block and no other, no blank left, nothing sent on load, the details form only once a name is picked [${s.states}]`);
    if (state === 'choose') say(s.t.includes('$10.44') && s.t.includes('$11.44') && s.t.includes(COM.name) && s.t.includes(NET.name) && (await sec.getByRole('button').count()) === 2, 'both names, each with its own first-year and renewal price and its own button');
    await page.close();
  }
  for (const [what, nd, o] of [['a domain of their own on file', { existing: true }, {}], ['a Worker that does not say', { existing: undefined }, {}], ['no running plan', {}, { plan: null }], ['a registration begun', { pick: COM, registration: 'started' }, {}], ['a name bought', { pick: COM, bought: true }, {}]]) {
    const { page, sec } = await open({ ...ND, ...nd }, o);
    say((await sec.count()) === 0, `${what}: no block (negative)`);
    await page.close();
  }
  { const { page, sent, sec } = await open(ND, { plan: 'paying', post: { status: 200, body: { ...ND, wanted: true } } });
    await sec.getByRole('button', { name: N.ask.button }).click(); await page.getByText(N.looking.title).waitFor({ timeout: 5000 });
    say(sent.length === 1 && sent[0].path === '/owner/new-domain' && sent[0].auth === 'Bearer sess-good' && JSON.stringify(sent[0].body) === '{"want":true}', 'asking sends one POST with the session, and the page says the names are being looked up');
    await page.close(); }
  const offered = { ...ND, wanted: true, offer_at: 1, offer: [COM, NET] };
  { const { page, sent, sec, reg } = await open(offered, { post: { status: 200, body: { ...offered, pick: NET } } });
    await sec.getByRole('button', { name: named(N.choose.pick_button, NET.name) }).click(); await reg.waitFor({ timeout: 5000 });
    say(sent.length === 1 && JSON.stringify(sent[0].body) === JSON.stringify({ pick: NET.name }) && (await sec.innerText()).includes(named(N.picked.title, NET.name)) && (await reg.locator('form').count()) === 1, 'picking sends one POST naming that domain; the page says which was picked and opens the details form');
    await sec.getByRole('button', { name: N.picked.change_button }).click();
    say((await seen(sec)).states === 'choose' && sent.length === 1, 'a different name: the list again, and nothing sent');
    await page.close(); }
  for (const [code, status] of [['not-offered', 400], ['has-existing-domain', 409], ['already-registered', 409], ['registration-in-progress', 409], ['something-new', 500]]) {
    const { page, sec } = await open(offered, { post: { status, body: { error: code } } });
    await sec.getByRole('button', { name: named(N.choose.pick_button, COM.name) }).click();
    const line = N.errors[code] ?? N.errors.failed;
    await page.getByText(line).waitFor({ timeout: 5000 }).catch(late);
    const s = await seen(sec);
    say(s.t.includes(line) && (s.states === 'choose') === ['not-offered', 'something-new'].includes(code), `${code}: its own line, the list ${['not-offered', 'something-new'].includes(code) ? 'kept' : 'closed'}`);
    await page.close();
  }
  { const { page, reg } = await open({ ...offered, pick: COM }, { post: { status: 409, body: { error: 'registration-in-progress' } } });
    await reg.locator('form button[type="submit"]').click(); await page.getByText(R.errors['registration-in-progress']).waitFor({ timeout: 5000 }).catch(late);
    const t = await reg.innerText();
    say(t.includes(R.errors['registration-in-progress']) && t.includes(named(R.started.title, COM.name)) && (await reg.locator('form').count()) === 0, 'a form open when the registration starts closes on the refusal, with the reason');
    await page.close(); }
  { const { page, sec, reg } = await open({ ...offered, pick: COM, existing: true, registrant_on_file: true });
    say((await sec.innerText()).includes(N.errors['has-existing-domain']) && (await reg.count()) === 0 && (await sec.getByRole('button').count()) === 0, 'a domain of their own saved after a pick: says so, and nothing says the pick will be registered');
    await page.close(); }
  { const { page, sec, reg } = await open({ ...offered, pick: COM }, { post: { status: 409, body: { error: 'has-existing-domain' } } });
    await reg.locator('form button[type="submit"]').click(); await page.getByText(N.errors['has-existing-domain']).waitFor({ timeout: 5000 }).catch(late);
    say((await sec.innerText()).split(N.errors['has-existing-domain']).length === 2 && (await reg.count()) === 0, 'the same found on saving the details: said once, and the form closes');
    await page.close(); }
  { const { page, sec, reg } = await open({ ...offered, pick: COM, registrant_on_file: true });
    say((await sec.innerText()).includes(named(N.picked.body, COM.name)) && !/give them/.test(await sec.innerText()) && (await reg.innerText()).includes(R.saved.title), 'details on file: the picked block does not ask for them again');
    await page.close(); }
  for (const [registration, extra] of [['started', {}], ['stalled', {}], [null, { bought: true }]]) { const { page, reg } = await open({ ...offered, pick: COM, existing: true, registration, ...extra });
    say((await reg.count()) === 1 && (await reg.locator('form').count()) === 0, `${registration ?? 'bought'}, with a domain of their own saved since: its own block still shows`);
    await page.close(); }
} finally { await browser.close(); srv.close(); }
console.log(bad ? `account-new-domain-test: ${bad} FAILED` : 'account-new-domain-test: all arms hold');
process.exitCode = bad ? 1 : 0;
