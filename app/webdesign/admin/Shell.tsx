'use client';

// The admin frame (W530): sign-in when there is no session, a refusal for anyone not an admin, otherwise a top
// navigation that scrolls sideways on a phone. Nothing is fetched for a page until the session reads admin.
import { useState, type ReactNode } from 'react';
import { api, useMe, A, errorWords, ApiError, type Me } from './lib';
import { Btn, Field, Notice, inputCls } from '../rep/Portal';
import { REQ_WORDS } from '../rep/requests/words';

export { Btn, Field, Notice, inputCls };
export type Page = 'home' | 'contractors' | 'territories' | 'sales' | 'payouts' | 'spend' | 'hubspot' | 'settings' | 'requests';
const NAV: Page[] = ['home', 'contractors', 'territories', 'sales', 'payouts', 'spend', 'hubspot', 'settings', 'requests'];
const navLabel = (p: Page) => (p === 'requests' ? REQ_WORDS.admin_nav : A.app.nav[p]);
export const href = (p: Page) => (p === 'home' ? '/webdesign/admin/' : `/webdesign/admin/${p}/`);

function SignIn() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [err, setErr] = useState<string | null>(null);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setState('sending');
    try { await api('/auth/login', { body: { email } }); setState('sent'); }
    catch (x) { setState('idle'); setErr(errorWords(x, { 'bad-email': A.signin.error_bad_email, 'too-many': A.signin.error_too_many })); }
  };
  if (state === 'sent') return (<section className="flex flex-col gap-3"><h1 className="text-2xl font-bold text-ink">{A.signin.sent_title}</h1><p>{A.signin.sent_body}</p></section>);
  return (
    <form onSubmit={send} className="flex max-w-md flex-col gap-4" data-testid="signin">
      <h1 className="text-2xl font-bold text-ink">{A.signin.title}</h1>
      <p>{A.signin.body}</p>
      <Field id="email" label={A.signin.email_label}><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Btn type="submit" disabled={state === 'sending'}>{state === 'sending' ? A.signin.sending : A.signin.submit}</Btn>
    </form>
  );
}

export default function Shell({ page, children }: { page: Page; children: (me: Me) => ReactNode }) {
  const { me, failed, reload } = useMe();
  const admin = me && me.role === 'admin';
  const signOut = async () => { try { await api('/auth/logout', { method: 'POST' }); } catch (e) { if (!(e instanceof ApiError)) throw e; } window.location.href = '/webdesign/admin/'; };
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col bg-paper text-[16px] leading-relaxed text-[#2b2620]">
      <header className="flex items-center justify-between border-b border-border px-4 py-2">
        <a href="/webdesign/admin/" className="inline-flex min-h-[44px] items-center font-bold text-ink">{A.app.name}</a>
        {me ? <Btn kind="quiet" onClick={signOut} data-testid="signout">{A.app.sign_out}</Btn> : null}
      </header>
      {admin ? (
        <nav aria-label={A.app.nav_label} className="overflow-x-auto border-b border-border bg-white">
          <ul className="flex min-w-max px-2">
            {NAV.map((p) => (
              <li key={p}><a href={href(p)} aria-current={page === p ? 'page' : undefined}
                className={`flex min-h-[48px] items-center px-3 font-semibold ${page === p ? 'border-b-4 border-primary text-ink' : 'border-b-4 border-transparent text-[#4a4f55]'}`}>{navLabel(p)}</a></li>
            ))}
          </ul>
        </nav>
      ) : null}
      <main className="flex-1 px-4 py-5">
        {me === undefined && !failed ? <p role="status">{A.app.loading}</p> : null}
        {failed ? (<div className="flex flex-col gap-3"><Notice tone="error">{A.app.error_network}</Notice><Btn onClick={reload}>{A.app.retry}</Btn></div>) : null}
        {me === null ? <SignIn /> : null}
        {me && !admin ? (<section className="flex flex-col gap-2" data-testid="not-admin"><h1 className="text-2xl font-bold text-ink">{A.app.not_admin_title}</h1><p>{A.app.not_admin_body}</p></section>) : null}
        {admin ? children(me) : null}
      </main>
    </div>
  );
}

/* Small shared pieces */
export function H1({ children }: { children: ReactNode }) { return <h1 className="text-2xl font-bold text-ink">{children}</h1>; }
export function H2({ children }: { children: ReactNode }) { return <h2 className="text-xl font-bold text-ink">{children}</h2>; }
export function Card({ children, className = '', ...p }: React.HTMLAttributes<HTMLDivElement>) { return <div {...p} className={`rounded-lg border border-border bg-white p-3 ${className}`}>{children}</div>; }
export function Loading() { return <p role="status">{A.app.loading}</p>; }
export function Failed({ err, retry }: { err: string; retry: () => void }) { return (<div className="flex flex-col gap-2"><Notice tone="error">{err}</Notice><Btn kind="secondary" onClick={retry}>{A.app.retry}</Btn></div>); }

/* The contractor filter, shared by Leads and sales and Payouts. */
export function ContractorSelect({ id, people, value, onChange, all = true }: { id: string; people: { id: number; name: string | null; email: string }[]; value: string; onChange: (v: string) => void; all?: boolean }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {all ? <option value="">{A.app.all_contractors}</option> : null}
      {people.map((p) => <option key={p.id} value={String(p.id)}>{p.name || p.email}</option>)}
    </select>
  );
}
