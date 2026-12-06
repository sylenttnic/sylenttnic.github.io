'use client';

// Territories (W530; PLAN section 2, row 135 (10)): areas Nic draws, assigned to contractors, each with the
// no-automatic-builds switch the pipeline's gate reads after the daily export (scripts/reps-export.mjs). Drawing has no
// map tiles (no tile vendor, no cost, the same choice as the contractor's sweep plot): taps on a plain plot with north up
// that shows the existing areas and the leads as dots, a square around a typed point, or a pasted GeoJSON polygon.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Shell, { Btn, Card, Failed, Field, H1, H2, Loading, Notice, inputCls } from '../Shell';
import { api, A, errorWords, fill, type Person } from '../lib';

const T = A.territories;
type LngLat = [number, number];
type Area = { id: number; name: string; no_auto_builds: boolean; polygon: { type: 'Polygon'; coordinates: LngLat[][] }; members: { id: number; name: string | null; email: string }[] };
type Lead = { id: number; name: string; lat: number | null; lng: number | null };
const ERR = { 'bad-polygon': T.error_bad_polygon, 'polygon-not-closed': T.error_not_closed, 'polygon-too-big': T.error_too_big, 'bad-name': T.error_bad_name, 'members-not-contractors': T.error_members, 'bad-members': T.error_members };
const W = 640, H = 420;

function Plot({ areas, leads, points, onAdd }: { areas: Area[]; leads: Lead[]; points: LngLat[]; onAdd: (p: LngLat) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const box = useMemo(() => {
    const all: LngLat[] = [...points, ...areas.flatMap((a) => a.polygon.coordinates[0]), ...leads.filter((l) => l.lat != null && l.lng != null).map((l) => [l.lng!, l.lat!] as LngLat)];
    if (!all.length) all.push([-111.9738, 41.223]);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = Math.cos(((y0 + y1) / 2) * Math.PI / 180) || 1;
    let w = Math.max((x1 - x0) * k, 0.02), h = Math.max(y1 - y0, 0.02);
    if (w / h > W / H) h = (w * H) / W; else w = (h * W) / H;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return { k, cx, cy, w: w * 1.3, h: h * 1.3 };
  }, [areas, leads, points.length === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const toXY = ([lng, lat]: LngLat) => [W / 2 + ((lng - box.cx) * box.k / box.w) * W, H / 2 - ((lat - box.cy) / box.h) * H];
  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    onAdd([Math.round((box.cx + ((x - W / 2) / W) * box.w / box.k) * 1e6) / 1e6, Math.round((box.cy - ((y - H / 2) / H) * box.h) * 1e6) / 1e6]);
  };
  const path = (pts: LngLat[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${toXY(p).map((v) => v.toFixed(1)).join(',')}`).join(' ');
  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.plot_label} onClick={click} data-testid="plot"
      className="w-full cursor-crosshair touch-manipulation rounded-lg border border-border bg-[#F4F1EA]">
      {areas.map((a) => <path key={a.id} d={path(a.polygon.coordinates[0]) + ' Z'} fill={a.no_auto_builds ? '#A53C2633' : '#1E2E3D22'} stroke="#1E2E3D" strokeWidth={1.5} />)}
      {leads.filter((l) => l.lat != null && l.lng != null).map((l) => { const [x, y] = toXY([l.lng!, l.lat!]); return <circle key={l.id} cx={x} cy={y} r={3.5} fill="#56636f" />; })}
      {points.length ? <path d={path(points)} fill="none" stroke="#C2410C" strokeWidth={2.5} strokeDasharray="6 4" /> : null}
      {points.map((p, i) => { const [x, y] = toXY(p); return <circle key={i} cx={x} cy={y} r={5} fill="#C2410C" />; })}
      <text x={W - 14} y={22} textAnchor="end" fontSize="14" fill="#1E2E3D">N ↑</text>
    </svg>
  );
}

function Editor({ area, people, areas, leads, done }: { area: Area | null; people: Person[]; areas: Area[]; leads: Lead[]; done: (m: string) => void }) {
  const [name, setName] = useState(area?.name || '');
  const [nab, setNab] = useState(area?.no_auto_builds ?? true);
  const [members, setMembers] = useState<number[]>(area?.members.map((m) => m.id) || []);
  const [points, setPoints] = useState<LngLat[]>(area ? area.polygon.coordinates[0].slice(0, -1) : []);
  const [sq, setSq] = useState({ lat: '', lng: '', km: '2' });
  const [paste, setPaste] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const square = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const lat = Number(sq.lat), lng = Number(sq.lng), km = Number(sq.km);
    if (![lat, lng, km].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || km <= 0) { setErr(T.error_bad_polygon); return; }
    const dLat = km / 2 / 111.32, dLng = km / 2 / (111.32 * Math.cos(lat * Math.PI / 180));
    setPoints([[lng - dLng, lat - dLat], [lng + dLng, lat - dLat], [lng + dLng, lat + dLat], [lng - dLng, lat + dLat]].map(([a, b]) => [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6]));
  };
  const usePaste = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    try {
      let g = JSON.parse(paste); if (g.type === 'FeatureCollection') g = g.features?.[0]; if (g.type === 'Feature') g = g.geometry;
      if (g?.type !== 'Polygon') throw new Error();
      const ring: LngLat[] = g.coordinates[0].map((p: number[]) => [Number(p[0]), Number(p[1])]);
      const [a, z] = [ring[0], ring[ring.length - 1]];
      setPoints(a[0] === z[0] && a[1] === z[1] ? ring.slice(0, -1) : ring);
    } catch { setErr(T.error_bad_polygon); }
  };
  const save = async () => {
    setErr(null);
    if (!name.trim()) { setErr(T.error_bad_name); return; }
    if (points.length < 3) { setErr(T.error_few_points); return; }
    setBusy(true);
    const polygon = { type: 'Polygon', coordinates: [[...points, points[0]]] };
    try {
      await api(area ? `/admin/territories/${area.id}` : '/admin/territories', { body: { name: name.trim(), polygon, no_auto_builds: nab, member_ids: members } });
      done(A.app.saved);
    } catch (x) { setErr(errorWords(x, ERR)); }
    setBusy(false);
  };
  const contractors = people.filter((p) => p.role === 'contractor');
  return (
    <Card className="flex flex-col gap-4" data-testid="editor">
      <H2>{area ? area.name : T.new}</H2>
      <Field id="t-name" label={T.name_label}><input id="t-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
      <fieldset className="flex flex-col gap-1"><legend className="font-semibold text-ink">{T.members_label}</legend>
        {contractors.map((p) => (
          <label key={p.id} className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={members.includes(p.id)} onChange={(e) => setMembers((m) => (e.target.checked ? [...m, p.id] : m.filter((x) => x !== p.id)))} />{p.name || p.email}</label>
        ))}
      </fieldset>
      <label className="flex min-h-[44px] items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={nab} onChange={(e) => setNab(e.target.checked)} data-testid="t-switch" /><span><span className="font-semibold text-ink">{T.switch_label}</span><br /><span className="text-[15px] text-muted">{T.switch_help}</span></span></label>
      <div className="flex flex-col gap-2">
        <h3 className="font-bold text-ink">{T.draw_title}</h3>
        <p className="text-[15px] text-muted">{T.draw_help}</p>
        <Plot areas={areas.filter((a) => a.id !== area?.id)} leads={leads} points={points} onAdd={(p) => setPoints((x) => [...x, p])} />
        <div className="flex flex-wrap items-center gap-2"><span data-testid="t-points">{fill(T.points, { n: points.length })}</span>
          <Btn kind="secondary" onClick={() => setPoints((x) => x.slice(0, -1))} disabled={!points.length}>{T.undo_point}</Btn>
          <Btn kind="secondary" onClick={() => setPoints([])} disabled={!points.length}>{T.clear_points}</Btn></div>
      </div>
      <details><summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-ink">{T.square_title}</summary>
        <form onSubmit={square} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <Field id="t-lat" label={T.lat_label}><input id="t-lat" inputMode="decimal" value={sq.lat} onChange={(e) => setSq({ ...sq, lat: e.target.value })} className={inputCls} /></Field>
          <Field id="t-lng" label={T.lng_label}><input id="t-lng" inputMode="decimal" value={sq.lng} onChange={(e) => setSq({ ...sq, lng: e.target.value })} className={inputCls} /></Field>
          <Field id="t-km" label={T.size_label}><input id="t-km" inputMode="decimal" value={sq.km} onChange={(e) => setSq({ ...sq, km: e.target.value })} className={inputCls} /></Field>
          <Btn type="submit" kind="secondary" data-testid="t-square">{T.square_submit}</Btn>
        </form>
      </details>
      <details><summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-ink">{T.paste_title}</summary>
        <form onSubmit={usePaste} className="flex flex-col gap-2">
          <Field id="t-geo" label={T.paste_label}><textarea id="t-geo" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} className={`${inputCls} py-2 font-mono text-sm`} /></Field>
          <Btn type="submit" kind="secondary" className="self-start">{T.paste_submit}</Btn>
        </form>
      </details>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <div className="flex gap-2"><Btn onClick={save} disabled={busy} data-testid="t-save">{busy ? A.app.saving : T.save}</Btn><Btn kind="secondary" onClick={() => done('')}>{A.app.cancel}</Btn></div>
      <p className="text-[15px] text-muted">{T.export_note}</p>
    </Card>
  );
}

function Territories() {
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<Area | null | 'new'>(null);
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    setErr(null);
    try {
      setAreas((await api<{ territories: Area[] }>('/admin/territories')).territories);
      setPeople((await api<{ users: Person[] }>('/admin/users')).users);
      setLeads((await api<{ rows: Lead[] }>('/admin/leads?limit=100')).rows);
    } catch (e) { setErr(errorWords(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const del = async (a: Area) => {
    if (!window.confirm(fill(T.delete_confirm, { name: a.name }))) return;
    try { await api(`/admin/territories/${a.id}/delete`, { method: 'POST' }); setMsg(T.deleted); load(); } catch (x) { setErr(errorWords(x)); }
  };
  return (
    <section className="flex flex-col gap-4">
      <H1>{T.title}</H1>
      <p>{T.intro}</p>
      {msg ? <Notice tone="good">{msg}</Notice> : null}
      {err ? <Failed err={err} retry={load} /> : null}
      {!areas && !err ? <Loading /> : null}
      {areas && !editing ? <Btn className="self-start" onClick={() => { setMsg(''); setEditing('new'); }} data-testid="t-new">{T.new}</Btn> : null}
      {areas && editing ? <Editor key={editing === 'new' ? 'new' : editing.id} area={editing === 'new' ? null : editing} people={people} areas={areas} leads={leads} done={(m) => { setEditing(null); setMsg(m); load(); }} /> : null}
      {areas && !areas.length ? <p>{T.empty}</p> : null}
      <ul className="flex flex-col gap-3">
        {(areas || []).map((a) => (
          <li key={a.id}><Card className="flex flex-col gap-2" data-testid={`area-${a.id}`}>
            <p className="font-bold text-ink">{a.name}</p>
            <p className="text-[15px]">{T.switch_label}: <strong>{a.no_auto_builds ? T.switch_on : T.switch_off}</strong></p>
            <p className="text-[15px]">{T.members_label}: {a.members.length ? a.members.map((m) => m.name || m.email).join(', ') : A.app.none}</p>
            <p className="text-[15px] text-muted">{fill(T.points, { n: a.polygon.coordinates[0].length - 1 })}</p>
            <div className="flex gap-2"><Btn kind="secondary" onClick={() => { setMsg(''); setEditing(a); }}>{T.edit}</Btn><Btn kind="secondary" onClick={() => del(a)}>{T.delete}</Btn></div>
          </Card></li>
        ))}
      </ul>
    </section>
  );
}

export default function TerritoriesClient() { return <Shell page="territories">{() => <Territories />}</Shell>; }
