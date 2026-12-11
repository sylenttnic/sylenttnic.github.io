'use client';

// My numbers (PLAN section 1, step 8): his own rows only (GET /numbers, GET /follow-ups), all time.
// W549 (Nic's words in W549): each non-zero figure counts up from zero on load and pops when it lands; a zero shows
// plainly with the copywriter's encouraging line; the first visit after a new paid sale plays a short fireworks show
// naming it, once (GET /celebrations lists his own paid sales not yet shown; POST /celebrations/seen marks them on the
// Worker, so another device does not replay it; a refunded sale is never listed). Under prefers-reduced-motion the
// figures are final at once and the celebration is a still burst. The fireworks module loads only when there is one.
import { useEffect, useRef, useState } from 'react';
import Portal, { Btn, Notice, TINT } from '../Portal';
import { api, datetime, dollars, errorWords, fill, useNamed, W } from '../lib';

const N = W.numbers;
type Nums = { contacts: number; previews: number; sales_paid: number; fees_cents: number; commission: Record<'held' | 'payable' | 'paid', { cents: number; n: number }> };
type Due = { id: number; lead_id: number; body: string | null; due_at: string; name: string };
type Cel = { id: number; business: string; kind: string; fee_cents: number; paid_at: string };

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const COUNT_MS = 1100;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/* The figure, counting from zero to `value` (money in whole dollars while it counts, exact when it lands). The visible
   digits are aria-hidden; the final value is always in the DOM for a screen reader and for the tests (data-testid). */
function Figure({ value, money, id, big }: { value: number; money?: boolean; id: string; big?: boolean }) {
  const [shown, setShown] = useState(value === 0 || reducedMotion() ? value : 0);
  const [done, setDone] = useState(value === 0 || reducedMotion());
  useEffect(() => {
    if (value === 0 || reducedMotion()) { setShown(value); setDone(true); return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / COUNT_MS);
      setShown(k < 1 ? (money ? Math.round((value * ease(k)) / 100) * 100 : Math.round(value * ease(k))) : value);
      if (k < 1) raf = requestAnimationFrame(step); else setDone(true);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, money]);
  const fmt = (v: number) => (money ? dollars(v) : v.toLocaleString('en-US'));
  const live = value !== 0;
  return (
    <>
      <span aria-hidden="true" data-testid={`${id}-shown`} data-done={done ? '1' : '0'}
        className={`rep-fig tabular-nums ${big ? 'text-4xl' : 'text-2xl'} font-extrabold ${live ? 'text-primary-hover' : 'text-ink'} ${live && done ? 'rep-pop' : ''}`}>{fmt(shown)}</span>
      <span className="sr-only" data-testid={id}>{fmt(value)}</span>
    </>
  );
}

function Burst() {
  /* The still celebration (reduced motion): a drawn starburst, nothing moves. */
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className="h-14 w-14 shrink-0" data-testid="burst">
      {rays.map((a, i) => <line key={a} x1="32" y1="32" x2={32 + 28 * Math.cos((a * Math.PI) / 180)} y2={32 + 28 * Math.sin((a * Math.PI) / 180)} stroke={i % 2 ? '#E8A33D' : '#C84B31'} strokeWidth="4" strokeLinecap="round" />)}
      <circle cx="32" cy="32" r="9" fill="#2F6B3A" />
    </svg>
  );
}

function Celebration({ sales, onClose }: { sales: Cel[]; onClose: () => void }) {
  const still = reducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(!still);
  useEffect(() => {
    if (still || !canvas.current) return;
    let live = true;
    import('./fireworks').then(({ fireworks }) => (live && canvas.current ? fireworks(canvas.current) : undefined)).finally(() => { if (live) setPlaying(false); });
    return () => { live = false; };
  }, [still]);
  const names = sales.map((s) => s.business);
  const body = sales.length === 1 ? fill(N.celebrate_one, { business: names[0] }) : fill(N.celebrate_many, { count: sales.length, businesses: names.join(', ') });
  return (
    <>
      {playing ? <canvas ref={canvas} aria-hidden="true" data-testid="fireworks" className="pointer-events-none fixed inset-0 z-50 h-full w-full" /> : null}
      <section role="status" aria-label={N.celebrate_label} data-testid="celebration" data-mode={still ? 'still' : 'fireworks'} data-sales={sales.map((s) => s.id).join(',')}
        className="rep-cel flex flex-col gap-3 rounded-xl border-2 border-primary bg-white p-4 shadow-lg">
        <div className="flex items-center gap-3">
          {still ? <Burst /> : null}
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-extrabold text-ink">{N.celebrate_title}</h2>
            <p className="text-[15px] text-ink">{body}</p>
          </div>
        </div>
        <Btn onClick={onClose} data-testid="celebrate-close">{N.celebrate_close}</Btn>
      </section>
    </>
  );
}

function Numbers() {
  const nm = useNamed();
  const [n, setN] = useState<Nums | null>(null);
  const [due, setDue] = useState<Due[]>([]);
  const [cel, setCel] = useState<Cel[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = async () => {
    setErr(null);
    try { setN((await api<{ numbers: Nums }>('/numbers')).numbers); setDue((await api<{ rows: Due[] }>('/follow-ups')).rows); }
    catch (e) { setErr(errorWords(e)); return; }
    try {
      const { sales } = await api<{ sales: Cel[] }>('/celebrations');
      if (sales.length) {
        setCel(sales);
        /* Marked the moment it is shown, so a second visit or another device does not replay it. A failed mark only means
           it may show once more; it never blocks the page. */
        api('/celebrations/seen', { body: { sale_ids: sales.map((s) => s.id) } }).catch(() => {});
      }
    } catch { /* the celebration is a nicety; the numbers stand without it */ }
  };
  useEffect(() => { load(); }, []);
  const tile = (label: string, value: number, id: string, money = false) => (
    <div className={`flex flex-col gap-1 rounded-xl border bg-white p-3 ${value ? 'border-primary/50 shadow-sm' : 'border-border'}`}>
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd><Figure value={value} money={money} id={id} big /></dd>
    </div>
  );
  const nothing = n && !n.contacts && !n.previews && !n.sales_paid && !n.fees_cents;
  const noCommission = n && !n.commission.held.cents && !n.commission.payable.cents && !n.commission.paid.cents;
  return (
    <section className="flex flex-col gap-5" data-w549="1">
      <style>{`@keyframes rep-pop{0%{transform:scale(1)}40%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes rep-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.rep-fig{display:inline-block;transform-origin:left center}
.rep-pop{animation:rep-pop .45s ease-out}
.rep-cel{animation:rep-in .3s ease-out}
@media (prefers-reduced-motion: reduce){.rep-pop,.rep-cel{animation:none}}`}</style>
      <h1 className="text-2xl font-bold text-ink">{N.title}</h1>
      <p>{nm(N.intro)}</p>
      {err ? (<div className="flex flex-col gap-2"><Notice tone="error">{err}</Notice><Btn onClick={load}>{W.app.retry}</Btn></div>) : null}
      {!n && !err ? <p role="status">{W.app.loading}</p> : null}
      {cel.length ? <Celebration sales={cel} onClose={() => setCel([])} /> : null}
      {n ? (
        <>
          <p className="text-[15px] text-muted">{N.period}</p>
          {nothing ? (
            <div className="flex flex-col gap-2" data-testid="n-empty">
              <Notice>{N.empty_all}</Notice>
              <a href="/webdesign/rep/sweep/" className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-ink px-4 font-semibold text-white">{W.app.nav.sweep}</a>
            </div>
          ) : !n.sales_paid ? <div data-testid="n-empty-sales"><Notice>{N.empty_sales}</Notice></div> : null}
          <dl className="grid grid-cols-2 gap-2">
            {tile(N.contacts, n.contacts, 'n-contacts')}
            {tile(N.previews, n.previews, 'n-previews')}
            {tile(N.sales, n.sales_paid, 'n-sales')}
            {tile(N.fees, n.fees_cents, 'n-fees', true)}
          </dl>
          <section className={`flex flex-col gap-2 ${TINT.sage}`} data-w550-section="sage">
            <h2 className="text-xl font-bold text-ink">{N.commission_title}</h2>
            {noCommission ? <p className="text-[15px] text-muted" data-testid="n-empty-commission">{N.empty_commission}</p> : null}
            <dl className="flex flex-col gap-2">
              {(['held', 'payable', 'paid'] as const).map((k) => (
                <div key={k} className={`grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl border bg-white p-3 ${n.commission[k].cents ? 'border-primary/50 shadow-sm' : 'border-border'}`}>
                  <dt className="font-semibold text-ink">{N[k]}</dt>
                  <dd className="row-span-2"><Figure value={n.commission[k].cents} money id={`n-${k}`} /></dd>
                  <dd className="text-sm text-muted">{N[`${k}_help`]}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className={`flex flex-col gap-2 ${TINT.clay}`} data-w550-section="clay">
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
