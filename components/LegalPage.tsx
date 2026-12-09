import type { ReactNode } from "react";
import { PHONE } from "@/lib/offer";

// The frame for /terms/ and /privacy/: the main site's look, a short version
// up top, a list of contents, numbered sections and a closing contact line.
// The /webdesign/ policy pages keep their own layout; this is not used there.

export const legalLinkClass =
  "text-accent-link font-semibold underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export type LegalContentsItem = { id: string; title: string };

export function LegalPage({
  title,
  effective,
  intro,
  summary,
  contents,
  children,
}: {
  title: string;
  effective: string;
  intro: ReactNode;
  summary: string[];
  contents: LegalContentsItem[];
  children: ReactNode;
}) {
  return (
    <div className="bg-paper text-ink selection:bg-accent/20">
      <header className="container mx-auto px-4 pt-32 pb-12 md:pt-44 md:pb-16">
        <div className="max-w-3xl mx-auto">
          <p className="eyebrow text-accent mb-6">Sylentt Partners LLC</p>
          <h1 className="font-display text-5xl md:text-7xl leading-[1.05] mb-6">{title}</h1>
          <p className="text-base text-ink/60 mb-10">Effective {effective}</p>
          <div className="text-xl md:text-2xl text-ink/80 leading-relaxed text-pretty">{intro}</div>
        </div>
      </header>

      <section className="container mx-auto px-4 pb-12">
        <div className="max-w-3xl mx-auto bg-surface border border-ink/10 rounded-2xl p-8 md:p-10 shadow-soft">
          <h2 className="font-display text-3xl md:text-4xl mb-6">The short version</h2>
          <ul className="space-y-4">
            {summary.map((line) => (
              <li key={line} className="flex items-start gap-4 text-lg text-ink/90 leading-relaxed">
                <span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-base text-ink/60">
            This summary is here to help you find your way. The numbered sections below are the {title.toLowerCase()}.
          </p>
        </div>
      </section>

      <nav aria-label="Contents" className="container mx-auto px-4 pb-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="eyebrow text-ink/70 mb-4">Contents</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-base">
            {contents.map((item, i) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="text-ink/80 hover:text-ink underline-offset-4 hover:underline">
                  {i + 1}. {item.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">{children}</div>
      </div>

      <section className="container mx-auto px-4 pb-24">
        <div className="max-w-3xl mx-auto border-t border-ink/10 pt-8 text-lg text-ink/80 leading-relaxed">
          <p>
            Questions about any of this? Email{" "}
            <a href="mailto:contact@sylentt.com" className={legalLinkClass}>
              contact@sylentt.com
            </a>
            {PHONE && (
              <>
                {" "}or call{" "}
                <a href={`tel:${PHONE.tel}`} className={legalLinkClass}>
                  {PHONE.display}
                </a>
              </>
            )}
            . You&apos;ll get me.
          </p>
          <p className="mt-3 text-base text-ink/60">
            Sylentt Partners LLC &middot; 145 E 550 N Unit 75, Richmond, UT 84333, United States
          </p>
        </div>
      </section>
    </div>
  );
}

export function LegalSection({
  id,
  n,
  title,
  children,
}: {
  id: string;
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-ink/10 py-10">
      <h2 className="font-display text-3xl md:text-4xl mb-5">
        <span className="text-accent mr-3">{n}.</span>
        {title}
      </h2>
      <div className="space-y-4 text-lg text-ink/90 leading-relaxed">{children}</div>
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc pl-6 space-y-3 marker:text-accent">{children}</ul>;
}
