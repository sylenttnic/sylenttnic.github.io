'use client';

// Lead card (PLAN section 1, steps 3 to 7): the business, his claim (claim, release), what happened (activities), the
// build and its preview, and the sale. Reads only what the Worker scopes to him; another contractor's lead is not found.
import { useEffect, useState } from 'react';
import Portal, { Btn, Notice, Field, inputCls } from '../Portal';
import { api, date, datetime, directionsUrl, errorWords, fill, param, W, ApiError } from '../lib';
import type { Row } from '../leads/LeadsClient';

type Lead = { id: number; name: string; phone: string | null; address: string | null; website: string | null; place_id: string | null; lat: number | null; lng: number | null };
type Act = { id: number; kind: keyof typeof W.lead.kinds; body: string | null; due_at: string | null; created_at: string };
type Build = { id: number; lead_id: number; state: string; preview_url: string | null; requested_at: string };
type Sale = { id: number; lead_id: number; state: keyof typeof W.lead.sale_states; kind: string; build_fee_cents: number };
const C = W.lead;
const LOG_KINDS = ['visit', 'call', 'note', 'follow_up', 'not_interested'] as const;

/* All pages of a list the Worker pages by id (newest first). */
export async function allRows<T>(path: string, max = 20): Promise<T[]> {
  const out: T[] = [];
  let before: number | null = null;
  for (let i = 0; i < max; i++) {
    const sep = path.includes('?') ? '&' : '?';
    const j: { rows: T[]; next: number | null } = await api(`${path}${sep}limit=100${before ? `&before=${before}` : ''}`);
    out.push(...j.rows);
    if (!j.next) break;
    before = j.next;
  }
  return out;
}

function LogForm({ leadId, onLogged }: { leadId: number; onLogged: () => void }) {
  const [kind, setKind] = useState<(typeof LOG_KINDS)[number]>('visit');
  const [body, setBody] = useState('');
  const [due, setDue] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      await api(`/leads/${leadId}/activities`, { body: { kind, body: body || undefined, due_at: kind === 'follow_up' ? (due ? new Date(due).toISOString() : '') : undefined } });
      setBody(''); setDue(''); setMsg({ tone: 'good', text: C.logged }); onLogged();
    } catch (x) { setMsg({ tone: 'error', text: errorWords(x, { 'bad-due': C.error_bad_due, taken: C.error_taken }) }); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="flex flex-col gap-3 rounded-lg border border-border bg-white p-4" data-testid="log-form">
      <h2 className="text-xl font-bold text-ink">{C.log_title}</h2>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">{C.log_title}</legend>
        {LOG_KINDS.map((k) => (
          <label key={k} className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border-2 px-3 font-semibold ${kind === k ? 'border-ink bg-surface text-ink' : 'border-[#C9C2B6] bg-white text-[#2b2620]'}`}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="h-5 w-5 accent-[#1E2E3D]" />{C.kinds[k]}
          </label>
        ))}
      </fieldset>
      {kind === 'follow_up' ? (
        <Field id="due" label={C.log_due_label}><input id="due" type="datetime-local" required className={inputCls} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      ) : null}
      <Field id="note" label={C.log_note_label}><textarea id="note" rows={3} className={`${inputCls} py-2`} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Btn type="submit" disabled={busy} data-testid="log-save">{C.log_submit}</Btn>
    </form>
  );
}

function LeadCard() {
  const id = Number(param('id'));
  const [lead, setLead] = useState<Lead | null | undefined>(undefined);
  const [claim, setClaim] = useState<Row | null>(null);
  const [acts, setActs] = useState<Act[]>([]);
  const [builds, setBuilds] = useState<Build[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [confirmRelease, setConfirmRelease] = useState(false);

  const load = async () => {
    setErr(null);
    try {
      if (!Number.isInteger(id) || id < 1) { setLead(null); return; }
      const l = await api<{ lead: Lead }>(`/leads/${id}`).then((j) => j.lead).catch((e) => { if (e instanceof ApiError && e.status === 404) return null; throw e; });
      setLead(l);
      if (!l) return;
      const [pipe, a, b, s] = await Promise.all([allRows<Row>('/pipeline'), api<{ rows: Act[] }>(`/leads/${id}/activities`), allRows<Build>('/builds'), allRows<Sale>('/sales')]);
      setClaim(pipe.find((r) => r.id === id) ?? null);
      setActs(a.rows);
      setBuilds(b.filter((x) => x.lead_id === id));
      setSales(s.filter((x) => x.lead_id === id));
    } catch (e) { setErr(errorWords(e)); }
  };
  useEffect(() => { load(); }, []);

  const act = async (fn: () => Promise<unknown>) => { setErr(null); try { await fn(); await load(); } catch (e) { setErr(errorWords(e, { taken: C.error_taken })); } };

  if (lead === undefined && !err) return <p role="status">{W.app.loading}</p>;
  if (lead === null) return <Notice tone="error">{C.not_found}</Notice>;
  const build = builds[0];
  const sale = sales[0];
  const ready = builds.find((b) => b.state === 'ready');
  return (
    <section className="flex flex-col gap-5">
      {err ? <Notice tone="error">{err}</Notice> : null}
      {lead ? (
        <>
          <header className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-ink" data-testid="lead-name">{lead.name}</h1>
            {lead.address ? <p>{lead.address}</p> : null}
            <div className="flex flex-wrap gap-2">
              {lead.phone ? <a href={`tel:${lead.phone}`} className="inline-flex min-h-[48px] items-center rounded-lg bg-ink px-4 font-semibold text-white">{C.call}</a> : null}
              <a href={directionsUrl(lead)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-lg border-2 border-ink px-4 font-semibold text-ink">{C.directions}</a>
              {lead.website ? <a href={lead.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center px-2 font-semibold text-ink underline underline-offset-4">{C.website}</a> : <span className="inline-flex min-h-[48px] items-center px-2 text-muted">{C.no_website}</span>}
            </div>
          </header>

          {claim ? <a href={`/webdesign/rep/lead/details/?id=${id}`} className="inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 border-ink px-4 font-semibold text-ink" data-testid="details-link">{W.details.open}</a> : null}

          <section className="flex flex-col gap-2 rounded-lg border border-border bg-white p-4" data-testid="claim-box">
            {claim ? (
              <>
                <p className="font-semibold text-ink">{fill(C.claimed_until, { date: date(claim.expires_at) })}</p>
                {confirmRelease ? (
                  <div className="flex flex-col gap-2">
                    <p>{C.release_confirm}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Btn kind="secondary" onClick={() => act(async () => { await api(`/claims/${claim.claim_id}/release`, { method: 'POST' }); setConfirmRelease(false); })}>{C.release_yes}</Btn>
                      <Btn onClick={() => setConfirmRelease(false)}>{C.release_no}</Btn>
                    </div>
                  </div>
                ) : <Btn kind="secondary" onClick={() => setConfirmRelease(true)}>{C.release}</Btn>}
              </>
            ) : (
              <>
                <p>{C.not_claimed}</p>
                <Btn onClick={() => act(() => api(`/leads/${id}/claim`, { method: 'POST' }))} data-testid="lead-claim">{C.claim}</Btn>
              </>
            )}
          </section>

          {claim ? <LogForm leadId={id} onLogged={load} /> : null}

          <section className="flex flex-col gap-2 rounded-lg border border-border bg-white p-4" data-testid="build-box">
            <h2 className="text-xl font-bold text-ink">{C.build_title}</h2>
            {build ? <p className="font-semibold" data-testid="build-state">{(C.build_states as Record<string, string>)[build.state] ?? build.state}</p> : <p>{C.build_none}</p>}
            {ready?.preview_url ? <a href={ready.preview_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center font-semibold text-ink underline underline-offset-4" data-testid="preview-link">{C.preview_link}</a> : null}
            {claim && !ready ? <a href={`/webdesign/rep/build/?lead=${id}`} className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-ink px-4 font-semibold text-white" data-testid="go-build">{C.build_button}</a> : null}
          </section>

          <section className="flex flex-col gap-2 rounded-lg border border-border bg-white p-4" data-testid="sale-box">
            <h2 className="text-xl font-bold text-ink">{C.close_title}</h2>
            {sale ? <p className="font-semibold" data-testid="sale-state">{C.sale_states[sale.state] ?? sale.state}</p> : null}
            {claim && ready ? <a href={`/webdesign/rep/close/?lead=${id}`} className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-ink px-4 font-semibold text-white" data-testid="go-close">{C.close_button}</a>
              : !sale ? <p>{C.close_needs_preview}</p> : null}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xl font-bold text-ink">{C.history_title}</h2>
            {acts.length === 0 ? <p>{C.history_empty}</p> : (
              <ol className="flex flex-col gap-2" data-testid="history">
                {acts.map((a) => (
                  <li key={a.id} className="rounded-lg bg-white px-4 py-2">
                    <span className="font-semibold text-ink">{C.kinds[a.kind] ?? a.kind}</span> <span className="text-sm text-muted">{datetime(a.created_at)}</span>
                    {a.due_at ? <span className="block text-[15px]">{fill(W.leads.follow_up_due, { date: datetime(a.due_at) })}</span> : null}
                    {a.body ? <span className="block text-[15px]">{a.body}</span> : null}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}

export default function LeadClient() {
  return <Portal tab="leads">{() => <LeadCard />}</Portal>;
}
