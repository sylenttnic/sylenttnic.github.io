'use client';

// Sweep (PLAN section 1, steps 2 and 3): the phone's location once, a radius, one POST /sweep, the ranked results as a
// list or a plot. The location goes only into that request (never stored here; the Worker keeps the point only as the
// cache cell). The plot is drawn here from distance and bearing: no map tiles, so no third party learns where he stands.
import { useState } from 'react';
import Portal, { Btn, Notice, Field, inputCls } from '../Portal';
import { api, distBearing, directionsUrl, errorWords, fill, meters, useNamed, W, ApiError } from '../lib';

type Lead = { id: number; name: string; address: string | null; phone: string | null; website: string | null; rating: number | null; reviews: number | null;
  lat: number | null; lng: number | null; ease_score: number | null; reasons: string[]; history: string | null; blocked: string | null; claim: 'yours' | 'taken' | null; claimable: boolean };
type Point = { lat: number; lng: number };
const RADII = ['250', '500', '800', '1000', '2000'] as const;
/* W544: the picker opens on the lowest distance (the reps Worker's own default, SWEEP_RADIUS_DEFAULT_M); up to 2 km can still be picked. */
const DEFAULT_RADIUS = RADII[0];
const S = W.sweep;

function easeTone(s: number | null) { return s == null ? '#8a939b' : s >= 70 ? '#2F6B3A' : s >= 40 ? '#9A6A00' : '#6B635A'; }

function Plot({ from, radius, leads }: { from: Point; radius: number; leads: Lead[] }) {
  const R = 150, C = 160;
  const pts = leads.filter((l) => l.lat != null && l.lng != null).map((l) => {
    const { d, bearing } = distBearing(from, { lat: l.lat as number, lng: l.lng as number });
    const r = Math.min(1, d / radius) * R;
    return { l, x: C + r * Math.sin(bearing), y: C - r * Math.cos(bearing) };
  });
  return (
    <figure className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 320 320" role="img" aria-labelledby="plot-title" className="w-full max-w-[320px] rounded-lg border border-border bg-white" data-testid="sweep-map">
        <title id="plot-title">{S.map_label}</title>
        {[0.5, 1].map((f) => (
          <g key={f}>
            <circle cx={C} cy={C} r={R * f} fill="none" stroke="#C9C2B6" strokeDasharray="4 4" />
            <text x={C + 4} y={C - R * f + 14} fontSize="12" fill="#4a4f55">{fill(S.map_ring, { d: meters(radius * f) })}</text>
          </g>
        ))}
        {pts.map(({ l, x, y }) => (
          <a key={l.id} href={`#lead-${l.id}`} aria-label={l.name}>
            <circle cx={x} cy={y} r={12} fill={easeTone(l.ease_score)} stroke="#fff" strokeWidth="2" />
            <text x={x} y={y + 3.5} fontSize="9.5" fontWeight="700" textAnchor="middle" fill="#fff" aria-hidden="true">{l.ease_score ?? ''}</text>
          </a>
        ))}
        {/* drawn last, so a business at his own spot never hides where he is */}
        <circle cx={C} cy={C} r={7} fill="#C84B31" stroke="#fff" strokeWidth="2" />
        <text x={C + 11} y={C - 9} fontSize="13" fontWeight="700" fill="#1E2E3D" stroke="#fff" strokeWidth="3" paintOrder="stroke">{S.map_you}</text>
      </svg>
    </figure>
  );
}

function Card({ l, from, onClaim }: { l: Lead; from: Point; onClaim: (id: number) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const d = l.lat != null && l.lng != null ? distBearing(from, { lat: l.lat, lng: l.lng }).d : null;
  const claim = async () => { setBusy(true); setErr(null); try { await onClaim(l.id); } catch (e) { setErr(errorWords(e, { taken: S.error_taken, blocked: S.blocked.other })); } setBusy(false); };
  const blockedWords = l.blocked ? (S.blocked as Record<string, string>)[l.blocked] ?? S.blocked.other : null;
  return (
    <li id={`lead-${l.id}`} className="flex flex-col gap-2 rounded-lg border border-border bg-white p-4" data-testid="sweep-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-ink">{l.name}</h3>
        <span className="shrink-0 rounded-md px-2 py-1 text-sm font-bold text-white" style={{ background: easeTone(l.ease_score) }}>
          {l.ease_score == null ? S.no_score : fill(S.ease, { score: l.ease_score })}
        </span>
      </div>
      <p className="text-[15px] text-muted">
        {l.rating != null ? fill(S.rating, { rating: l.rating, reviews: l.reviews ?? 0 }) : S.no_rating}
        {d != null ? <> · {fill(S.distance, { d: meters(d) })}</> : null}
      </p>
      {l.reasons.length ? <ul className="list-disc pl-5 text-[15px]">{l.reasons.map((r) => <li key={r}>{r}</li>)}</ul> : null}
      {l.history ? <p className="text-[15px] font-semibold text-ink">{l.history}</p> : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      <div className="flex flex-wrap items-center gap-2">
        {l.claim === 'yours' ? (<><span className="font-semibold text-[#1F4A27]">{S.yours}</span><a className="inline-flex min-h-[48px] items-center rounded-lg bg-ink px-4 font-semibold text-white" href={`/webdesign/rep/lead/?id=${l.id}`}>{S.open}</a><a className="inline-flex min-h-[48px] items-center px-2 font-semibold text-ink underline underline-offset-4" href={`/webdesign/rep/lead/details/?id=${l.id}`}>{W.details.open}</a></>)
          : l.claim === 'taken' ? <span className="font-semibold text-muted">{S.taken}</span>
          : blockedWords ? <span className="font-semibold text-[#7A2C1C]">{blockedWords}</span>
          : <Btn onClick={claim} disabled={busy} data-testid="claim">{busy ? S.claiming : S.claim}</Btn>}
        <a className="inline-flex min-h-[48px] items-center px-2 font-semibold text-ink underline underline-offset-4" href={directionsUrl(l)} target="_blank" rel="noopener noreferrer">{S.directions}</a>
      </div>
    </li>
  );
}

function Sweep() {
  const nm = useNamed();
  const [radius, setRadius] = useState<string>(DEFAULT_RADIUS);
  const [state, setState] = useState<'idle' | 'locating' | 'sweeping' | 'done'>('idle');
  const [err, setErr] = useState<string | null>(null);
  const [from, setFrom] = useState<Point | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [used, setUsed] = useState(Number(DEFAULT_RADIUS));

  const run = () => {
    setErr(null);
    if (!('geolocation' in navigator)) { setErr(S.unavailable); return; }
    setState('locating');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setFrom(p); setState('sweeping');
      try {
        const j = await api<{ leads: Lead[]; radius: number }>('/sweep', { body: { lat: p.lat, lng: p.lng, radius: Number(radius) } });
        setLeads(j.leads); setUsed(j.radius); setState('done');
      } catch (e) {
        setState('idle');
        setErr(e instanceof ApiError && e.code.startsWith('over-cap') ? S.error_over_cap : errorWords(e, { 'sweep-not-configured': S.error_not_configured }));
      }
    }, (ge) => { setState('idle'); setErr(ge.code === ge.PERMISSION_DENIED ? S.denied : S.unavailable); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  };
  const claim = async (id: number) => {
    await api(`/leads/${id}/claim`, { method: 'POST' });
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, claim: 'yours', claimable: false } : l)));
  };
  const rLabel = (S.radius_options as Record<string, string>)[String(used)] ?? meters(used);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-ink">{S.title}</h1>
      <p>{nm(S.intro)}</p>
      <Field id="radius" label={S.radius_label}>
        <select id="radius" value={radius} onChange={(e) => setRadius(e.target.value)} className={inputCls}>
          {RADII.map((r) => <option key={r} value={r}>{S.radius_options[r]}</option>)}
        </select>
      </Field>
      <p className="text-[15px] text-muted">{S.location_why}</p>
      <Btn onClick={run} disabled={state === 'locating' || state === 'sweeping'} data-testid="sweep-go">
        {state === 'locating' ? S.locating : state === 'sweeping' ? S.sweeping : S.button}
      </Btn>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {state === 'done' && from ? (
        <>
          <p role="status" className="font-semibold text-ink" data-testid="sweep-count">
            {leads.length === 0 ? S.none : leads.length === 1 ? fill(S.results_one, { radius: rLabel }) : fill(S.results, { n: leads.length, radius: rLabel })}
          </p>
          {leads.length ? (
            <>
              <p className="text-sm text-muted">{S.ease_help}</p>
              <div role="group" aria-label={S.view_label} className="grid grid-cols-2 gap-2">
                <Btn kind={view === 'list' ? 'primary' : 'secondary'} aria-pressed={view === 'list'} onClick={() => setView('list')}>{S.view_list}</Btn>
                <Btn kind={view === 'map' ? 'primary' : 'secondary'} aria-pressed={view === 'map'} onClick={() => setView('map')} data-testid="view-map">{S.view_map}</Btn>
              </div>
              {view === 'map' ? <Plot from={from} radius={used} leads={leads} /> : null}
              <ul className="flex flex-col gap-3">{leads.map((l) => <Card key={l.id} l={l} from={from} onClaim={claim} />)}</ul>
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export default function SweepClient() {
  return <Portal tab="sweep">{() => <Sweep />}</Portal>;
}
