'use client';

// The admin pages' client side (W530). The same reps Worker and session cookie as the contractor portal (../rep/lib.ts);
// the Worker answers /admin/* to the admin role only (403 to a contractor), so these pages hold no secret and no data.
import { WORDS } from './words';
export { api, ApiError, useMe, fill, date, datetime, dollars, type Me } from '../rep/lib';
import { ApiError } from '../rep/lib';

export const A = WORDS;

export function errorWords(e: unknown, table: Record<string, string> = {}): string {
  const code = e instanceof ApiError ? e.code : 'internal';
  if (code === 'network') return A.app.error_network;
  if (table[code]) return table[code];
  const head = code.split(':')[0];
  if (table[head]) return table[head];
  if (/^stripe-/.test(code) && table.stripe) return table.stripe;
  return A.app.error_generic;
}

export const pct = (rate: number) => `${(Math.round(rate * 10000) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
export type Person = { id: number; email: string; name: string | null; first_name?: string | null; role: string; status: string; created_at: string };
export const who = (p: { name?: string | null; email?: string | null } | undefined | null) => (p ? p.name || p.email || '' : '');
