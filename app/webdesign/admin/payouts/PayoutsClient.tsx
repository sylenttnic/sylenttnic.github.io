'use client';

// Payouts (W530; PLAN section 2 and 9, row 135 (6)): the commission ledger per contractor (GET /admin/ledger, W527) and
// recording a payout Nic made outside the portal (POST /admin/payouts). The portal never moves money. The Worker checks
// every commission is this contractor's and payable, nets open clawback lines, and refuses a net below zero.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell, { Btn, Card, ContractorSelect, Failed, Field, H1, H2, Loading, Notice, inputCls } from '../Shell';
import { api, A, date, dollars, errorWords, fill, type Person } from '../lib';

const P = A.payouts;
type Commission = { id: number; sale_id: number; amount_cents: number; state: string; payable_at: string | null; created_at: string };
type Adj = { id: number; amount_cents: number; payout_id: number | null };
type Pay = { id: number; total_cents: number; paid_at: string; method: string; reference: string | null };
type Ledger = { user_id: number; totals: { held: { cents: number }; payable: { cents: number }; paid: { cents: number }; void: { cents: number }; clawback_open_cents: number; clawback_netted_cents: number; owed_cents: number; reconciles: boolean }; commissions: Commission[]; adjustments: Adj[]; payouts: Pay[] };
type SaleRow = { id: number; lead_name?: string; business_id?: string | null };
const METHODS = ['bank', 'check', 'cash', 'stripe_connect', 'other'] as const;
const ERR = { 'not-payable': P.error_not_payable, 'not-this-contractor': P.error_other_contractor, 'net-negative': P.error_negative, 'commission-twice': P.error_already_paid, 'payout-refused': P.error_already_paid, 'changed-meanwhile': P.error_already_paid, 'bad-commissions': P.error_pick, 'bad-user': P.error_pick };
const today = () => new Date().toISOString().slice(0, 10);

function Payouts() {
  const [ledger, setLedger] = useState<Ledger[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [names, setNames] = useState<Record<number, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [uid, setUid] = useState('');
  const [pick, setPick] = useState<number[]>([]);
  const [paidAt, setPaidAt] = useState(today());
  const [method, setMethod] = useState<string>('bank');
  const [ref, setRef] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setErr(null);
    try {
      const j = await api<{ contractors: Ledger[]; sales: SaleRow[] }>('/admin/ledger');
      setLedger(j.contractors);
      setPeople((await api<{ users: Person[] }>('/admin/users')).users);
      const s = await api<{ rows: SaleRow[] }>('/admin/sales?limit=100');
      setNames(Object.fromEntries(s.rows.map((r) => [r.id, r.lead_name || r.business_id || `#${r.id}`])));
    } catch (e) { setErr(errorWords(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const nameOf = (id: number) => { const p = people.find((x) => x.id === id); return p ? p.name || p.email : `#${id}`; };
  const mine = useMemo(() => ledger?.find((l) => String(l.user_id) === uid) || null, [ledger, uid]);
  const payable = (mine?.commissions || []).filter((c) => c.state === 'payable');
  const total = payable.filter((c) => pick.includes(c.id)).reduce((a, c) => a + c.amount_cents, 0) + (mine?.totals.clawback_open_cents || 0);
  const record = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!uid || !pick.length) { setMsg({ tone: 'error', text: P.error_pick }); return; }
    if (!ref.trim()) { setMsg({ tone: 'error', text: P.error_reference }); return; }
    setBusy(true);
    try {
      const j = await api<{ payout: { total_cents: number } }>('/admin/payouts', { body: { user_id: Number(uid), commission_ids: pick, paid_at: paidAt, method, reference: ref.trim() } });
      setMsg({ tone: 'good', text: fill(P.recorded, { amount: dollars(j.payout.total_cents), name: nameOf(Number(uid)) }) }); setPick([]); setRef(''); load();
    } catch (x) { setMsg({ tone: 'error', text: errorWords(x, ERR) }); }
    setBusy(false);
  };
  const row = (label: string, v: string, id?: string) => (<div className="flex justify-between gap-3 border-b border-border py-1"><dt>{label}</dt><dd className="font-semibold text-ink" data-testid={id}>{v}</dd></div>);
  return (
    <section className="flex flex-col gap-4">
      <H1>{P.title}</H1>
      <p>{P.intro}</p>
      {err ? <Failed err={err} retry={load} /> : null}
      {!ledger && !err ? <Loading /> : null}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(ledger || []).map((l) => (
          <li key={l.user_id}><Card className="flex flex-col gap-2" data-testid={`ledger-${l.user_id}`}>
            <H2>{nameOf(l.user_id)}</H2>
            <dl className="text-[15px]">
              {row(P.held, dollars(l.totals.held.cents))}{row(P.payable, dollars(l.totals.payable.cents), `payable-${l.user_id}`)}{row(P.paid, dollars(l.totals.paid.cents), `paid-${l.user_id}`)}
              {row(P.void, dollars(l.totals.void.cents))}{row(P.clawback_open, dollars(l.totals.clawback_open_cents))}{row(P.clawback_netted, dollars(l.totals.clawback_netted_cents))}
              {row(P.owed, dollars(l.totals.owed_cents), `owed-${l.user_id}`)}
            </dl>
            <p className={`text-[15px] font-semibold ${l.totals.reconciles ? 'text-[#1F4A27]' : 'text-[#7A2C1C]'}`}>{l.totals.reconciles ? P.reconciles : P.not_reconciles}</p>
            <details><summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-ink">{P.history_title}</summary>
              {l.payouts.length ? <ul className="text-[15px]">{l.payouts.map((p) => <li key={p.id}>{fill(P.history_row, { amount: dollars(p.total_cents), date: date(p.paid_at), method: (P as any)[`method_${p.method}`] || p.method })}{p.reference ? ` (${p.reference})` : ''}</li>)}</ul> : <p className="text-[15px]">{P.no_payouts}</p>}
            </details>
          </Card></li>
        ))}
      </ul>
      {ledger ? (
        <Card>
          <form onSubmit={record} className="flex flex-col gap-3" data-testid="record">
            <H2>{P.record_title}</H2>
            <Field id="p-user" label={P.contractor_label}><ContractorSelect id="p-user" people={people.filter((p) => p.role === 'contractor')} value={uid} onChange={(v) => { setUid(v); setPick([]); }} /></Field>
            {uid ? (
              <fieldset className="flex flex-col gap-1"><legend className="font-semibold text-ink">{P.commissions_label}</legend>
                {payable.length ? payable.map((c) => (
                  <label key={c.id} className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={pick.includes(c.id)} onChange={(e) => setPick((x) => (e.target.checked ? [...x, c.id] : x.filter((y) => y !== c.id)))} data-testid={`pick-${c.id}`} />
                    {fill(P.commission_row, { name: names[c.sale_id] || `#${c.sale_id}`, amount: dollars(c.amount_cents), date: date(c.created_at) })}</label>
                )) : <p>{P.no_payable}</p>}
              </fieldset>
            ) : null}
            {mine && mine.totals.clawback_open_cents ? <Notice>{fill(P.netted_note, { amount: dollars(mine.totals.clawback_open_cents) })}</Notice> : null}
            {uid ? <p className="font-semibold text-ink" data-testid="p-total">{fill(P.total, { amount: dollars(total) })}</p> : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field id="p-date" label={P.date_label}><input id="p-date" type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} className={inputCls} /></Field>
              <Field id="p-method" label={P.method_label}><select id="p-method" value={method} onChange={(e) => setMethod(e.target.value)} className={inputCls}>{METHODS.map((m) => <option key={m} value={m}>{P[`method_${m}`]}</option>)}</select></Field>
              <Field id="p-ref" label={P.reference_label} help={P.reference_help}><input id="p-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={inputCls} aria-describedby="p-ref-help" /></Field>
            </div>
            {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
            <Btn type="submit" disabled={busy} className="self-start" data-testid="p-submit">{busy ? A.app.saving : P.record_submit}</Btn>
          </form>
        </Card>
      ) : null}
    </section>
  );
}

export default function PayoutsClient() { return <Shell page="payouts">{() => <Payouts />}</Shell>; }
