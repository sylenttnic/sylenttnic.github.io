'use client';

import { useEffect, useState } from 'react';
import { WORDS } from './words';

// W34 (row 58 (e); PLAN.md section 5 "Registrant = the business"): the details a picked new domain is registered under. Signed in
// only, like the rest of the account page. Its read is the Worker's GET /owner/new-domain (this session's own business only), and
// its registrant block renders nothing unless that read holds a picked name: before a pick there is nothing to register. The ask and
// the pick are the block above it (W724). The Worker refuses with codes, never words; each code shows its own checked line. Nothing is bought here: the
// purchase runs on a runner after the first paid invoice above zero.
const API = 'https://clients.sylentt.com';
const SKEY = 'sylentt-owner-session';
const R = WORDS.registrant;
const N = WORDS.new_domain;
const N_ERRORS = N.errors as Record<string, string>;
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const ERRORS = R.errors as Record<string, string>;
export const FIELDS = ['organization', 'name', 'email', 'phone', 'street', 'city', 'state', 'postal_code'] as const;
type Field = (typeof FIELDS)[number];
type Offered = { name: string; firstYearCents: number; renewalCents: number };
type NewDomain = { wanted?: boolean; offer?: Offered[]; offer_at?: number | null; existing?: boolean; pick: { name: string } | null; registrant_on_file: boolean; bought: boolean; registration?: 'started' | 'stalled' | null };
type St = 'idle' | 'sending' | 'error';
const fill = (s: string, name: string) => s.split('{name}').join(name);

/* which block shows, from the Worker's read alone: none (no pick), bought, a registration begun and not done (W688 (5): started, or
   stalled after two days; the Worker refuses every save while it stands, so no form), saved (a valid record on file), or the form */
export function registrantView(d: NewDomain | null, editing: boolean): 'none' | 'bought' | 'started' | 'stalled' | 'saved' | 'form' {
  if (!d?.pick?.name) return 'none';
  if (d.bought) return 'bought';
  if (d.registration === 'started' || d.registration === 'stalled') return d.registration;
  if (d.existing === true) return 'none';   // W724: a domain of their own saved since the pick: the pick is not registered, so no form says it will be
  if (d.registrant_on_file && !editing) return 'saved';
  return 'form';
}

/* W724: which step of asking for and picking a new domain shows, from the Worker's read and the plan alone. None unless the read says
   outright that no domain of their own is on file (an older Worker does not say, and nothing is guessed), the plan is running, and no
   registration has begun. */
export function newDomainView(d: NewDomain | null, plan: string | null, changing: boolean): 'none' | 'own' | 'ask' | 'looking' | 'none-found' | 'choose' | 'picked' {
  if (d?.existing === true && d.pick?.name && !d.bought && !d.registration) return 'own';   // told which of the two we go by
  if (!d || d.existing !== false || (plan !== 'trial' && plan !== 'paying') || d.bought || d.registration) return 'none';
  const offer = d.offer ?? [];
  if (d.pick?.name && !(changing && offer.length)) return 'picked';
  if (offer.length) return 'choose';
  if (!d.wanted) return 'ask';
  return d.offer_at ? 'none-found' : 'looking';
}

export default function RegistrantSection({ plan, onSignedOut }: { plan: string | null; onSignedOut: () => void }) {
  const [d, setD] = useState<NewDomain | null>(null);
  const [editing, setEditing] = useState(false);
  const [st, setSt] = useState<St>('idle');
  const [err, setErr] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  const [nst, setNst] = useState<'idle' | 'asking' | 'picking'>('idle');
  const [nerr, setNerr] = useState<string | null>(null);
  const [form, setForm] = useState<Record<Field, string>>(() => Object.fromEntries(FIELDS.map((f) => [f, ''])) as Record<Field, string>);

  const session = () => { try { return sessionStorage.getItem(SKEY); } catch { return null; } };
  const signedOut = () => { try { sessionStorage.removeItem(SKEY); } catch { /* ignore */ } onSignedOut(); };

  useEffect(() => {
    const s = session();
    if (!s) return;
    (async () => {
      try {
        const r = await fetch(`${API}/owner/new-domain`, { headers: { authorization: `Bearer ${s}` } });
        if (r.status === 401) { signedOut(); return; }
        if (!r.ok) return;   // an unreadable offer shows no section: nothing about a domain is guessed
        setD((await r.json()) as NewDomain);
      } catch { /* no section */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // W724: { want: true } or { pick: name }; the Worker answers with the whole view again, or a code
  async function send(body: { want: true } | { pick: string }) {
    const s = session();
    if (!s) { signedOut(); return; }
    setNst('want' in body ? 'asking' : 'picking'); setNerr(null);
    try {
      const r = await fetch(`${API}/owner/new-domain`, { method: 'POST', headers: { authorization: `Bearer ${s}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (r.status === 401) { signedOut(); return; }
      const j = (await r.json().catch(() => null)) as (NewDomain & { error?: unknown }) | null;
      setNst('idle');
      if (r.ok && j && typeof j === 'object' && 'wanted' in j) { setD(j); setChanging(false); return; }
      const code = typeof j?.error === 'string' ? j.error : '';
      setNerr(N_ERRORS[code] ?? N_ERRORS.failed);
      settle(code);
    } catch (e) { console.error('new domain: the request did not complete', e); setNst('idle'); setNerr(N_ERRORS.failed); }
  }

  // a refusal that says where the domain now stands closes the form it came from: every later save would be refused too
  function settle(code: string) {
    if (code === 'already-registered') { setD((x) => (x ? { ...x, bought: true } : x)); setEditing(false); }
    if (code === 'registration-in-progress') { setD((x) => (x ? { ...x, registration: x.registration ?? 'started' } : x)); setEditing(false); }
    if (code === 'has-existing-domain') setD((x) => (x ? { ...x, existing: true } : x));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const s = session();
    if (!s) { signedOut(); return; }
    setSt('sending'); setErr(null);
    try {
      const r = await fetch(`${API}/owner/new-domain`, { method: 'POST', headers: { authorization: `Bearer ${s}`, 'content-type': 'application/json' }, body: JSON.stringify({ registrant: { ...form, country_code: 'US' } }) });
      if (r.status === 401) { setSt('error'); setErr(ERRORS['signed-out']); signedOut(); return; }
      const j = (await r.json().catch(() => null)) as (NewDomain & { error?: unknown }) | null;
      if (r.ok && j && typeof j === 'object' && 'registrant_on_file' in j) { setD(j); setEditing(false); setSt('idle'); return; }
      const code = typeof j?.error === 'string' ? j.error : '';
      if (code === 'has-existing-domain') { setSt('idle'); settle(code); return; }   // its line shows in the block above, and the form closes
      setSt('error'); setErr(ERRORS[code] ?? ERRORS.failed);
      settle(code);
    } catch { setSt('error'); setErr(ERRORS.failed); }
  }

  const v = registrantView(d, editing);
  const nv = newDomainView(d, plan, changing);
  if (!d || (v === 'none' && nv === 'none' && !nerr)) return null;
  const name = d.pick?.name ?? '';
  const H2 = ({ id = 'acct-registrant', children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="font-display text-2xl font-bold text-ink mb-3">{children}</h2>;
  const P = ({ children }: { children: React.ReactNode }) => <p className="text-lg text-ink/90 font-sans leading-relaxed max-w-2xl mb-4">{children}</p>;
  const btn = 'rounded bg-accent px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60';
  const F = R.fields as Record<Field, { label: string; hint?: string }>;

  const busy = nst !== 'idle';
  const quiet = 'rounded border border-ink/30 px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60';

  return (<>
    {(nv !== 'none' || nerr) && <section aria-labelledby="acct-new-domain" className="mb-10" data-new-domain={nv}>
      <H2 id="acct-new-domain">{N.heading}</H2>
      {nv === 'own' && <P>{N_ERRORS['has-existing-domain']}</P>}
      {nv === 'ask' && <><P>{N.ask.body}</P><P>{N.ask.have_one}</P>
        <p className="mb-4"><button type="button" disabled={busy} onClick={() => send({ want: true })} className={btn}>{N.ask.button}</button></p></>}
      {nv === 'looking' && <><P>{N.looking.title}</P><P>{N.looking.body}</P></>}
      {nv === 'none-found' && <><P>{N.none.title}</P><P>{N.none.body}</P></>}
      {nv === 'choose' && <><P>{N.choose.title}</P><P>{N.choose.body}</P>
        <ul className="max-w-2xl space-y-3 mb-4">{(d.offer ?? []).map((o) => (
          <li key={o.name} className="border border-ink/15 rounded-lg p-4 font-sans">
            <p className="font-semibold text-ink break-words">{o.name}</p>
            <p className="text-sm text-ink/80">{N.choose.first_year.split('{price}').join(usd(o.firstYearCents))}</p>
            <p className="text-sm text-ink/80 mb-3">{N.choose.renewal.split('{price}').join(usd(o.renewalCents))}</p>
            <button type="button" disabled={busy} onClick={() => send({ pick: o.name })} className={btn}>{fill(N.choose.pick_button, o.name)}</button>
          </li>))}</ul>
        <P>{N.choose.not_listed}</P></>}
      {nv === 'picked' && <><P>{fill(N.picked.title, name)}</P><P>{fill(N.picked.body, name)}</P>
        {(d.offer ?? []).length > 0 && <p className="mb-4"><button type="button" disabled={busy} onClick={() => { setChanging(true); setNerr(null); }} className={quiet}>{N.picked.change_button}</button></p>}</>}
      <div aria-live="polite">
        {busy && <P>{nst === 'asking' ? N.asking : N.picking}</P>}
        {!busy && nerr && nv !== 'own' && <P>{nerr}</P>}
      </div>
    </section>}
    {v !== 'none' && <section aria-labelledby="acct-registrant" className="mb-10" data-registrant={v}>
      {v === 'bought' && <><H2>{fill(R.bought.title, name)}</H2><P>{R.bought.body}</P></>}
      {(v === 'started' || v === 'stalled') && <><H2>{fill(R[v].title, name)}</H2><P>{fill(R[v].body, name)}</P></>}
      {v === 'saved' && <><H2>{R.saved.title}</H2><P>{fill(R.saved.body, name)}</P>
        <p className="mb-4"><button type="button" onClick={() => { setEditing(true); setErr(null); setSt('idle'); }} className={btn}>{R.saved.change_button}</button></p></>}
      {v === 'form' && <>
        <H2>{R.heading}</H2>
        <P>{fill(R.why, name)}</P>
        <P>{R.where_it_goes}</P>
        <form onSubmit={save} noValidate className="max-w-2xl space-y-4 mb-4">
          {FIELDS.map((f) => (
            <div key={f}>
              <label htmlFor={`reg-${f}`} className="block font-sans font-semibold text-ink mb-1">{F[f].label}</label>
              {F[f].hint && <p id={`reg-${f}-hint`} className="text-sm text-ink/70 font-sans mb-1">{F[f].hint}</p>}
              <input id={`reg-${f}`} name={f} value={form[f]} onChange={(e) => setForm((x) => ({ ...x, [f]: e.target.value }))}
                aria-describedby={F[f].hint ? `reg-${f}-hint` : undefined}
                type={f === 'email' ? 'email' : f === 'phone' ? 'tel' : 'text'}
                autoComplete={({ organization: 'organization', name: 'name', email: 'email', phone: 'tel-national', street: 'street-address', city: 'address-level2', state: 'address-level1', postal_code: 'postal-code' } as Record<Field, string>)[f]}
                maxLength={f === 'street' ? 200 : f === 'email' ? 254 : 100}
                className="w-full rounded border border-ink/30 px-3 py-2 font-sans text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" />
            </div>
          ))}
          <p><button type="submit" disabled={st === 'sending'} className={btn}>{R.save_button}</button></p>
        </form>
      </>}
      <div aria-live="polite">
        {st === 'sending' && <P>{R.sending}</P>}
        {st === 'error' && err && <P>{err}</P>}
      </div>
    </section>}
  </>);
}
