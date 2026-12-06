'use client';

// Settings and the audit log (W530; PLAN section 2 "Settings as data"): GET/POST /admin/settings, GET /admin/audit. Each
// value is edited as the Worker stores it (a number, text, or JSON for an object); the Worker validates every key and
// writes one audit row per change. The labels are the Worker's own notes for each key.
import { useCallback, useEffect, useState } from 'react';
import Shell, { Btn, Card, Failed, Field, H1, H2, Loading, Notice, inputCls } from '../Shell';
import { api, A, date, datetime, errorWords, fill, type Person } from '../lib';

const St = A.settings;
type Setting = { value: unknown; updated_at: string | null; note: string };
type Row = { id: number; who: number | null; what: string; before: unknown; after: unknown; at: string };
const show = (v: unknown) => (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v));

function SettingsPage() {
  const [s, setS] = useState<Record<string, Setting> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: 'good' | 'error'; text: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const load = useCallback(async () => {
    setErr(null);
    try {
      const j = await api<{ settings: Record<string, Setting> }>('/admin/settings');
      setS(j.settings); setDraft(Object.fromEntries(Object.entries(j.settings).map(([k, v]) => [k, show(v.value)])));
      const a = await api<{ rows: Row[]; next: number | null }>('/admin/audit?limit=50'); setRows(a.rows); setNext(a.next);
      setPeople((await api<{ users: Person[] }>('/admin/users')).users);
    } catch (e) { setErr(errorWords(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const more = async () => { if (!next) return; try { const a = await api<{ rows: Row[]; next: number | null }>(`/admin/audit?limit=50&before=${next}`); setRows((r) => [...(r || []), ...a.rows]); setNext(a.next); } catch (e) { setErr(errorWords(e)); } };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!s) return;
    const patch: Record<string, unknown> = {};
    try {
      for (const [k, v] of Object.entries(s)) {
        if (draft[k] === show(v.value)) continue;
        patch[k] = typeof v.value === 'number' ? Number(draft[k]) : typeof v.value === 'object' && v.value !== null ? JSON.parse(draft[k]) : draft[k];
      }
    } catch { setMsg({ tone: 'error', text: St.error_bad_value }); return; }
    if (!Object.keys(patch).length) return;
    try { const j = await api<{ changed: string[] }>('/admin/settings', { body: patch }); setMsg({ tone: 'good', text: fill(St.saved, { n: j.changed.length }) }); load(); }
    catch (x) { setMsg({ tone: 'error', text: errorWords(x, { 'bad-value': St.error_bad_value, 'guidance-min-above-max': St.error_min_max, 'unknown-setting': St.error_bad_value }) }); }
  };
  const nameOf = (id: number | null) => { const p = people.find((x) => x.id === id); return p ? p.name || p.email : id == null ? '' : `#${id}`; };
  return (
    <section className="flex flex-col gap-4">
      <H1>{St.title}</H1>
      <p>{St.intro}</p>
      {err ? <Failed err={err} retry={load} /> : null}
      {!s && !err ? <Loading /> : null}
      {s ? (
        <Card>
          <form onSubmit={save} className="flex flex-col gap-4" data-testid="settings">
            {Object.entries(s).map(([k, v]) => (
              <Field key={k} id={`set-${k}`} label={v.note} help={`${k}${v.updated_at ? ` · ${fill(St.changed, { date: date(v.updated_at) })}` : ''}`}>
                {typeof v.value === 'object' && v.value !== null
                  ? <textarea id={`set-${k}`} rows={3} value={draft[k] ?? ''} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} className={`${inputCls} py-2 font-mono text-sm`} aria-describedby={`set-${k}-help`} />
                  : <input id={`set-${k}`} value={draft[k] ?? ''} inputMode={typeof v.value === 'number' ? 'numeric' : undefined} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} className={inputCls} aria-describedby={`set-${k}-help`} />}
              </Field>
            ))}
            {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
            <Btn type="submit" className="self-start" data-testid="set-save">{St.save}</Btn>
          </form>
        </Card>
      ) : null}
      {rows ? (
        <section className="flex flex-col gap-2">
          <H2>{St.audit_title}</H2>
          {!rows.length ? <p>{St.audit_empty}</p> : (
            <ul className="flex flex-col gap-2" data-testid="audit">{rows.map((r) => (
              <li key={r.id}><Card className="text-[15px]">
                <p><span className="font-semibold">{St.audit_what}:</span> {r.what} · <span className="font-semibold">{St.audit_who}:</span> {nameOf(r.who)} · <span className="font-semibold">{St.audit_when}:</span> {datetime(r.at)}</p>
                {r.before != null ? <p className="break-all"><span className="font-semibold">{St.audit_before}:</span> <code>{JSON.stringify(r.before)}</code></p> : null}
                {r.after != null ? <p className="break-all"><span className="font-semibold">{St.audit_after}:</span> <code>{JSON.stringify(r.after)}</code></p> : null}
              </Card></li>
            ))}</ul>
          )}
          {next ? <Btn kind="secondary" className="self-start" onClick={more}>{A.app.show_more}</Btn> : null}
        </section>
      ) : null}
    </section>
  );
}

export default function SettingsClient() { return <Shell page="settings">{() => <SettingsPage />}</Shell>; }
