'use client';

// HubSpot (W530; PLAN section 2): the outbox's counts and its dead letters (GET /admin/hubspot, W525). Read only.
import { useCallback, useEffect, useState } from 'react';
import Shell, { Card, Failed, H1, H2, Loading } from '../Shell';
import { api, A, datetime, errorWords, fill } from '../lib';

const Hs = A.hubspot;
type Box = { queued: number; done: number; dead: number; dead_rows: { id: number; entity: string; entity_id: number; attempts: number; last_error: string | null; created_at: string }[] };

function Hub() {
  const [b, setB] = useState<Box | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => { setErr(null); try { setB(await api<Box>('/admin/hubspot')); } catch (e) { setErr(errorWords(e)); } }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="flex flex-col gap-4">
      <H1>{Hs.title}</H1>
      <p>{Hs.intro}</p>
      {err ? <Failed err={err} retry={load} /> : null}
      {!b && !err ? <Loading /> : null}
      {b ? (
        <>
          <dl className="grid grid-cols-3 gap-2">
            {([['queued', Hs.queued], ['done', Hs.done], ['dead', Hs.dead]] as const).map(([k, l]) => (
              <div key={k} className="rounded-lg border border-border bg-white p-3"><dt className="text-[15px] text-muted">{l}</dt><dd className="text-2xl font-bold text-ink" data-testid={`hs-${k}`}>{b[k] ?? 0}</dd></div>
            ))}
          </dl>
          <H2>{Hs.dead_title}</H2>
          {b.dead_rows.length ? (
            <ul className="flex flex-col gap-2" data-testid="hs-dead">{b.dead_rows.map((r) => (
              <li key={r.id}><Card><p className="font-semibold text-ink">{fill(Hs.dead_row, { entity: r.entity, id: r.entity_id, n: r.attempts })}</p>
                <p className="text-[15px] text-muted">{datetime(r.created_at)}</p>
                {r.last_error ? <p className="break-words text-[15px]"><span className="font-semibold">{Hs.last_error}:</span> {r.last_error}</p> : null}</Card></li>
            ))}</ul>
          ) : <p>{Hs.dead_empty}</p>}
          <p className="text-[15px] text-muted">{Hs.fix_note}</p>
        </>
      ) : null}
    </section>
  );
}

export default function HubspotClient() { return <Shell page="hubspot">{() => <Hub />}</Shell>; }
