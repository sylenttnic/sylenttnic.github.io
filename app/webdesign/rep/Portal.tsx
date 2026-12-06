'use client';

// The portal's frame (W529): sign-in when there is no session, otherwise a slim header and a bottom tab bar reachable
// by a thumb at 360 px. Every page renders inside it, so no page shows anything about a lead to a signed-out visitor.
import { useEffect, useState, type ReactNode } from 'react';
import { api, errorWords, useMe, W, type Me, ApiError, MeContext, withName, firstNameOf } from './lib';
import { REQ_WORDS } from './requests/words';

export type Tab = 'home' | 'sweep' | 'leads' | 'numbers' | 'playbook' | 'requests';

export function Btn({ children, kind = 'primary', className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'quiet' }) {
  const k = kind === 'primary' ? 'bg-ink text-white hover:bg-[#13202c] disabled:bg-[#56636f]'
    : kind === 'secondary' ? 'bg-white text-ink border-2 border-ink hover:bg-surface disabled:text-[#56636f] disabled:border-[#8a939b]'
    : 'bg-transparent text-ink underline underline-offset-4 px-1';
  return <button {...p} className={`min-h-[48px] rounded-lg px-4 font-semibold text-base focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/60 ${k} ${className}`}>{children}</button>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'good'; children: ReactNode }) {
  const c = tone === 'error' ? 'border-[#A53C26] bg-[#FBEDEA] text-[#7A2C1C]' : tone === 'good' ? 'border-[#2F6B3A] bg-[#EAF4EC] text-[#1F4A27]' : 'border-border-strong bg-white text-ink';
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border-l-4 px-3 py-2 text-[15px] ${c}`}>{children}</p>;
}

export function Field({ id, label, help, children }: { id: string; label: string; help?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold text-ink">{label}</label>
      {children}
      {help ? <p id={`${id}-help`} className="text-sm text-muted">{help}</p> : null}
    </div>
  );
}
export const inputCls = 'min-h-[48px] w-full rounded-lg border-2 border-[#8a939b] bg-white px-3 text-base text-ink focus:border-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40';

function SignIn() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [err, setErr] = useState<string | null>(null);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setState('sending');
    try { await api('/auth/login', { body: { email } }); setState('sent'); }
    catch (x) { setState('idle'); setErr(errorWords(x, { 'bad-email': W.signin.error_bad_email, 'too-many': W.signin.error_too_many })); }
  };
  if (state === 'sent') return (<section className="flex flex-col gap-3"><h1 className="text-2xl font-bold text-ink">{W.signin.sent_title}</h1><p>{W.signin.sent_body}</p></section>);
  return (
    <form onSubmit={send} className="flex flex-col gap-4" data-testid="signin">
      <h1 className="text-2xl font-bold text-ink">{W.signin.title}</h1>
      <p>{W.signin.body}</p>
      <Field id="email" label={W.signin.email_label}>
        <input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </Field>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Btn type="submit" disabled={state === 'sending'}>{state === 'sending' ? W.signin.sending : W.signin.submit}</Btn>
    </form>
  );
}

const TABS: { tab: Exclude<Tab, 'home'>; href: string; label: string }[] = [
  { tab: 'sweep', href: '/webdesign/rep/sweep/', label: W.app.nav.sweep },
  { tab: 'leads', href: '/webdesign/rep/leads/', label: W.app.nav.leads },
  { tab: 'numbers', href: '/webdesign/rep/numbers/', label: W.app.nav.numbers },
  { tab: 'playbook', href: '/webdesign/rep/playbook/', label: W.app.nav.playbook },
  { tab: 'requests', href: '/webdesign/rep/requests/', label: REQ_WORDS.nav },
];

export default function Portal({ tab, children }: { tab: Tab; children: (me: Me) => ReactNode }) {
  const { me, failed, reload } = useMe();
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/webdesign/rep/sw.js', { scope: '/webdesign/rep/' }).catch(() => {});
  }, []);
  const signOut = async () => { try { await api('/auth/logout', { method: 'POST' }); } catch (e) { if (!(e instanceof ApiError)) throw e; } window.location.href = '/webdesign/rep/'; };
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col bg-paper text-[17px] leading-relaxed text-[#2b2620]">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        {/* W558: the title shortens (ellipsis) so Sign out never wraps */}
        <a href="/webdesign/rep/" className="min-w-0 flex-1 font-bold text-ink min-h-[44px] inline-flex items-center"><span className="truncate">{W.app.name}</span></a>
        {me ? (
          <div className="flex shrink-0 items-center gap-2">
            {/* W547: his first name on every page; shown only when one is set */}
            {firstNameOf(me) ? <span className="max-w-[11rem] truncate whitespace-nowrap text-[15px] font-semibold text-ink" data-testid="signed-in-name"><span className="sr-only">{withName(W.app.signed_in_aria, firstNameOf(me))}</span><span aria-hidden="true">{withName(W.app.signed_in_label, firstNameOf(me))}</span></span> : null}
            <Btn kind="quiet" onClick={signOut} className="whitespace-nowrap" data-testid="signout">{W.app.sign_out}</Btn>
          </div>
        ) : null}
      </header>
      <div className={`flex-1 px-4 py-5 ${me ? 'pb-28' : ''}`}>
        {me === undefined && !failed ? <p role="status">{W.app.loading}</p> : null}
        {failed ? (<div className="flex flex-col gap-3"><Notice tone="error">{W.app.error_network}</Notice><Btn onClick={reload}>{W.app.retry}</Btn></div>) : null}
        {me === null ? <SignIn /> : null}
        {me ? <MeContext.Provider value={me}>{children(me)}</MeContext.Provider> : null}
      </div>
      {me ? (
        <nav aria-label={W.app.nav_label} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)]">
          {/* W558: five equal columns; each label centred on one line, its size stepping down with the screen (never under 12 px) */}
          <ul className="mx-auto grid max-w-xl grid-cols-5" data-testid="tabbar">
            {TABS.map((t) => (
              <li key={t.tab} className="min-w-0">
                <a href={t.href} aria-current={tab === t.tab ? 'page' : undefined}
                  className={`flex min-h-[56px] items-center justify-center px-0.5 text-[clamp(12px,3.6vw,16px)] font-semibold ${tab === t.tab ? 'text-ink border-t-4 border-primary' : 'text-[#4a4f55] border-t-4 border-transparent'}`}><span className="whitespace-nowrap" data-tab-label>{t.label}</span></a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
