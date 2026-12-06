'use client';

// The contractor portal's client side (W529, owner-decisions row 135; sylentt-smb-site-generation
// runs/contractor-portal/PLAN.md section 1). Every read and write goes to the reps Worker (reps.sylentt.com) with its
// HttpOnly session cookie (same site as sylentt.com, SameSite=Lax), so these pages hold no token and no data of their
// own; the service worker caches the page shell only (public/webdesign/rep/sw.js), never an answer from the Worker.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { WORDS } from './words';

export const API = 'https://reps.sylentt.com';
export const W = WORDS;

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) { super(code); this.status = status; this.code = code; }
}

export async function api<T = any>(path: string, init: { method?: string; body?: unknown; raw?: Blob; type?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (init.raw) { body = init.raw; headers['content-type'] = init.type || init.raw.type || 'application/octet-stream'; }
  else if (init.body !== undefined) { body = JSON.stringify(init.body); headers['content-type'] = 'application/json'; }
  let r: Response;
  try {
    r = await fetch(API + path, { method: init.method || (body ? 'POST' : 'GET'), credentials: 'include', headers, body, cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'network');
  }
  let j: any = null;
  try { j = await r.json(); } catch { /* the status says it */ }
  if (!r.ok) throw new ApiError(r.status, String(j?.error || `http-${r.status}`));
  return j as T;
}

export type Me = { id: number; email: string; name: string | null; first_name?: string | null; role: string };

/* W547 (Nic's words in W547): his first name in the words he reads. The copywriter places {first_name} only in three shapes,
   so a missing name is left out by one fixed rule and the line still reads well (never "Hi ,"):
     "{first_name}, start here." -> "Start here."   "Nice work, {first_name}." -> "Nice work."   "Hi {first_name}," -> "Hi,"
   The same rule as the reps Worker's src/first-name.js (sylentt-smb-site-generation); scripts/rep-name-test.mjs pins its cases. */
export function withName(s: string, first: string | null | undefined): string {
  const name = String(first ?? '').replace(/\s+/g, ' ').trim();
  if (name) return s.split('{first_name}').join(name);
  return s
    .replace(/(^|[.!?]["')]?\s+|>)\{first_name\},\s*(\S)/gm, (_m, b: string, c: string) => b + c.toUpperCase())
    .replace(/,\s*\{first_name\}/g, '')
    .replace(/[ \t]*\{first_name\}/g, '');
}
export const firstNameOf = (me: Me | null | undefined) => String(me?.first_name || '').trim() || String(me?.name || '').trim().split(/\s+/)[0] || '';
export const MeContext = createContext<Me | null>(null);
/* The signed-in contractor's words with his name: N(W.signin.home_title). Read only inside <Portal>, which provides him. */
export function useNamed() {
  const me = useContext(MeContext);
  return (s: string) => withName(s, firstNameOf(me));
}

/* The session, read once per page: undefined while loading, null when signed out. */
export function useMe() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    api<{ user: Me }>('/me').then((j) => setMe(j.user)).catch((e: ApiError) => { if (e.status === 401 || e.status === 403) setMe(null); else setFailed(true); });
  }, []);
  useEffect(load, [load]);
  return { me, failed, reload: load };
}

export const param = (k: string): string | null => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(k));
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Denver' });
const DATETIME = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Denver' });
export const date = (iso: string | null | undefined) => { const t = Date.parse(iso ?? ''); return Number.isFinite(t) ? DATE.format(new Date(t)) : ''; };
export const datetime = (iso: string | null | undefined) => { const t = Date.parse(iso ?? ''); return Number.isFinite(t) ? DATETIME.format(new Date(t)) : ''; };
export const dollars = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const meters = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km` : `${Math.round(m / 10) * 10} m`);

/* Great-circle distance in meters and the bearing from a to b (radians, 0 = north), for the sweep's plot. */
export function distBearing(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  const y = Math.sin(dLng) * Math.cos(b.lat * rad);
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos(dLng);
  return { d, bearing: Math.atan2(y, x) };
}

export const directionsUrl = (l: { lat?: number | null; lng?: number | null; address?: string | null; name?: string | null }) =>
  l.lat != null && l.lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([l.name, l.address].filter(Boolean).join(', '))}`;

/* A Worker error code as the copywriter's words; `table` holds the page's own, the app's generic ones are the fallback. */
export function errorWords(e: unknown, table: Record<string, string> = {}): string {
  const code = e instanceof ApiError ? e.code : 'internal';
  if (code === 'network') return W.app.error_network;
  if (code === 'signed-out') return W.app.signed_out_again;
  if (table[code]) return table[code];
  const head = code.split(':')[0];
  if (table[head]) return table[head];
  if (/^trigger-/.test(code) && table.trigger) return table.trigger;
  return W.app.error_generic;
}
