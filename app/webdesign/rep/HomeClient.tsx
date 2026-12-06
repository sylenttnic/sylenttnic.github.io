'use client';

import Portal from './Portal';
import { W, fill, withName, firstNameOf } from './lib';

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
        </section>
      )}
    </Portal>
  );
}
