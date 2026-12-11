'use client';

// The Playbook (W532, owner-decisions row 135 and Nic's words in W532): the contractor's sales playbook,
// the sales kit (its contractor-facing part: W545 drops its reviewer-only footer), rendered when the reps Worker is built and served by it
// (GET /playbook) only to a signed-in contractor or admin. This page holds none of the kit: a signed-out visitor gets the
// sign-in and no word of it. The Worker's build fails if its rendering and the kit differ (worker-reps/scripts/playbook.mjs).
// The HTML is the Worker's own rendering of a trunk file, every character of the kit escaped before any tag is added.
import { useEffect, useRef, useState } from 'react';
import Portal, { Btn, Notice } from '../Portal';
import { api, errorWords, fill, W } from '../lib';

const P = W.playbook;
type Playbook = { version: string; date: string; html: string };

// Read on a phone at 360 px: Part 2's lines (blockquote.say) large enough to read aloud, tables that wrap, Q&A that folds.
const KIT = [
  '[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-ink [&_h1]:leading-tight',
  '[&_h2]:mt-8 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-ink [&_h2]:leading-snug [&_h2]:scroll-mt-4',
  /* W550: each part of the Playbook opens on a tinted band (tailwind.config.ts colors.portal sky; ink on it 12:1, band 5.5:1) */
  '[&_h2]:rounded-lg [&_h2]:border-l-4 [&_h2]:border-portal-sky-band [&_h2]:bg-portal-sky [&_h2]:px-3 [&_h2]:py-2',
  '[&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-ink',
  '[&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1.5',
  '[&_strong]:font-semibold [&_strong]:text-ink [&_hr]:my-6 [&_hr]:border-border',
  '[&_code]:rounded [&_code]:bg-surface [&_code]:px-1 [&_code]:text-[15px]',
  '[&_blockquote]:my-4 [&_blockquote]:rounded-lg [&_blockquote]:border-l-4 [&_blockquote]:border-border-strong [&_blockquote]:bg-white [&_blockquote]:px-3 [&_blockquote]:py-1',
  '[&_blockquote.say]:border-primary [&_blockquote.say]:text-[20px] [&_blockquote.say]:leading-[1.55] [&_blockquote.say]:text-ink',
  '[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[16px]',
  '[&_th]:border-b [&_th]:border-border [&_th]:py-2 [&_th]:pr-3 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-ink [&_th]:w-[34%]',
  '[&_td]:border-b [&_td]:border-border [&_td]:py-2 [&_td]:align-top',
  '[&_details.qa]:my-2 [&_details.qa]:rounded-lg [&_details.qa]:border [&_details.qa]:border-border [&_details.qa]:bg-white',
  '[&_summary]:min-h-[48px] [&_summary]:cursor-pointer [&_summary]:px-3 [&_summary]:py-3 [&_summary]:font-semibold [&_summary]:text-ink',
  '[&_summary:focus-visible]:outline-none [&_summary:focus-visible]:ring-4 [&_summary:focus-visible]:ring-primary/60',
  '[&_details.qa>div]:px-3 [&_details.qa>div]:pb-2',
].join(' ');

function Kit() {
  const [pb, setPb] = useState<Playbook | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const load = async () => {
    setErr(null);
    try { setPb((await api<{ playbook: Playbook }>('/playbook')).playbook); } catch (e) { setErr(errorWords(e)); }
  };
  useEffect(() => { load(); }, []);
  const fold = (open: boolean) => box.current?.querySelectorAll('details').forEach((d) => { d.open = open; });
  return (
    <section className="flex flex-col gap-3" data-testid="playbook">
      {err ? (<div className="flex flex-col gap-2"><Notice tone="error">{err}</Notice><Btn onClick={load}>{W.app.retry}</Btn></div>) : null}
      {!pb && !err ? <p role="status">{W.app.loading}</p> : null}
      {pb ? (
        <>
          <p className="text-[15px] font-semibold text-muted" data-testid="playbook-version">{fill(P.version_line, { version: pb.version, date: pb.date })}</p>
          <div ref={box} className={KIT} data-w550-section="sky" data-testid="playbook-kit" dangerouslySetInnerHTML={{ __html: pb.html }} />
          <div className="sticky bottom-24 flex justify-end gap-2">
            <Btn kind="secondary" className="shadow" onClick={() => fold(true)} data-testid="open-all">{P.open_all}</Btn>
            <Btn kind="secondary" className="shadow" onClick={() => fold(false)}>{P.close_all}</Btn>
          </div>
        </>
      ) : null}
    </section>
  );
}

export default function PlaybookClient() {
  return <Portal tab="playbook">{() => <Kit />}</Portal>;
}
