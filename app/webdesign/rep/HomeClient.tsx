'use client';

import Portal, { useWhatsNew, TINT } from './Portal';
import { W, fill, withName, firstNameOf } from './lib';

/* W561: the last 60 days of changes, newest first, each linking to its tab and section */
const TAB_PATH: Record<string, string> = { sweep: 'sweep/', leads: 'leads/', numbers: 'numbers/', playbook: 'playbook/', home: '' };
function WhatsNewList() {
  const wn = useWhatsNew();
  if (!wn) return null;
  const list = [...wn.recent].sort((a, b) => b.shipped_on.localeCompare(a.shipped_on));
  return (
    <section className={`mt-2 flex flex-col gap-2 ${TINT.sand}`} data-w550-section="sand" aria-labelledby="wn-title" data-testid="whats-new">
      <h2 id="wn-title" className="text-xl font-bold text-ink">{W.whats_new.home_title}</h2>
      {list.length ? <p className="text-[15px]">{W.whats_new.home_intro}</p> : <p data-testid="whats-new-empty">{W.whats_new.home_empty}</p>}
      {list.length ? (
        <ul className="flex flex-col gap-3">
          {list.map((e) => (
            <li key={e.id} className="rounded-lg border border-border bg-white p-3">
              <p id={`wn-${e.id}`} className="font-semibold text-ink">{e.title}</p>
              <p className="text-[15px]">{e.body}</p>
              <a href={`/webdesign/rep/${TAB_PATH[e.tab] ?? ''}${e.section ? `#${e.section}` : ''}`} aria-describedby={`wn-${e.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink underline underline-offset-4">{W.whats_new.home_link}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function HomeClient() {
  return (
    <Portal tab="home">
      {(me) => (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-ink">{withName(W.signin.home_title, firstNameOf(me))}</h1>
          <p>{W.signin.home_body}</p>
          <p className="text-sm text-muted" data-testid="signed-in-as">{fill(W.signin.signed_in_as, { email: me.email })}</p>
          <ul className="flex flex-col gap-3">
            {([['sweep', W.app.nav.sweep], ['leads', W.app.nav.leads], ['numbers', W.app.nav.numbers]] as const).map(([k, label]) => (
              <li key={k}><a href={`/webdesign/rep/${k}/`} className="flex min-h-[56px] items-center rounded-lg border-2 border-ink bg-white px-4 text-lg font-semibold text-ink">{label}</a></li>
            ))}
          </ul>
          <WhatsNewList />
        </section>
      )}
    </Portal>
  );
}
