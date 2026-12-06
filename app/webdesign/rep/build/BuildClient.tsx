'use client';

// Build (PLAN section 1, step 5; W524): a listed business is one tap (POST /builds). A business with no listing gets the
// walk-in form (the Worker's WALK_IN_FIELDS, both attestations) and photos from the camera, each sent only once its own
// "the owner said yes" box is ticked (POST /uploads?owner_consent=1); the Worker strips the photo's metadata.
import { useEffect, useState } from 'react';
import Portal, { Btn, Notice, Field, inputCls } from '../Portal';
import { api, errorWords, fill, param, useNamed, W, ApiError } from '../lib';

const B = W.build;
const FIELDS = ['trade', 'city', 'state', 'phone', 'address', 'service_area', 'about', 'hours', 'since', 'services'] as const;
type FieldKey = (typeof FIELDS)[number];
const REQUIRED: FieldKey[] = ['trade', 'city', 'state'];
const MAX: Record<FieldKey, number> = { trade: 80, city: 80, state: 2, phone: 40, address: 200, service_area: 300, about: 600, hours: 300, since: 20, services: 1600 };
type Lead = { id: number; name: string; place_id: string | null };
type Up = { id: number };
type Pending = { key: string; file: File; url: string; consent: boolean; state: 'new' | 'sending' | 'error'; err?: string };

const buildErr = (e: unknown) => errorWords(e, B.errors as unknown as Record<string, string>);

function Photos({ leadId }: { leadId: number }) {
  const [sent, setSent] = useState<Up[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = () => api<{ rows: Up[] }>(`/uploads?lead_id=${leadId}`).then((j) => setSent(j.rows)).catch((e) => setErr(buildErr(e)));
  useEffect(() => { load(); }, []);
  const add = (files: FileList | null) => {
    if (!files) return;
    setPending((p) => [...p, ...Array.from(files).map((file) => ({ key: `${file.name}-${file.size}-${Math.random()}`, file, url: URL.createObjectURL(file), consent: false, state: 'new' as const }))]);
  };
  const set = (key: string, v: Partial<Pending>) => setPending((p) => p.map((x) => (x.key === key ? { ...x, ...v } : x)));
  const send = async (p: Pending) => {
    if (!p.consent) { set(p.key, { state: 'error', err: B.photo_consent_needed }); return; }
    set(p.key, { state: 'sending', err: undefined });
    try {
      await api(`/uploads?lead_id=${leadId}&owner_consent=1`, { method: 'POST', raw: p.file, type: p.file.type || 'image/jpeg' });
      URL.revokeObjectURL(p.url);
      setPending((list) => list.filter((x) => x.key !== p.key));
      await load();
    } catch (e) { set(p.key, { state: 'error', err: buildErr(e) }); }
  };
  const remove = async (id: number) => { setErr(null); try { await api(`/uploads/${id}/remove`, { method: 'POST' }); await load(); } catch (e) { setErr(buildErr(e)); } };
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border border-border bg-white p-4" data-testid="photos">
      <legend className="px-1 text-xl font-bold text-ink">{B.photos_title}</legend>
      <p className="text-[15px]">{B.photos_body}</p>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {sent.length ? (
        <ul className="flex flex-col gap-2" data-testid="photos-sent">
          {sent.map((u, i) => (
            <li key={u.id} className="flex min-h-[48px] items-center justify-between rounded-lg bg-surface px-3">
              <span className="font-semibold">{fill(B.photo_alt, { n: i + 1 })} · {B.photo_uploaded}</span>
              <Btn kind="quiet" type="button" onClick={() => remove(u.id)}>{B.photo_remove}</Btn>
            </li>
          ))}
        </ul>
      ) : null}
      {pending.map((p, i) => (
        <div key={p.key} className="flex flex-col gap-2 rounded-lg border border-border p-3" data-testid="photo-pending">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={fill(B.photo_alt, { n: sent.length + i + 1 })} className="max-h-48 w-auto rounded-md object-contain" />
          <label className="flex min-h-[48px] items-center gap-3 font-semibold">
            <input type="checkbox" className="h-6 w-6 accent-[#1E2E3D]" checked={p.consent} onChange={(e) => set(p.key, { consent: e.target.checked, state: 'new', err: undefined })} data-testid="photo-consent" />
            {B.photo_consent}
          </label>
          {p.err ? <Notice tone="error">{p.err}</Notice> : null}
          <div className="flex gap-2">
            <Btn type="button" onClick={() => send(p)} disabled={p.state === 'sending'} data-testid="photo-send">{p.state === 'sending' ? B.photo_uploading : B.photo_upload}</Btn>
            <Btn kind="quiet" type="button" onClick={() => { URL.revokeObjectURL(p.url); setPending((l) => l.filter((x) => x.key !== p.key)); }}>{B.photo_remove}</Btn>
          </div>
        </div>
      ))}
      <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg border-2 border-ink bg-white px-4 font-semibold text-ink focus-within:ring-4 focus-within:ring-primary/60">
        {B.photo_add}
        <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} data-testid="photo-input" />
      </label>
    </fieldset>
  );
}

function WalkInForm({ lead, onDone }: { lead: Lead; onDone: () => void }) {
  const [v, setV] = useState<Record<FieldKey, string>>(Object.fromEntries(FIELDS.map((k) => [k, ''])) as Record<FieldKey, string>);
  const [ownerWords, setOwnerWords] = useState(false);
  const [noListing, setNoListing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!v.services.trim() && !v.about.trim()) { setErr(B.services_or_about); return; }
    setBusy(true);
    const facts: Record<string, unknown> = { owner_words: ownerWords, no_listing: noListing };
    for (const k of FIELDS) {
      const x = v[k].trim();
      if (!x) continue;
      facts[k] = k === 'services' ? x.split('\n').map((s) => s.trim()).filter(Boolean) : k === 'state' ? x.toUpperCase() : x;
    }
    try { await api('/builds', { body: { lead_id: lead.id, facts } }); onDone(); }
    catch (x) { setErr(buildErr(x)); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" data-testid="walkin-form">
      <p>{B.walkin_body}</p>
      {FIELDS.map((k) => {
        const f = B.fields[k];
        const label = REQUIRED.includes(k) ? `${f.label} ${B.required}` : f.label;
        const common = { id: `f-${k}`, value: v[k], maxLength: MAX[k], required: REQUIRED.includes(k), 'aria-describedby': f.help ? `f-${k}-help` : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value }) };
        return (
          <Field key={k} id={`f-${k}`} label={label} help={f.help}>
            {k === 'about' || k === 'services' || k === 'hours'
              ? <textarea {...common} rows={k === 'hours' ? 2 : 4} className={`${inputCls} py-2`} />
              : <input {...common} type={k === 'phone' ? 'tel' : 'text'} inputMode={k === 'since' ? 'numeric' : undefined} autoCapitalize={k === 'state' ? 'characters' : undefined} className={inputCls} />}
          </Field>
        );
      })}
      <p className="text-[15px] text-muted">{B.services_or_about}</p>
      <Photos leadId={lead.id} />
      <label className="flex items-start gap-3 font-semibold"><input type="checkbox" required className="mt-1 h-6 w-6 shrink-0 accent-[#1E2E3D]" checked={ownerWords} onChange={(e) => setOwnerWords(e.target.checked)} data-testid="attest-owner" />{B.attest_owner_words}</label>
      <label className="flex items-start gap-3 font-semibold"><input type="checkbox" required className="mt-1 h-6 w-6 shrink-0 accent-[#1E2E3D]" checked={noListing} onChange={(e) => setNoListing(e.target.checked)} data-testid="attest-nolisting" />{B.attest_no_listing}</label>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Btn type="submit" disabled={busy} data-testid="build-submit">{busy ? B.submitting : B.submit}</Btn>
    </form>
  );
}

function Build() {
  const nm = useNamed();
  const id = Number(param('lead'));
  const [lead, setLead] = useState<Lead | null | undefined>(undefined);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!Number.isInteger(id) || id < 1) { setLead(null); return; }
    api<{ lead: Lead }>(`/leads/${id}`).then((j) => setLead(j.lead)).catch((e) => { if (e instanceof ApiError && e.status === 404) setLead(null); else setErr(errorWords(e)); });
  }, [id]);
  const listing = async () => { setBusy(true); setErr(null); try { await api('/builds', { body: { lead_id: id } }); setDone(true); } catch (e) { setErr(buildErr(e)); setBusy(false); } };
  if (lead === null) return <Notice tone="error">{W.lead.not_found}</Notice>;
  return (
    <section className="flex flex-col gap-4">
      <a href={`/webdesign/rep/lead/?id=${id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4">{W.app.back}</a>
      <h1 className="text-2xl font-bold text-ink">{B.title}</h1>
      {lead ? <p className="text-lg font-semibold text-ink" data-testid="build-lead">{lead.name}</p> : null}
      {lead === undefined && !err ? <p role="status">{W.app.loading}</p> : null}
      {done ? (
        <div className="flex flex-col gap-2" data-testid="build-done">
          <Notice tone="good">{nm(B.done_title)}</Notice>
          <p>{B.done_body}</p>
          <a href={`/webdesign/rep/lead/?id=${id}`} className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-ink px-4 font-semibold text-white">{W.app.back}</a>
        </div>
      ) : lead ? (lead.place_id ? (
        <div className="flex flex-col gap-3">
          <p>{B.listing_body}</p>
          {err ? <Notice tone="error">{err}</Notice> : null}
          <Btn onClick={listing} disabled={busy} data-testid="build-listing">{busy ? B.submitting : B.listing_button}</Btn>
        </div>
      ) : <WalkInForm lead={lead} onDone={() => setDone(true)} />) : null}
      {err && !lead ? <Notice tone="error">{err}</Notice> : null}
    </section>
  );
}

export default function BuildClient() {
  return <Portal tab="leads">{() => <Build />}</Portal>;
}
