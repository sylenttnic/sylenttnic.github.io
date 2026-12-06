'use client';

// Each lead's own page (W548, owner-decisions row 135 (7)): what was said, promised and decided, to read before going
// back in. One read (GET /leads/:id/record) gives the business, where the sale stands, the promised price, the next
// follow-up, the preview and the timeline; the Worker shows it only to the contractor holding the lead (or an admin),
// so anyone else sees "not found". Two short forms add what is missing: what was discussed (a visit, call or note) and
// the price promised. Every word is the copywriter's (words.ts, `details`); none names the systems behind the page.
import { useEffect, useState } from 'react';
import Portal, { Btn, Notice, Field, inputCls } from '../../Portal';
import { api, date, datetime, directionsUrl, dollars, errorWords, fill, param, W, ApiError } from '../../lib';

const D = W.details;
type Stage = keyof typeof D.stages;
type Entry = { at: string; kind: keyof typeof D.kinds; text: string | null; due_at?: string | null; cents?: number; from: 'you' | 'office' };
type Rec = {
  lead: { id: number; name: string; trade: string | null; address: string | null; phone: string | null; rating: number | null; reviews: number | null; website: string | null; lat: number | null; lng: number | null };
  yours: boolean; stage: Stage | null; promised_cents: number | null; follow_up_due: string | null; follow_up_overdue: boolean;
  preview_url: string | null; timeline: Entry[]; fresh: boolean; as_of: string | null; guidance: { min_cents: number; max_cents: number };
};
const DISCUSS = ['visit', 'call', 'note'] as const;
const box = 'flex flex-col gap-2 rounded-lg border border-border bg-white p-4';

export function priceWarning(cents: number, g: { min_cents: number; max_cents: number } | null): string | null {
  if (!g || !Number.isFinite(cents) || cents <= 0 || (cents >= g.min_cents && cents <= g.max_cents)) return null;
  return fill(D.price_band_warning, { price: dollars(cents), min: dollars(g.min_cents), max: dollars(g.max_cents) });
}

function Discuss({ id, onSaved }: { id: number; onSaved: () => void }) {
  const [kind, setKind] = useState<(typeof DISCUSS)[number]>('visit');
  const [body, setBody] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!body.trim()) { setMsg({ tone: 'error', text: D.discuss_empty }); return; }
    setBusy(true);
    try { await api(`/leads/${id}/activities`, { body: { kind, body: body.trim() } }); setBody(''); setMsg({ tone: 'good', text: D.discuss_saved }); onSaved(); }
    catch (x) { setMsg({ tone: 'error', text: errorWords(x, { taken: W.lead.error_taken }) }); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className={box} data-testid="discuss-form">
      <h2 className="text-xl font-bold text-ink">{D.discuss_title}</h2>
      <fieldset className="grid grid-cols-3 gap-2">
        <legend className="sr-only">{D.discuss_title}</legend>
        {DISCUSS.map((k) => (
          <label key={k} className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-2 font-semibold ${kind === k ? 'border-ink bg-surface text-ink' : 'border-[#C9C2B6] bg-white text-[#2b2620]'}`}>
            <input type="radio" name="dkind" value={k} checked={kind === k} onChange={() => setKind(k)} className="h-5 w-5 accent-[#1E2E3D]" />{D.discuss_kinds[k]}
          </label>
        ))}
      </fieldset>
      <Field id="discuss" label={D.discuss_label}><textarea id="discuss" rows={3} className={`${inputCls} py-2`} placeholder={D.discuss_placeholder} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Btn type="submit" disabled={busy} data-testid="discuss-save">{D.discuss_submit}</Btn>
    </form>
  );
}

function Price({ id, guidance, onSaved }: { id: number; guidance: Rec['guidance']; onSaved: () => void }) {
  const [v, setV] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const cents = /^\d{1,6}$/.test(v.trim()) ? Number(v.trim()) * 100 : NaN;
  const warning = priceWarning(cents, guidance);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!Number.isInteger(cents) || cents <= 0) { setMsg({ tone: 'error', text: D.price_error }); return; }
    setBusy(true);
    try { await api(`/leads/${id}/price`, { body: { cents } }); setV(''); setMsg({ tone: 'good', text: D.price_saved }); onSaved(); }
    catch (x) { setMsg({ tone: 'error', text: errorWords(x, { 'bad-price': D.price_error }) }); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className={box} data-testid="price-form">
      <h2 className="text-xl font-bold text-ink">{D.price_title}</h2>
      <Field id="price" label={D.price_label} help={D.price_help}><input id="price" inputMode="numeric" pattern="[0-9]*" className={inputCls} value={v} onChange={(e) => setV(e.target.value)} /></Field>
      {warning ? <Notice>{warning}</Notice> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Btn type="submit" disabled={busy} data-testid="price-save">{D.price_submit}</Btn>
    </form>
  );
}

function entryText(e: Entry): string | null {
  if (e.kind === 'price' && e.cents) return fill(D.price_entry, { price: dollars(e.cents) });
  return e.text;
}

function Details() {
  const id = Number(param('id'));
  const [rec, setRec] = useState<Rec | null | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);
  const load = async () => {
    setErr(null);
    if (!Number.isInteger(id) || id < 1) { setRec(null); return; }
    try { setRec(await api<Rec>(`/leads/${id}/record`)); }
    catch (e) { if (e instanceof ApiError && e.status === 404) setRec(null); else setErr(errorWords(e)); }
  };
  useEffect(() => { load(); }, []);

  if (rec === undefined && !err) return <p role="status">{D.loading}</p>;
  if (rec === null) return <Notice tone="error">{D.not_found}</Notice>;
  if (!rec) return <Notice tone="error">{err}</Notice>;
  const l = rec.lead;
  return (
    <section className="flex flex-col gap-5" data-testid="details">
      {err ? <Notice tone="error">{err}</Notice> : null}
      <a href={`/webdesign/rep/lead/?id=${l.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4">{D.back}</a>
      {!rec.fresh ? <Notice data-testid="as-of">{rec.as_of ? fill(D.as_of, { time: datetime(rec.as_of) }) : D.as_of_none}</Notice> : null}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-ink" data-testid="details-name">{l.name}</h1>
        {l.trade ? <p className="font-semibold">{l.trade}</p> : null}
        {l.address ? <p>{l.address}</p> : null}
        {l.rating != null ? <p className="text-[15px] text-muted">{fill(D.rating, { rating: l.rating, reviews: l.reviews ?? 0 })}</p> : null}
        <div className="mt-1 flex flex-wrap gap-2">
          {l.phone ? <a href={`tel:${l.phone}`} className="inline-flex min-h-[48px] items-center rounded-lg bg-ink px-4 font-semibold text-white">{W.lead.call}</a> : null}
          <a href={directionsUrl(l)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-lg border-2 border-ink px-4 font-semibold text-ink">{W.lead.directions}</a>
        </div>
      </header>

      <dl className={`${box} gap-3`} data-testid="details-summary">
        <div><dt className="text-sm font-semibold text-muted">{D.stage_label}</dt><dd className="text-lg font-bold text-ink" data-testid="details-stage">{D.stages[rec.stage ?? 'none']}</dd></div>
        <div><dt className="text-sm font-semibold text-muted">{D.promised_label}</dt><dd className="text-lg font-bold text-ink" data-testid="details-price">{rec.promised_cents ? dollars(rec.promised_cents) : D.promised_none}</dd></div>
        <div><dt className="text-sm font-semibold text-muted">{D.follow_up_label}</dt><dd className={`text-lg font-bold ${rec.follow_up_overdue ? 'text-[#7A2C1C]' : 'text-ink'}`}>
          {rec.follow_up_due ? (rec.follow_up_overdue ? fill(D.follow_up_overdue, { date: datetime(rec.follow_up_due) }) : datetime(rec.follow_up_due)) : D.follow_up_none}</dd></div>
        <div><dt className="text-sm font-semibold text-muted">{D.preview_label}</dt><dd>
          {rec.preview_url ? <a href={rec.preview_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4" data-testid="details-preview">{D.preview_link}</a> : <span className="text-lg">{D.preview_none}</span>}</dd></div>
      </dl>

      {rec.yours ? <Discuss id={l.id} onSaved={load} /> : null}
      {rec.yours ? <Price id={l.id} guidance={rec.guidance} onSaved={load} /> : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold text-ink">{D.timeline_title}</h2>
        {rec.timeline.length === 0 ? <p>{D.timeline_empty}</p> : (
          <ol className="flex flex-col gap-2" data-testid="details-timeline">
            {rec.timeline.map((e, i) => (
              <li key={`${e.at}-${i}`} className={`rounded-lg bg-white px-4 py-2 ${e.from === 'office' ? 'border-l-4 border-primary' : ''}`}>
                <span className="font-semibold text-ink">{D.kinds[e.kind] ?? e.kind}</span> <span className="text-sm text-muted">{date(e.at) ? datetime(e.at) : ''}</span>
                {e.from === 'office' && e.kind !== 'office_note' ? <span className="ml-2 text-sm font-semibold text-[#1F4A27]">{D.from_office}</span> : null}
                {e.due_at ? <span className="block text-[15px]">{fill(D.follow_up_entry, { date: datetime(e.due_at) })}</span> : null}
                {entryText(e) ? <span className="block whitespace-pre-line text-[15px]">{entryText(e)}</span> : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}

export default function DetailsClient() {
  return <Portal tab="leads">{() => <Details />}</Portal>;
}
