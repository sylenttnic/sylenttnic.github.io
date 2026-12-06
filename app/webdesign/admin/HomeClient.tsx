'use client';

// The admin home (W530): four tiles, each a link to its page; each tile reads its own route, so one failing read
// leaves the others shown.
import { useEffect, useState } from 'react';
import Shell, { H1, href } from './Shell';
import { api, A, dollars, fill } from './lib';

type Tile = { label: string; value: string | null; to: Parameters<typeof href>[0]; id: string; sub?: string };

function Home({ email }: { email: string }) {
  const [v, setV] = useState<Record<string, string | null>>({});
  const [cap, setCap] = useState('');
  useEffect(() => {
    const put = (k: string, x: string) => setV((o) => ({ ...o, [k]: x }));
    api<{ users: { role: string; status: string }[] }>('/admin/users').then((j) => put('contractors', String(j.users.filter((u) => u.role === 'contractor' && u.status === 'active').length))).catch(() => put('contractors', '?'));
    api<{ contractors: { totals: { owed_cents: number } }[] }>('/admin/ledger').then((j) => put('owed', dollars(j.contractors.reduce((a, c) => a + c.totals.owed_cents, 0)))).catch(() => put('owed', '?'));
    api<{ total_cents: number; cap_cents: number }>('/admin/spend').then((j) => { put('spend', dollars(j.total_cents)); setCap(dollars(j.cap_cents)); }).catch(() => put('spend', '?'));
    api<{ dead: number }>('/admin/hubspot').then((j) => put('dead', String(j.dead ?? 0))).catch(() => put('dead', '?'));
  }, []);
  const tiles: Tile[] = [
    { label: A.home.tile_contractors, value: v.contractors ?? null, to: 'contractors', id: 't-contractors' },
    { label: A.home.tile_owed, value: v.owed ?? null, to: 'payouts', id: 't-owed' },
    { label: fill(A.home.tile_spend, { cap }), value: v.spend ?? null, to: 'spend', id: 't-spend' },
    { label: A.home.tile_dead, value: v.dead ?? null, to: 'hubspot', id: 't-dead' },
  ];
  return (
    <section className="flex flex-col gap-4">
      <H1>{A.home.title}</H1>
      <p className="text-muted" data-testid="signed-in-as">{fill(A.home.signed_in_as, { email })}</p>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.id}><a href={href(t.to)} className="flex min-h-[96px] flex-col justify-between rounded-lg border border-border bg-white p-3 hover:border-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/60">
            <span className="text-[15px] text-muted">{t.label}</span>
            <span className="text-2xl font-bold text-ink" data-testid={t.id}>{t.value ?? A.app.loading}</span>
          </a></li>
        ))}
      </ul>
    </section>
  );
}

export default function HomeClient() {
  return <Shell page="home">{(me) => <Home email={me.email} />}</Shell>;
}
