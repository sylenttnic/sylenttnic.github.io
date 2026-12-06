'use client';

// My numbers (PLAN section 1, step 8): his own rows only (GET /numbers, GET /follow-ups), all time.
import { useEffect, useState } from 'react';
import Portal, { Btn, Notice } from '../Portal';
import { api, datetime, dollars, errorWords, fill, W } from '../lib';

const N = W.numbers;
type Nums = { contacts: number; previews: number; sales_paid: number; fees_cents: number; commission: Record<'held' | 'payable' | 'paid', { cents: number; n: number }> };
type Due = { id: number; lead_id: number; body: string | null; due_at: string; name: string };

function Numbers() {
  const [n, setN] = useState<Nums | null>(null);
  const [due, setDue] = useState<Due[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = async () => {
    setErr(null);
    try { setN((await api<{ numbers: Nums }>('/numbers')).numbers); setDue((await api<{ rows: Due[] }>('/follow-ups')).rows); }
    catch (e) { setErr(errorWords(e)); }
  };
  useEffect(() => { load(); }, []);
  const tile = (label: string, value: string, id: string) => (
    <div className="flex flex-col rounded-lg border border-border bg-white p-3"><dt className="text-[15px] text-muted">{label}</dt><dd className="text-2xl font-bold text-ink" data-testid={id}>{value}</dd></div>
  );
  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{N.title}</h1>
      {err ? (<div className="flex flex-col gap-2"><Notice tone="error">{err}</Notice><Btn onClick={load}>{W.app.retry}</Btn></div>) : null}
      {!n && !err ? <p role="status">{W.app.loading}</p> : null}
      {n ? (
        <>
          <p className="text-[15px] text-muted">{N.period}</p>
          <dl className="grid grid-cols-2 gap-2">
            {tile(N.contacts, String(n.contacts), 'n-contacts')}
            {tile(N.previews, String(n.previews), 'n-previews')}
            {tile(N.sales, String(n.sales_paid), 'n-sales')}
            {tile(N.fees, dollars(n.fees_cents), 'n-fees')}
          </dl>
          <section className="flex flex-col gap-2">
            <h2 className="text-xl font-bold text-ink">{N.commission_title}</h2>
            <dl className="flex flex-col gap-2">
              {(['held', 'payable', 'paid'] as const).map((k) => (
                <div key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-lg border border-border bg-white p-3">
                  <dt className="font-semibold text-ink">{N[k]}</dt>
                  <dd className="row-span-2 text-xl font-bold text-ink" data-testid={`n-${k}`}>{dollars(n.commission[k].cents)}</dd>
                  <dd className="text-sm text-muted">{N[`${k}_help`]}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-xl font-bold text-ink">{N.follow_ups_title}</h2>
            {due.length === 0 ? <p>{N.follow_ups_empty}</p> : (
              <ul className="flex flex-col gap-2">
                {due.map((d) => (
                  <li key={d.id}><a href={`/webdesign/rep/lead/?id=${d.lead_id}`} className="flex min-h-[56px] flex-col justify-center rounded-lg border-l-4 border-primary bg-white px-4 py-2">
                    <span className="font-bold text-ink">{d.name}</span><span className="text-[15px]">{fill(W.leads.follow_up_due, { date: datetime(d.due_at) })}</span>
                  </a></li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}

export default function NumbersClient() {
  return <Portal tab="numbers">{() => <Numbers />}</Portal>;
}
