'use client';

// Leads (PLAN section 1, step 4): his live claims in one read (GET /pipeline), follow-ups due first (GET /follow-ups),
// filters and a name search, and the walk-in form for a business with no Google listing (POST /leads, then the claim).
import { useEffect, useMemo, useState } from 'react';
import Portal, { Btn, Notice, Field, inputCls, TINT } from '../Portal';
import { api, date, datetime, errorWords, fill, useNamed, W } from '../lib';

export type Row = { claim_id: number; id: number; name: string; phone: string | null; address: string | null; expires_at: string;
  build_state: string | null; preview_url: string | null; sale_state: string | null; follow_up_due: string | null; last_kind: string | null; last_at: string | null };
type Due = { id: number; lead_id: number; body: string | null; due_at: string; name: string };
type Filter = 'all' | 'due' | 'building' | 'ready' | 'sold';
const L = W.leads;

export function status(r: Pick<Row, 'build_state' | 'sale_state'>): keyof typeof L.status {
  if (r.sale_state === 'paid') return 'paid';
  if (r.sale_state === 'pending') return 'pending';
  if (r.build_state === 'ready') return 'ready';
  if (r.build_state === 'requested' || r.build_state === 'fired') return 'building';
  if (r.build_state === 'cannot-build') return 'cannot_build';
  return 'claimed';
}

function AddWalkIn() {
  const [f, setF] = useState({ name: '', phone: '', address: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) { setErr(L.add_error_name); return; }
    setBusy(true); setErr(null);
    try {
      const j = await api<{ id: number }>('/leads', { body: { name: f.name, phone: f.phone || undefined, address: f.address || undefined } });
      await api(`/leads/${j.id}/claim`, { method: 'POST' });
      window.location.href = `/webdesign/rep/lead/?id=${j.id}`;
    } catch (x) { setErr(errorWords(x, { 'bad-name': L.add_error_name })); setBusy(false); }
  };
  return (
    <form onSubmit={add} id="add-walkin" className="flex flex-col gap-3 rounded-lg border border-border bg-white p-4" data-testid="add-walkin">
      <h2 className="text-xl font-bold text-ink">{L.add_title}</h2>
      <p className="text-[15px]">{L.add_body}</p>
      <Field id="add-name" label={L.add_name}><input id="add-name" className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="organization" /></Field>
      <Field id="add-phone" label={L.add_phone}><input id="add-phone" type="tel" className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      <Field id="add-address" label={L.add_address}><input id="add-address" className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Btn type="submit" disabled={busy}>{L.add_submit}</Btn>
    </form>
  );
}

function Leads() {
  const nm = useNamed();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [due, setDue] = useState<Due[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const load = async () => {
    setErr(null);
    try {
      const all: Row[] = [];
      let before: number | null = null;
      for (let i = 0; i < 20; i++) {
        const j: { rows: Row[]; next: number | null } = await api(`/pipeline?limit=100${before ? `&before=${before}` : ''}`);
        all.push(...j.rows);
        if (!j.next) break;
        before = j.next;
      }
      setRows(all);
      setDue((await api<{ rows: Due[] }>('/follow-ups')).rows);
    } catch (e) { setErr(errorWords(e)); }
  };
  useEffect(() => { load(); }, []);
  const now = Date.now();
  const shown = useMemo(() => (rows ?? []).filter((r) => {
    if (q && !r.name.toLowerCase().includes(q.toLowerCase())) return false;
    const s = status(r);
    if (filter === 'due') return r.follow_up_due != null && Date.parse(r.follow_up_due) <= now + 86400000;
    if (filter === 'building') return s === 'building';
    if (filter === 'ready') return s === 'ready';
    if (filter === 'sold') return s === 'paid';
    return true;
  }), [rows, filter, q, now]);

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{L.title}</h1>
      <p>{nm(L.intro)}</p>
      {err ? (<div className="flex flex-col gap-2"><Notice tone="error">{err}</Notice><Btn onClick={load}>{W.app.retry}</Btn></div>) : null}
      {rows === null && !err ? <p role="status">{W.app.loading}</p> : null}
      {due.length ? (
        <section className={`flex flex-col gap-2 ${TINT.clay}`} data-w550-section="clay" data-testid="follow-ups">
          <h2 className="text-xl font-bold text-ink">{L.follow_ups_title}</h2>
          <ul className="flex flex-col gap-2">
            {due.map((d) => (
              <li key={d.id}><a href={`/webdesign/rep/lead/?id=${d.lead_id}`} className="flex min-h-[56px] flex-col justify-center rounded-lg border-l-4 border-primary bg-white px-4 py-2">
                <span className="font-bold text-ink">{d.name}</span>
                <span className="text-[15px]">{fill(L.follow_up_due, { date: datetime(d.due_at) })}{d.body ? ` · ${d.body}` : ''}</span>
              </a></li>
            ))}
          </ul>
        </section>
      ) : null}
      {rows ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold text-ink">{L.list_title}</h2>
          <div role="group" aria-label={L.filters_label} className="flex flex-wrap gap-2">
            {(Object.keys(L.filters) as Filter[]).map((k) => (
              <Btn key={k} kind={filter === k ? 'primary' : 'secondary'} aria-pressed={filter === k} onClick={() => setFilter(k)} className="min-h-[44px] px-3 text-[15px]">{L.filters[k]}</Btn>
            ))}
          </div>
          <Field id="q" label={L.search_label}><input id="q" type="search" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <p role="status" className="text-[15px] text-muted" data-testid="leads-count">{fill(L.count, { n: shown.length })}</p>
          {rows.length === 0 ? <p>{nm(L.empty)}</p> : shown.length === 0 ? <p>{L.empty_filter}</p> : null}
          <ul className="flex flex-col gap-2" data-testid="leads-list">
            {shown.map((r) => (
              <li key={r.claim_id}><a href={`/webdesign/rep/lead/?id=${r.id}`} className="flex min-h-[64px] flex-col justify-center rounded-lg border border-border bg-white px-4 py-2" data-testid="lead-row">
                <span className="flex items-center justify-between gap-2"><span className="font-bold text-ink">{r.name}</span><span className="shrink-0 text-sm font-semibold text-ink">{L.status[status(r)]}</span></span>
                <span className="text-sm text-muted">{fill(L.claim_until, { date: date(r.expires_at) })}{r.follow_up_due ? ` · ${fill(L.follow_up_due, { date: date(r.follow_up_due) })}` : ''}</span>
              </a>
              <a href={`/webdesign/rep/lead/details/?id=${r.id}`} className="inline-flex min-h-[44px] items-center px-4 text-[15px] font-semibold text-ink underline underline-offset-4" data-testid="lead-details">{W.details.open}</a></li>
            ))}
          </ul>
        </section>
      ) : null}
      <AddWalkIn />
    </section>
  );
}

export default function LeadsClient() {
  return <Portal tab="leads">{() => <Leads />}</Portal>;
}
