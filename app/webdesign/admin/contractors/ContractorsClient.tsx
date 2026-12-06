'use client';

// Contractors (W530; PLAN section 2): invite, suspend and reinstate, a new sign-in link, and the commission rate with its
// history (GET/POST /admin/users, /admin/users/:id/{suspend,reinstate,invite,rates}). A rate is kept as a decimal and shown
// as a percentage; every change is a new row, never an edit.
import { useCallback, useEffect, useState } from 'react';
import Shell, { Btn, Card, Failed, Field, H1, H2, Loading, Notice, inputCls } from '../Shell';
import { api, A, date, errorWords, fill, pct, type Person } from '../lib';

const C = A.contractors;
type Rate = { id: number; rate: number; effective_from: string };
type Rates = { rates: Rate[]; in_force: Rate | null };

function RateBox({ p, rates, reload }: { p: Person; rates: Rates | undefined; reload: () => void }) {
  const [rate, setRate] = useState('');
  const [from, setFrom] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null); setBusy(true);
    try {
      const n = Number(rate);
      if (!(rate.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 100)) throw Object.assign(new Error('bad-rate'), { local: true });
      await api(`/admin/users/${p.id}/rates`, { body: { rate: Math.round(n * 100) / 10000, effective_from: from || undefined } });
      setRate(''); setFrom(''); setMsg({ tone: 'good', text: A.app.saved }); reload();
    } catch (x) { setMsg({ tone: 'error', text: (x as any)?.local ? C.error_bad_rate : errorWords(x, { 'bad-rate': C.error_bad_rate, 'bad-date': C.error_bad_date }) }); }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-ink" data-testid={`rate-${p.id}`}>{rates?.in_force ? fill(C.rate_in_force, { rate: pct(rates.in_force.rate) }) : C.no_rate}</p>
      {rates && !rates.in_force ? <Notice tone="error">{C.no_rate_warning}</Notice> : null}
      <form onSubmit={set} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field id={`rate-in-${p.id}`} label={C.rate_label} help={C.rate_help}><input id={`rate-in-${p.id}`} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} className={inputCls} /></Field>
        <Field id={`rate-from-${p.id}`} label={C.effective_label}><input id={`rate-from-${p.id}`} type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} /></Field>
        <Btn type="submit" disabled={busy} data-testid={`rate-set-${p.id}`}>{C.rate_submit}</Btn>
      </form>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {rates?.rates.length ? (
        <details><summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-ink">{C.history_title}</summary>
          <ul className="flex flex-col gap-1 text-[15px]" data-testid={`rate-history-${p.id}`}>{rates.rates.map((r) => <li key={r.id}>{fill(C.history_row, { rate: pct(r.rate), date: date(r.effective_from) })}</li>)}</ul>
        </details>
      ) : null}
    </div>
  );
}

/* W547: the admin edits a contractor's full name and first name later. */
function Names({ p, done }: { p: Person; done: (m: { tone: 'good' | 'error'; text: string }) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(p.name || ''); const [first, setFirst] = useState(p.first_name || '');
  if (!open) return <Btn kind="secondary" className="self-start" onClick={() => { setName(p.name || ''); setFirst(p.first_name || ''); setOpen(true); }} data-testid={`edit-names-${p.id}`}>{C.edit_names}</Btn>;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return done({ tone: 'error', text: C.error_full_name });
    if (!first.trim()) return done({ tone: 'error', text: C.error_first_name });
    try { await api(`/admin/users/${p.id}`, { body: { name: name.trim(), first_name: first.trim() } }); setOpen(false); done({ tone: 'good', text: C.names_saved }); }
    catch (x) { done({ tone: 'error', text: errorWords(x, { 'name-required': C.error_full_name, 'first-name-required': C.error_first_name }) }); }
  };
  return (
    <form onSubmit={save} className="flex flex-col gap-3" data-testid={`names-${p.id}`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id={`nm-${p.id}`} label={C.edit_full_name_label}><input id={`nm-${p.id}`} required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
        <Field id={`fn-${p.id}`} label={C.edit_first_name_label}><input id={`fn-${p.id}`} required value={first} onChange={(e) => setFirst(e.target.value)} className={inputCls} /></Field>
      </div>
      <div className="flex gap-2"><Btn type="submit">{C.edit_save}</Btn><Btn type="button" kind="secondary" onClick={() => setOpen(false)}>{C.edit_cancel}</Btn></div>
    </form>
  );
}

function Contractors() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [rates, setRates] = useState<Record<number, Rates>>({});
  const [err, setErr] = useState<string | null>(null);
  const [email, setEmail] = useState(''); const [name, setName] = useState('');
  /* W547: the first name the portal calls him: filled from the full name's first word until the admin edits it. */
  const [first, setFirst] = useState(''); const [firstEdited, setFirstEdited] = useState(false);
  const shownFirst = firstEdited ? first : name.trim().split(/\s+/)[0] || '';
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [rowMsg, setRowMsg] = useState<Record<number, { tone: 'good' | 'error'; text: string }>>({});
  const load = useCallback(async () => {
    setErr(null);
    try {
      const j = await api<{ users: Person[] }>('/admin/users');
      setPeople(j.users);
      const rs: Record<number, Rates> = {};
      await Promise.all(j.users.filter((u) => u.role === 'contractor').map(async (u) => { rs[u.id] = await api<Rates>(`/admin/users/${u.id}/rates`); }));
      setRates(rs);
    } catch (e) { setErr(errorWords(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const invite = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!name.trim()) { setMsg({ tone: 'error', text: C.error_full_name }); return; }
    if (!shownFirst.trim()) { setMsg({ tone: 'error', text: C.error_first_name }); return; }
    try { await api('/admin/users', { body: { email, name: name.trim(), first_name: shownFirst.trim(), role: 'contractor' } }); setMsg({ tone: 'good', text: fill(C.invited, { email }) }); setEmail(''); setName(''); setFirst(''); setFirstEdited(false); load(); }
    catch (x) { setMsg({ tone: 'error', text: errorWords(x, { exists: C.error_exists, 'bad-email': C.error_bad_email, 'name-required': C.error_full_name, 'first-name-required': C.error_first_name }) }); }
  };
  const act = async (p: Person, sub: 'suspend' | 'reinstate' | 'invite') => {
    if (sub === 'suspend' && !window.confirm(fill(C.suspend_confirm, { name: p.name || p.email }))) return;
    try {
      await api(`/admin/users/${p.id}/${sub}`, { method: 'POST' });
      setRowMsg((m) => ({ ...m, [p.id]: { tone: 'good', text: sub === 'invite' ? fill(C.resent, { email: p.email }) : A.app.saved } }));
      if (sub !== 'invite') load();
    } catch (x) { setRowMsg((m) => ({ ...m, [p.id]: { tone: 'error', text: errorWords(x) } })); }
  };
  return (
    <section className="flex flex-col gap-5">
      <H1>{C.title}</H1>
      <Card>
        <form onSubmit={invite} className="flex flex-col gap-3" data-testid="invite">
          <H2>{C.invite_title}</H2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id="inv-email" label={C.email_label}><input id="inv-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
            <Field id="inv-name" label={C.full_name_label} help={C.full_name_help}><input id="inv-name" required autoComplete="off" aria-describedby="inv-name-help" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
            <Field id="inv-first" label={C.first_name_label} help={C.first_name_help}><input id="inv-first" required autoComplete="off" aria-describedby="inv-first-help" value={shownFirst} onChange={(e) => { setFirst(e.target.value); setFirstEdited(true); }} className={inputCls} /></Field>
          </div>
          <Btn type="submit" className="self-start">{C.invite_submit}</Btn>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        </form>
      </Card>
      {err ? <Failed err={err} retry={load} /> : null}
      {!people && !err ? <Loading /> : null}
      <ul className="flex flex-col gap-3">
        {(people || []).map((p) => (
          <li key={p.id}><Card className="flex flex-col gap-3" data-testid={`person-${p.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div><p className="font-bold text-ink">{p.name || p.email}</p><p className="text-[15px] text-muted">{p.email}</p></div>
              <p className="text-[15px]"><span className="sr-only">{C.col_role}: </span>{p.role === 'admin' ? C.role_admin : C.role_contractor} · <span className="sr-only">{C.col_status}: </span><span data-testid={`status-${p.id}`}>{p.status === 'active' ? C.status_active : C.status_disabled}</span></p>
            </div>
            {p.role === 'contractor' ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {p.status === 'active' ? <Btn kind="secondary" onClick={() => act(p, 'suspend')} data-testid={`suspend-${p.id}`}>{C.suspend}</Btn> : <Btn kind="secondary" onClick={() => act(p, 'reinstate')} data-testid={`reinstate-${p.id}`}>{C.reinstate}</Btn>}
                  {p.status === 'active' ? <Btn kind="secondary" onClick={() => act(p, 'invite')}>{C.resend}</Btn> : null}
                </div>
                <Names p={p} done={(m) => { setRowMsg((x) => ({ ...x, [p.id]: m })); if (m.tone === 'good') load(); }} />
                {rowMsg[p.id] ? <Notice tone={rowMsg[p.id].tone}>{rowMsg[p.id].text}</Notice> : null}
                <div className="border-t border-border pt-3"><h3 className="mb-1 font-bold text-ink">{C.rate_title}</h3><RateBox p={p} rates={rates[p.id]} reload={load} /></div>
              </>
            ) : null}
          </Card></li>
        ))}
      </ul>
    </section>
  );
}

export default function ContractorsClient() { return <Shell page="contractors">{() => <Contractors />}</Shell>; }
