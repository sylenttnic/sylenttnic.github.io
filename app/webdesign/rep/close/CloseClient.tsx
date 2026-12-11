'use client';

// Close (PLAN section 1, steps 6 and 7; W526): plan or outright, the build fee he types (warned outside the guidance band,
// never blocked: row 135 (2)), then the pay link as a QR code for the owner's own phone, with copy, text and share; the
// state polls until Paid; and "Confirm I met the owner" (row 135 (11)). The link is shared bare: no words go to the owner
// from here (the owner reads only Stripe's Checkout, whose words are worker-reps/copy/checkout.json). W557: the Close also
// records which of the preview's designs the owner chose, so the site's code can be handed over (a preview has three designs,
// design N at /vN/); each option links to that design so he can check with the owner.
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import Portal, { Btn, Notice, Field, inputCls, TINT } from '../Portal';
import { api, date, dollars, errorWords, fill, param, useNamed, W } from '../lib';
import { allRows } from '../lead/LeadClient';

const K = W.close;
type Sale = { id: number; lead_id: number; kind: 'plan' | 'outright'; state: string; build_fee_cents: number; owner_confirmed_at: string | null };
type Link = { url: string; until: string };
const closeErr = (e: unknown) => errorWords(e, K.errors as unknown as Record<string, string>);

export function bandWarning(feeCents: number, band: { min_cents: number; max_cents: number } | null): string | null {
  if (!band || !Number.isFinite(feeCents) || feeCents <= 0) return null;
  if (feeCents >= band.min_cents && feeCents <= band.max_cents) return null;
  return fill(K.band_warning, { fee: dollars(feeCents), min: dollars(band.min_cents), max: dollars(band.max_cents) });
}

function Qr({ url }: { url: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }).then(setSvg).catch(() => setSvg('')); }, [url]);
  return <div role="img" aria-label={K.qr_label} className="mx-auto w-full max-w-[280px] rounded-lg bg-white p-2" data-testid="qr" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Close() {
  const nm = useNamed();
  const leadId = Number(param('lead'));
  const [band, setBand] = useState<{ min_cents: number; max_cents: number } | null>(null);
  const [sale, setSale] = useState<Sale | null | undefined>(undefined);
  const [link, setLink] = useState<Link | null>(null);
  const [kind, setKind] = useState<'plan' | 'outright'>('plan');
  const [fee, setFee] = useState('');
  const [design, setDesign] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const n = await api<{ guidance: { min_cents: number; max_cents: number } }>('/numbers');
        setBand(n.guidance);
        const builds = await allRows<{ lead_id: number; state: string; preview_url: string | null }>('/builds');
        setPreview(builds.find((b) => b.lead_id === leadId && b.state === 'ready' && b.preview_url)?.preview_url ?? null);
        const s = (await allRows<Sale>('/sales')).filter((x) => x.lead_id === leadId && (x.state === 'pending' || x.state === 'paid'));
        setSale(s[0] ?? null);
      } catch (e) { setErr(closeErr(e)); setSale(null); }
    })();
  }, [leadId]);

  /* Live state: while a sale is pending, read it every 5 seconds until it is paid. */
  useEffect(() => {
    if (!sale || sale.state !== 'pending') return;
    timer.current = setInterval(async () => {
      try { const j = await api<{ sale: Sale }>(`/sales/${sale.id}`); if (j.sale.state !== sale.state || j.sale.owner_confirmed_at !== sale.owner_confirmed_at) setSale(j.sale); } catch { /* the next tick tries again */ }
    }, 5000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [sale]);

  const cents = Math.round(Number(fee) * 100);
  const warning = bandWarning(cents, band);
  const make = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!Number.isFinite(cents) || cents < 100) { setErr(K.errors['bad-fee']); return; }
    if (!design) { setErr(K.errors['design-first']); return; }
    setBusy(true);
    try {
      const j = await api<{ sale: Sale; pay_url: string; link_expires_at: string }>('/sales', { body: { lead_id: leadId, kind, fee_cents: cents, design } });
      setSale({ ...j.sale, lead_id: leadId, owner_confirmed_at: null });
      setLink({ url: j.pay_url, until: j.link_expires_at });
    } catch (x) { setErr(closeErr(x)); }
    setBusy(false);
  };
  const reissue = async () => {
    if (!sale) return;
    setErr(null); setBusy(true);
    try { const j = await api<{ pay_url: string; link_expires_at: string }>(`/sales/${sale.id}/link`, { method: 'POST' }); setLink({ url: j.pay_url, until: j.link_expires_at }); }
    catch (x) { setErr(closeErr(x)); }
    setBusy(false);
  };
  const confirm = async () => {
    if (!sale) return;
    setErr(null);
    try { const j = await api<{ owner_confirmed_at: string }>(`/sales/${sale.id}/confirm-owner`, { method: 'POST' }); setSale({ ...sale, owner_confirmed_at: j.owner_confirmed_at }); }
    catch (x) { setErr(closeErr(x)); }
  };
  const copy = async () => { if (!link) return; try { await navigator.clipboard.writeText(link.url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the link is on screen to copy by hand */ } };
  const share = async () => { if (link && navigator.share) { try { await navigator.share({ url: link.url }); } catch { /* cancelled */ } } };

  return (
    <section className="flex flex-col gap-5">
      <a href={`/webdesign/rep/lead/?id=${leadId}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4">{W.app.back}</a>
      <h1 className="text-2xl font-bold text-ink">{K.title}</h1>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {sale === undefined && !err ? <p role="status">{W.app.loading}</p> : null}

      {sale === null ? (
        <form onSubmit={make} className="flex flex-col gap-4" data-testid="close-form">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold text-ink">{K.kind_label}</legend>
            {(['plan', 'outright'] as const).map((k) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-lg border-2 p-3 ${kind === k ? 'border-ink bg-surface' : 'border-[#C9C2B6] bg-white'}`}>
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="mt-1 h-5 w-5 shrink-0 accent-[#1E2E3D]" data-testid={`kind-${k}`} />
                <span><span className="block font-bold text-ink">{k === 'plan' ? K.plan_label : K.outright_label}</span><span className="block text-[15px]">{k === 'plan' ? K.plan_desc : K.outright_desc}</span></span>
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-col gap-2" aria-describedby="design-help">
            <legend className="mb-1 font-semibold text-ink">{K.design_label}</legend>
            <p id="design-help" className="text-[15px]">{K.design_help}</p>
            {[1, 2, 3].map((n) => (
              <div key={n} className={`flex items-center justify-between gap-3 rounded-lg border-2 p-3 ${design === n ? 'border-ink bg-surface' : 'border-[#C9C2B6] bg-white'}`}>
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-3">
                  <input type="radio" name="design" value={n} checked={design === n} onChange={() => setDesign(n)} className="h-5 w-5 shrink-0 accent-[#1E2E3D]" data-testid={`design-${n}`} />
                  <span className="font-bold text-ink">{fill(K.design_option, { n: String(n) })}</span>
                </label>
                {preview ? <a href={`${preview.replace(/\/$/, '')}${n === 1 ? '/' : `/v${n}/`}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4" data-testid={`design-see-${n}`}>{K.design_see}</a> : null}
              </div>
            ))}
          </fieldset>
          <Field id="fee" label={K.fee_label} help={K.fee_help}>
            <input id="fee" type="number" inputMode="decimal" min="1" step="0.01" required aria-describedby="fee-help" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} data-testid="fee" />
          </Field>
          {warning ? <Notice>{warning}</Notice> : null}
          <Btn type="submit" disabled={busy} data-testid="make-link">{busy ? K.submitting : K.submit}</Btn>
        </form>
      ) : null}

      {sale ? (
        <>
          {sale.state === 'paid' ? (
            <div className="flex flex-col gap-1 rounded-lg border-l-4 border-[#2F6B3A] bg-[#EAF4EC] p-4" role="status" data-testid="paid">
              <p className="text-xl font-bold text-[#1F4A27]">{nm(K.paid_title)}</p>
              <p className="text-[#1F4A27]">{K.paid_body}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3" data-testid="pay">
              {link ? (
                <>
                  <p>{K.hand_over}</p>
                  <Qr url={link.url} />
                  <Field id="paylink" label={K.link_label}>
                    <input id="paylink" readOnly value={link.url} className={`${inputCls} text-sm`} onFocus={(e) => e.target.select()} data-testid="pay-url" />
                  </Field>
                  <div className="grid grid-cols-3 gap-2">
                    <Btn type="button" kind="secondary" onClick={copy}>{copied ? K.copied : K.copy}</Btn>
                    <a href={`sms:?&body=${encodeURIComponent(link.url)}`} className="inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 border-ink bg-white px-2 font-semibold text-ink">{K.text_link}</a>
                    <Btn type="button" kind="secondary" onClick={share}>{K.share}</Btn>
                  </div>
                  <p className="text-[15px] text-muted">{fill(K.link_until, { date: date(link.until) })}</p>
                </>
              ) : <p>{K.already_sale}</p>}
              <Btn type="button" kind={link ? 'quiet' : 'primary'} onClick={reissue} disabled={busy} data-testid="reissue">{K.reissue}</Btn>
              <p role="status" aria-live="polite" className="font-semibold text-ink" data-testid="waiting">{K.waiting}</p>
            </div>
          )}
          <section className={`flex flex-col gap-2 ${TINT.sage}`} data-w550-section="sage" data-testid="confirm-box">
            <h2 className="text-xl font-bold text-ink">{K.confirm_title}</h2>
            {sale.owner_confirmed_at ? <p className="font-semibold text-[#1F4A27]" data-testid="confirmed">{fill(K.confirmed, { date: date(sale.owner_confirmed_at) })}</p> : (
              <>
                <p>{K.confirm_body}</p>
                <Btn type="button" onClick={confirm} data-testid="confirm-owner">{K.confirm_button}</Btn>
              </>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}

export default function CloseClient() {
  return <Portal tab="leads">{() => <Close />}</Portal>;
}
