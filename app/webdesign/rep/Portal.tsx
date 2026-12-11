'use client';

// The portal's frame (W529): sign-in when there is no session, otherwise a slim header and a bottom tab bar reachable
// by a thumb at 360 px. Every page renders inside it, so no page shows anything about a lead to a signed-out visitor.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, errorWords, useMe, W, type Me, ApiError, MeContext, withName, firstNameOf } from './lib';
import { REQ_WORDS } from './requests/words';

export type Tab = 'home' | 'sweep' | 'leads' | 'numbers' | 'playbook' | 'requests';

/* W550 (Nic, 2026-12-06: "colored sections so you can break between sections ... don't force it, don't take a lot of space"):
   a section's tint and its band (the coloured left edge that marks the break), from tailwind.config.ts colors.portal, each
   contrast-checked by scripts/portal-section-colors-test.mjs. Literal class strings, so Tailwind keeps them. One meaning each:
   sky = this lead and its record, sand = a preview being built, sage = money and sales, clay = what needs doing next. */
export const TINT = {
  sky: 'rounded-lg border-l-4 border-portal-sky-band bg-portal-sky p-4',
  sand: 'rounded-lg border-l-4 border-portal-sand-band bg-portal-sand p-4',
  sage: 'rounded-lg border-l-4 border-portal-sage-band bg-portal-sage p-4',
  clay: 'rounded-lg border-l-4 border-portal-clay-band bg-portal-clay p-4',
} as const;
export type Tint = keyof typeof TINT;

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

/* W561 (triage 2026-12-06 T17; runs/contractor-portal/research/whats-new.md): what's new. The page reads GET /whats-new once;
   a tab with something this contractor has not seen carries a dot (never a count) and "new" in its accessible name. Opening
   such a tab posts /whats-new/seen once, and the sections it changed are marked on this visit only ("New", a left bar, a tint
   that fades). Nothing scrolls, nothing pops up. The Worker keys "seen" by the signed-in contractor, so another's dot stays. */
export type WhatsNewEntry = { id: string; shipped_on: string; tab: string; section: string | null; title: string; body: string };
export type WhatsNew = { tabs: Record<string, boolean>; unseen: WhatsNewEntry[]; recent: WhatsNewEntry[] };
export const WhatsNewContext = createContext<WhatsNew | null>(null);
export const useWhatsNew = () => useContext(WhatsNewContext);
const WN_CSS = `
.wn-dot{position:absolute;top:6px;right:calc(50% - 2.4em);width:10px;height:10px;border-radius:9999px;background:#C62828;box-shadow:0 0 0 2px #fff,0 0 0 5px rgba(198,40,40,.22);animation:wn-pulse 1.4s ease-out 0s 3}
@keyframes wn-pulse{0%{box-shadow:0 0 0 2px #fff,0 0 0 2px rgba(198,40,40,.55)}100%{box-shadow:0 0 0 2px #fff,0 0 0 12px rgba(198,40,40,0)}}
.wn-new{border-left:4px solid #C62828;padding-left:10px;animation:wn-tint 3s ease-out 1 both}
@keyframes wn-tint{from{background-color:#FDECEA}to{background-color:transparent}}
.wn-label{display:inline-block;width:fit-content;align-self:flex-start;margin-right:.5em;padding:0 .4em;border-radius:4px;background:#C62828;color:#fff;font-size:.75em;font-weight:700;vertical-align:middle}
@media (prefers-reduced-motion: reduce){.wn-dot{animation:none}.wn-new{animation:none;background-color:#FDECEA}}
`;
function markSections(entries: WhatsNewEntry[]) {
  const left = new Set(entries.filter((e) => e.section).map((e) => e.section as string));
  if (!left.size) return;
  const mark = () => {
    for (const id of Array.from(left)) {
      const el = document.getElementById(id);
      if (!el) continue;
      left.delete(id);
      if (el.querySelector('[data-wn-label]')) continue;
      el.classList.add('wn-new');
      const tag = document.createElement('span');
      tag.className = 'wn-label'; tag.setAttribute('data-wn-label', ''); tag.textContent = W.whats_new.new_label;
      el.prepend(tag);
    }
    return left.size === 0;
  };
  if (mark()) return;
  /* the page's sections arrive with its data: watch for them for at most 15 seconds */
  const obs = new MutationObserver(() => { if (mark()) obs.disconnect(); });
  obs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => obs.disconnect(), 15000);
}

export default function Portal({ tab, children }: { tab: Tab; children: (me: Me) => ReactNode }) {
  const { me, failed, reload } = useMe();
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/webdesign/rep/sw.js', { scope: '/webdesign/rep/' }).catch(() => {});
  }, []);
  const [wn, setWn] = useState<WhatsNew | null>(null);
  const wnDone = useRef(false);
  useEffect(() => {
    if (!me || wnDone.current) return;
    wnDone.current = true;
    (async () => {
      try {
        const j = await api<WhatsNew>('/whats-new');
        setWn(j);
        if (tab !== 'home' && j.tabs[tab]) {
          markSections(j.unseen.filter((e) => e.tab === tab));
          await api('/whats-new/seen', { body: { tab } }).catch(() => { /* the next visit tries again */ });
        }
      } catch { /* what's new is never in the way of the page */ }
    })();
  }, [me, tab]);
  const signOut = async () => { try { await api('/auth/logout', { method: 'POST' }); } catch (e) { if (!(e instanceof ApiError)) throw e; } window.location.href = '/webdesign/rep/'; };
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col bg-paper text-[17px] leading-relaxed text-[#2b2620]">
      <style>{WN_CSS}</style>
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
        {me ? <MeContext.Provider value={me}><WhatsNewContext.Provider value={wn}>{children(me)}</WhatsNewContext.Provider></MeContext.Provider> : null}
      </div>
      {me ? (
        <nav aria-label={W.app.nav_label} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)]">
          {/* W558: five equal columns; each label centred on one line, its size stepping down with the screen (never under 12 px) */}
          <ul className="mx-auto grid max-w-xl grid-cols-5" data-testid="tabbar">
            {TABS.map((t) => (
              <li key={t.tab} className="min-w-0">
                <a href={t.href} aria-current={tab === t.tab ? 'page' : undefined}
                  className={`relative flex min-h-[56px] items-center justify-center px-0.5 text-[clamp(12px,3.6vw,16px)] font-semibold ${tab === t.tab ? 'text-ink border-t-4 border-primary' : 'text-[#4a4f55] border-t-4 border-transparent'}`}><span className="whitespace-nowrap" data-tab-label>{t.label}</span>{wn?.tabs[t.tab] && t.tab !== tab ? <><span className="wn-dot" aria-hidden="true" data-testid={`wn-dot-${t.tab}`} /><span className="sr-only">{W.whats_new.tab_new_sr}</span></> : null}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
