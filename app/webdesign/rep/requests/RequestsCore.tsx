'use client';

// "Request a change" (W552, Nic's words in W552 in sylentt-smb-site-generation): the form and the list of requests, shared by
// the contractor's portal (/webdesign/rep/requests/, his own requests only, as the reps Worker scopes them) and Nic's admin
// pages (/webdesign/admin/requests/, everyone's, with who filed each). Every read and write is the reps Worker's
// (POST/GET /requests); this page holds no data of its own. A screenshot is re-drawn to a JPEG in the browser (so a phone's
// large PNG fits the Worker's cap) before it is sent; the Worker sniffs and strips it again.
import { useEffect, useState } from 'react';
import { api, ApiError, datetime, fill, W } from '../lib';
import { Btn, Field, Notice, inputCls } from '../Portal';
import { REQ_WORDS as R } from './words';

type Req = { id: number; requester: string; what: string; page: string | null; why: string | null; status: keyof typeof R.status; status_note: string | null; item?: string | null; created_at: string; has_screenshot: boolean; filed_by?: string; filed_by_name?: string | null };
const MAX_BYTES = 1_000_000;
const MAX_SIDE = 1600;

async function toJpeg(file: File): Promise<{ b64: string; bytes: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad-image')); i.src = url; });
    let w = img.naturalWidth, h = img.naturalHeight;
    const k = Math.min(1, MAX_SIDE / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(img, 0, 0, w, h);
    for (const qy of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', qy));
      if (!blob) throw new Error('bad-image');
      if (blob.size <= MAX_BYTES || qy === 0.55) {
        const dataUrl = await new Promise<string>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(new Error('bad-image')); fr.readAsDataURL(blob); });
        return { b64: dataUrl.slice(dataUrl.indexOf(',') + 1), bytes: blob.size };
      }
    }
    throw new Error('bad-image');
  } finally { URL.revokeObjectURL(url); }
}

function errText(e: unknown): string {
  const code = e instanceof ApiError ? e.code : e instanceof Error ? e.message : 'internal';
  if (code === 'network') return W.app.error_network;
  if (code === 'signed-out') return W.app.signed_out_again;
  if (code === 'what-required') return R.error_what_required;
  if (code.startsWith('too-large')) return fill(R.error_too_large, { mb: (Number(code.split(':')[1]) || MAX_BYTES) / 1e6 });
  if (code === 'images-only') return R.error_images_only;
  if (code === 'bad-image') return R.error_bad_image;
  if (code.startsWith('request-cap')) return fill(R.error_cap, { n: code.split(':')[1] || '' });
  return W.app.error_generic;
}

function RequestForm({ onSent }: { onSent: (id: number) => void }) {
  const [what, setWhat] = useState(''); const [page, setPage] = useState(''); const [why, setWhy] = useState('');
  const [shot, setShot] = useState<{ b64: string; name: string } | null>(null);
  const [state, setState] = useState<'idle' | 'sending'>('idle');
  const [err, setErr] = useState<string | null>(null); const [sent, setSent] = useState<number | null>(null);
  const pick = async (f: File | undefined) => {
    setErr(null); setShot(null);
    if (!f) return;
    if (!/^image\//.test(f.type)) { setErr(R.error_images_only); return; }
    try { const j = await toJpeg(f); if (j.bytes > MAX_BYTES) { setErr(fill(R.error_too_large, { mb: MAX_BYTES / 1e6 })); return; } setShot({ b64: j.b64, name: f.name }); }
    catch { setErr(R.error_bad_image); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setSent(null);
    if (!what.trim()) { setErr(R.error_what_required); return; }
    setState('sending');
    try {
      const j = await api<{ request: { id: number } }>('/requests', { body: { what, page: page || undefined, why: why || undefined, screenshot: shot ? { type: 'image/jpeg', b64: shot.b64 } : undefined } });
      setWhat(''); setPage(''); setWhy(''); setShot(null); setSent(j.request.id); onSent(j.request.id);
    } catch (x) { setErr(errText(x)); } finally { setState('idle'); }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" data-testid="request-form" noValidate>
      <Field id="req-what" label={R.what_label} help={R.what_help}>
        <textarea id="req-what" aria-describedby="req-what-help" required rows={4} maxLength={2000} value={what} onChange={(e) => setWhat(e.target.value)} className={`${inputCls} py-2`} />
      </Field>
      <Field id="req-page" label={R.page_label} help={R.page_help}>
        <input id="req-page" aria-describedby="req-page-help" maxLength={300} value={page} onChange={(e) => setPage(e.target.value)} className={inputCls} />
      </Field>
      <Field id="req-why" label={R.why_label} help={R.why_help}>
        <textarea id="req-why" aria-describedby="req-why-help" rows={3} maxLength={2000} value={why} onChange={(e) => setWhy(e.target.value)} className={`${inputCls} py-2`} />
      </Field>
      <Field id="req-shot" label={R.screenshot_label} help={R.screenshot_help}>
        <input id="req-shot" aria-describedby="req-shot-help" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pick(e.target.files?.[0])} className="min-h-[48px] text-base" data-testid="request-shot" />
      </Field>
      {shot ? (<div className="flex items-center gap-2"><span className="text-sm text-muted" data-testid="request-shot-ready">{shot.name}</span><Btn type="button" kind="quiet" onClick={() => setShot(null)}>{R.screenshot_remove}</Btn></div>) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {sent ? <Notice tone="good">{fill(R.sent, { n: sent })}</Notice> : null}
      <Btn type="submit" disabled={state === 'sending'} data-testid="request-submit">{state === 'sending' ? R.sending : R.submit}</Btn>
    </form>
  );
}

function RequestList({ admin, version }: { admin: boolean; version: number }) {
  const [rows, setRows] = useState<Req[] | null>(null); const [next, setNext] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = async (before?: number) => {
    setErr(null);
    try {
      const j = await api<{ rows: Req[]; next: number | null }>(`/requests${before ? `?before=${before}` : ''}`);
      setRows((r) => (before && r ? [...r, ...j.rows] : j.rows)); setNext(j.next);
    } catch (e) { setErr(errText(e)); }
  };
  useEffect(() => { load(); }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="flex flex-col gap-3" aria-labelledby="req-list" data-testid="request-list">
      <h2 id="req-list" className="text-xl font-bold text-ink">{admin ? R.admin_list_title : R.list_title}</h2>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {rows && !rows.length ? <p>{R.list_empty}</p> : null}
      {!rows && !err ? <p role="status">{W.app.loading}</p> : null}
      <ul className="flex flex-col gap-3">
        {(rows ?? []).map((r) => (
          <li key={r.id} className="rounded-lg border border-border bg-white p-3" data-testid="request-row" data-id={r.id} data-status={r.status}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-ink">{fill(R.request_number, { n: r.id })}</span>
              <span className="text-sm text-muted">{fill(R.filed_on, { date: datetime(r.created_at) })}</span>
            </div>
            {admin ? <p className="text-sm text-muted">{r.requester === 'owner' ? R.admin_from_you : fill(R.admin_filed_by, { who: r.filed_by_name || r.filed_by || '' })}</p> : null}
            <p className="mt-1 whitespace-pre-wrap break-words">{r.what}</p>
            {r.page ? <p className="text-sm text-muted break-words">{fill(R.page_shown, { page: r.page })}</p> : null}
            <p className="mt-2"><span className="font-semibold">{R.status_label}: </span><span data-testid="request-status">{R.status[r.status] ?? r.status}</span></p>
            <p className="text-sm text-muted">{R.status_help[r.status] ?? ''}</p>
            {r.status_note && (r.status === 'needs-detail' || r.status === 'declined' || admin) ? <p className="mt-1 text-[15px]"><span className="font-semibold">{R.note_label}: </span><span data-testid="request-note">{r.status_note}</span></p> : null}
            {admin && r.item ? <p className="text-sm text-muted">{fill(R.admin_item, { item: r.item })}</p> : null}
          </li>
        ))}
      </ul>
      {next ? <Btn kind="secondary" onClick={() => load(next)}>{R.show_more}</Btn> : null}
    </section>
  );
}

export default function RequestsCore({ admin }: { admin: boolean }) {
  const [version, setVersion] = useState(0);
  return (
    <div className="flex flex-col gap-6" data-testid="requests">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink">{admin ? R.admin_title : R.title}</h1>
        <p>{admin ? R.admin_intro : R.intro}</p>
      </header>
      <RequestForm onSent={() => setVersion((v) => v + 1)} />
      <RequestList admin={admin} version={version} />
    </div>
  );
}
