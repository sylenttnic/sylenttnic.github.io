'use client';

// Spend (W530; PLAN section 2, row 135 (8)): the month's Google Places sweep spend against the cap (GET /admin/spend).
// The cap is a settings row bounded at $50 by the Worker; raising it is a budget decision, never this page's.
import { useCallback, useEffect, useState } from 'react';
import Shell, { Card, Failed, Field, H1, H2, Loading, inputCls } from '../Shell';
import { api, A, datetime, dollars, errorWords, fill } from '../lib';

const S = A.spend;
type Spend = { month: string; cap_cents: number; total_cents: number; calls: number; left_cents: number; by_user: { user_id: number | null; email: string | null; name: string | null; cents: number; n: number }[]; by_api: { api: string; cents: number; n: number }[]; rows: { id: number; user_id: number | null; api: string; est_cents: number; at: string }[] };

function SpendPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [s, setS] = useState<Spend | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => { setErr(null); try { setS(await api<Spend>(`/admin/spend?month=${month}`)); } catch (e) { setErr(errorWords(e)); } }, [month]);
  useEffect(() => { load(); }, [load]);
  const share = s && s.cap_cents ? Math.min(100, Math.round((s.total_cents / s.cap_cents) * 100)) : 0;
  const person = (u: Spend['by_user'][number]) => u.name || u.email || S.nobody;
  return (
    <section className="flex flex-col gap-4">
      <H1>{S.title}</H1>
      <Field id="s-month" label={S.month_label}><input id="s-month" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className={`${inputCls} max-w-xs`} /></Field>
      {err ? <Failed err={err} retry={load} /> : null}
      {!s && !err ? <Loading /> : null}
      {s ? (
        <>
          <Card className="flex flex-col gap-2">
            <p className="text-xl font-bold text-ink" data-testid="s-used">{fill(S.used, { amount: dollars(s.total_cents), cap: dollars(s.cap_cents) })}</p>
            <div className="h-3 w-full overflow-hidden rounded bg-surface" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} aria-label={fill(S.used, { amount: dollars(s.total_cents), cap: dollars(s.cap_cents) })}><div className="h-full bg-ink" style={{ width: `${share}%` }} /></div>
            <p>{fill(S.left, { left: dollars(s.left_cents) })} · {fill(S.calls, { n: s.calls })}</p>
            <p className="text-[15px] text-muted">{S.cap_note}</p>
          </Card>
          {!s.calls ? <p>{S.empty}</p> : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Card><H2>{S.by_contractor}</H2><ul className="mt-2 text-[15px]" data-testid="s-by-user">{s.by_user.map((u) => <li key={String(u.user_id)} className="flex justify-between border-b border-border py-1"><span>{person(u)}</span><span>{dollars(u.cents)} · {fill(S.calls, { n: u.n })}</span></li>)}</ul></Card>
              <Card><H2>{S.by_api}</H2><ul className="mt-2 text-[15px]">{s.by_api.map((x) => <li key={x.api} className="flex justify-between border-b border-border py-1"><span>{x.api}</span><span>{dollars(x.cents)} · {fill(S.calls, { n: x.n })}</span></li>)}</ul></Card>
              <Card className="md:col-span-2"><H2>{S.recent}</H2><ul className="mt-2 text-[15px]">{s.rows.map((r) => <li key={r.id} className="flex justify-between gap-2 border-b border-border py-1"><span>{datetime(r.at)}</span><span>{r.api}</span><span>{dollars(r.est_cents)}</span></li>)}</ul></Card>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}

export default function SpendClient() { return <Shell page="spend">{() => <SpendPage />}</Shell>; }
