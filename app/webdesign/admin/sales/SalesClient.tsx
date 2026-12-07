'use client';

// Leads and sales (W530; PLAN section 2): everything, filterable by contractor (GET /admin/leads, /admin/sales). Refund
// (POST /sales/:id/refund, W527) shows on every paid plan sale and asks the day the customer asked (W570 CF2): the Worker
// judges the 14 days at that day, not at the click, and refuses outside them, so the button is never the control.
import { useCallback, useEffect, useState } from 'react';
import Shell, { Btn, Card, ContractorSelect, Failed, Field, H1, Loading, Notice, inputCls } from '../Shell';
import { api, A, date, dollars, errorWords, fill, type Person } from '../lib';

const S = A.sales;
type Lead = { id: number; name: string; trade: string | null; claimed_by: number | null; expires_at: string | null; last_activity_at: string | null; sales_paid: number };
type Sale = { id: number; lead_name: string; business_id: string | null; user_id: number; kind: 'plan' | 'outright'; build_fee_cents: number; state: string; paid_at: string | null; refund_window_ends_at: string | null; commission_cents: number | null; commission_state: string | null; refundable: boolean };
const STATES = ['pending', 'paid', 'refunded', 'void'] as const;
const today = () => new Date().toISOString().slice(0, 10);
const REFUND_ERR = { 'bad-requested-at': S.error_requested_at, 'refund-window-closed': S.error_refund_window, 'refund-plan-only': S.error_refund_kind, 'sale-pending': S.error_refund_state, 'sale-refunded': S.error_refund_state, 'sale-void': S.error_refund_state, stripe: S.error_stripe };

function SaleCard({ s, person, reload }: { s: Sale; person: string; reload: () => void }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(today());
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const name = s.lead_name || s.business_id || `#${s.id}`;
  const refund = async () => {
    setBusy(true); setMsg(null);
    /* the start of the day they asked, never before the payment nor after now (the Worker refuses either) */
    const day = Date.parse(`${asked}T00:00:00Z`), paid = s.paid_at ? Date.parse(s.paid_at) : NaN;
    const at = Math.min(Date.now(), Number.isFinite(paid) ? Math.max(day, paid) : day);
    try { await api(`/sales/${s.id}/refund`, { method: 'POST', body: { requested_at: new Date(Number.isFinite(at) ? at : Date.now()).toISOString() } }); setMsg({ tone: 'good', text: fill(S.refunded, { name }) }); setAsk(false); reload(); }
    catch (x) { setMsg({ tone: 'error', text: errorWords(x, REFUND_ERR) }); }
    setBusy(false);
  };
  const cstate = s.commission_state ? (S as any)[`commission_${s.commission_state}`] : S.commission_none;
  return (
    <Card className="flex flex-col gap-1" data-testid={`sale-${s.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-bold text-ink">{name}</p><p className="font-semibold" data-testid={`sale-state-${s.id}`}>{(S as any)[`state_${s.state}`]}</p></div>
      <p className="text-[15px]">{s.kind === 'plan' ? S.sale_kind_plan : S.sale_kind_outright} · {fill(S.sale_fee, { amount: dollars(s.build_fee_cents) })} · {fill(S.sale_by, { name: person })}</p>
      {s.paid_at ? <p className="text-[15px]">{fill(S.sale_paid_on, { date: date(s.paid_at) })}</p> : null}
      {s.kind === 'plan' && s.state === 'paid' ? <p className="text-[15px]">{s.refundable && s.refund_window_ends_at ? fill(S.sale_window_ends, { date: date(s.refund_window_ends_at) }) : S.sale_window_closed}</p> : null}
      <p className="text-[15px]">{s.commission_cents != null ? `${fill(S.sale_commission, { amount: dollars(s.commission_cents) })} · ${cstate}` : S.commission_none}</p>
      {s.kind === 'plan' && s.state === 'paid' && !ask ? <Btn kind="secondary" className="mt-2 self-start" onClick={() => setAsk(true)} data-testid={`refund-${s.id}`}>{S.refund}</Btn> : null}
      {s.kind === 'plan' && s.state === 'paid' && ask ? (
        <div role="alertdialog" aria-labelledby={`rq-${s.id}`} className="mt-2 flex flex-col gap-2 rounded-lg border-2 border-[#A53C26] p-3">
          <p id={`rq-${s.id}`} className="font-bold text-ink">{S.refund_confirm_title}</p>
          <p>{fill(S.refund_confirm_body, { name, amount: dollars(s.build_fee_cents) })}</p>
          <Field id={`rq-asked-${s.id}`} label={S.refund_asked_label}><input id={`rq-asked-${s.id}`} type="date" value={asked} max={today()} min={s.paid_at ? s.paid_at.slice(0, 10) : undefined} onChange={(e) => setAsked(e.target.value)} className={inputCls} data-testid={`refund-asked-${s.id}`} /></Field>
          <p className="text-[15px]">{S.refund_asked_help}</p>
          <div className="flex gap-2"><Btn onClick={refund} disabled={busy} data-testid={`refund-yes-${s.id}`}>{busy ? S.refunding : S.refund_confirm}</Btn><Btn kind="secondary" onClick={() => setAsk(false)}>{A.app.cancel}</Btn></div>
        </div>
      ) : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Card>
  );
}

function Sales() {
  const [tab, setTab] = useState<'leads' | 'sales'>(() => (typeof window !== 'undefined' && window.location.hash === '#sales' ? 'sales' : 'leads'));
  const [people, setPeople] = useState<Person[]>([]);
  const [uid, setUid] = useState('');
  const [state, setState] = useState('');
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [sales, setSales] = useState<Sale[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async (more = false) => {
    setErr(null);
    try {
      if (!people.length) setPeople((await api<{ users: Person[] }>('/admin/users')).users);
      const q = new URLSearchParams(); if (uid) q.set('user_id', uid); if (tab === 'sales' && state) q.set('state', state); if (more && next) q.set('before', String(next));
      if (tab === 'leads') { const j = await api<{ rows: Lead[]; next: number | null }>(`/admin/leads?${q}`); setLeads((o) => (more && o ? [...o, ...j.rows] : j.rows)); setNext(j.next); }
      else { const j = await api<{ rows: Sale[]; next: number | null }>(`/admin/sales?${q}`); setSales((o) => (more && o ? [...o, ...j.rows] : j.rows)); setNext(j.next); }
    } catch (e) { setErr(errorWords(e)); }
  }, [tab, uid, state, next, people.length]);
  useEffect(() => { setNext(null); load(false); }, [tab, uid, state]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = (id: number | null) => { const p = people.find((x) => x.id === id); return p ? p.name || p.email : id == null ? '' : `#${id}`; };
  const contractors = people.filter((p) => p.role === 'contractor');
  const rows = tab === 'leads' ? leads : sales;
  return (
    <section className="flex flex-col gap-4">
      <H1>{S.title}</H1>
      <div role="tablist" className="flex gap-2">
        {(['leads', 'sales'] as const).map((t) => <Btn key={t} role="tab" aria-selected={tab === t} kind={tab === t ? 'primary' : 'secondary'} onClick={() => { setTab(t); history.replaceState(null, '', t === 'sales' ? '#sales' : '#'); }} data-testid={`tab-${t}`}>{t === 'leads' ? S.tab_leads : S.tab_sales}</Btn>)}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="f-user" label={A.app.contractor_filter}><ContractorSelect id="f-user" people={contractors} value={uid} onChange={setUid} /></Field>
        {tab === 'sales' ? (
          <Field id="f-state" label={S.state_filter}><select id="f-state" value={state} onChange={(e) => setState(e.target.value)} className={inputCls}><option value="">{S.all_states}</option>{STATES.map((s) => <option key={s} value={s}>{S[`state_${s}`]}</option>)}</select></Field>
        ) : null}
      </div>
      {err ? <Failed err={err} retry={() => load(false)} /> : null}
      {!rows && !err ? <Loading /> : null}
      {rows && !rows.length ? <p>{tab === 'leads' ? S.leads_empty : S.sales_empty}</p> : null}
      <ul className="flex flex-col gap-3">
        {tab === 'leads' ? (leads || []).map((l) => (
          <li key={l.id}><Card className="flex flex-col gap-1" data-testid={`lead-${l.id}`}>
            <p className="font-bold text-ink">{l.name}{l.trade ? <span className="font-normal text-muted"> · {l.trade}</span> : null}</p>
            <p className="text-[15px]">{l.claimed_by ? fill(S.lead_claimed_by, { name: nameOf(l.claimed_by), date: date(l.expires_at) }) : S.lead_unclaimed}</p>
            <p className="text-[15px]">{l.last_activity_at ? fill(S.lead_last_activity, { date: date(l.last_activity_at) }) : S.lead_no_activity}{l.sales_paid ? ` · ${S.lead_sold}` : ''}</p>
          </Card></li>
        )) : (sales || []).map((s) => <li key={s.id}><SaleCard s={s} person={nameOf(s.user_id)} reload={() => load(false)} /></li>)}
      </ul>
      {next ? <Btn kind="secondary" className="self-start" onClick={() => load(true)}>{A.app.show_more}</Btn> : null}
    </section>
  );
}

export default function SalesClient() { return <Shell page="sales">{() => <Sales />}</Shell>; }
