// W300 (rows 118, 58 (d); runs/client-launch/PLAN.md 9b step 7 in sylentt-smb-site-generation): Undo on the owner's latest
// live change. The Worker (POST /change/undo, worker-clients/src/undo.js) decides; this file only says which row offers it
// and what each answer reads as. Offline-tested by scripts/account-undo-test.mjs.
export type UndoKey = 'asked' | 'not_latest' | 'not_live' | 'ended' | 'nothing' | 'failed';
export type UndoOutcome = { kind: 'signed-out' } | { kind: 'done'; key: UndoKey };

/* only the newest request, and only while it is live (`done`); never where the account read says undo is false (W469: a
   live-mode client, until the live undo leg exists; the Worker refuses it there too) */
export function undoOffered(requests: { n: number; state: string | null }[], n: number, undo?: boolean): boolean {
  if (undo === false || !requests.length) return false;
  // W303: a quoted request changed nothing on the site, so it is not the latest change (the Worker reads it the same way)
  const made = requests.filter((r) => r.state !== 'quoted' && r.state !== 'over-limit');
  if (!made.length) return false;
  const newest = made.reduce((a, b) => (b.n > a.n ? b : a));
  return newest.n === n && newest.state === 'done';
}

export function undoOutcome(status: number, body: unknown): UndoOutcome {
  const b = (body ?? {}) as { ok?: unknown; reason?: unknown };
  if (status === 401) return { kind: 'signed-out' };
  if (status === 200 && b.ok === true) return { kind: 'done', key: 'asked' };
  if (b.reason === 'not-latest') return { kind: 'done', key: 'not_latest' };
  if (b.reason === 'not-live') return { kind: 'done', key: 'not_live' };
  if (b.reason === 'ended') return { kind: 'done', key: 'ended' };
  if (b.reason === 'no-change' || b.reason === 'which-change') return { kind: 'done', key: 'nothing' };
  return { kind: 'done', key: 'failed' };
}
