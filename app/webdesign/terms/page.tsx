import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service | Sylentt',
  description: 'Terms of Service for Sylentt Partners LLC Web Design.',
  alternates: {
    canonical: 'https://sylentt.com/webdesign/terms/',
  },
  openGraph: {
    title: 'Terms of Service | Sylentt',
    description: 'Terms of Service for Sylentt Partners LLC Web Design.',
    url: 'https://sylentt.com/webdesign/terms/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | Sylentt',
    description: 'Terms of Service for Sylentt Partners LLC Web Design.',
  },
};

export default function TermsOfService() {
  return (
    <div className="pt-24 md:pt-36 pb-16 md:pb-24 px-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          href="/webdesign"
          className="text-sm font-sans text-accent-link hover:underline inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          &larr; Back to Web Design
        </Link>
      </div>
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink mb-2">Terms of Service</h1>
      <p className="text-sm text-ink/60 pb-6 mb-8 border-b border-border">
        Sylentt Partners LLC, doing business as Sylentt &middot; Effective 24 December 2026
      </p>

      <p className="text-lg text-ink/90 mb-8">
        These terms apply when you put a website we built on our monthly plan. Please read them before you start - starting the plan means you accept them.
      </p>

      <div className="prose prose-slate max-w-none text-ink/90 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">1. Who we are</h2>
          <p>
            Sylentt is operated by <strong>Sylentt Partners LLC</strong>, a Utah limited liability company, mailing address 145 E 550 N Unit 75 Richmond, UT 84333 United States. You can reach us at <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">2. How this works, and why you&apos;re seeing a site you didn&apos;t ask for</h2>
          <p>
            We build websites for small businesses on speculation. That means we researched your business using publicly available information, designed and built a complete website for it, and then contacted you to ask whether you want it. Where that information left part of the site empty, such as a restaurant&apos;s menu, the preview may hold a placeholder there, marked on the page as a sample. <strong>You did not commission this work and you are under no obligation of any kind.</strong> If you are not interested, ignore us - the preview comes down on its own.
          </p>
          <p className="mt-3">
            Each preview is published at a temporary address, hidden from search engines, and stays online for approximately two weeks. If nobody keeps it, we take it offline within a day or so after the two weeks end, and the address then sends visitors to our offer page. We keep the site&apos;s files in our records and release the address 30 days later. Nothing is billed unless you start the plan, and the first 30 days of the plan are free.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">3. What the plan gives you</h2>
          <p>The monthly plan gives you the finished website shown in your preview, with any section marked as a sample replaced by your own details or removed, hosted and looked after:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>
              <strong>The site working at your own web address once it is public</strong>, hosted and run by us.
            </li>
            <li>
              <strong>As many tweaks as you like during your free 30 days</strong>, so the site is right before you pay anything: the wording and details, your own photos, colours and fonts, the layout, or a switch to another of the designs we built for you. Most changes are live within 2 business days.
            </li>
            <li>
              Hosting, SSL, backups, uptime monitoring and security patches, plus <strong>unlimited content changes</strong> (the wording and details, and your own photos) once the free 30 days end.
            </li>
            <li>Reasonable help getting it public and pointed at your domain.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">4. The free month and the monthly plan</h2>
          <p>
            We want to be completely straightforward about this, because it is the part that matters most.
          </p>
          <p className="mt-3">
            <strong>The first 30 days are free.</strong> They start when you start the plan, and no card is needed. If you cancel within those 30 days, you are charged nothing, unless you have chosen to start paying early (see the last paragraph of this section). Use them to get the site right: during the free 30 days there is no limit on tweaks (see section 6).
          </p>
          <p className="mt-3">
            <strong>Before a site goes public, we confirm the business is the customer&apos;s with one click from the email address the business itself lists publicly.</strong> That is the address on the business&apos;s own website or listing, not the address typed at checkout. Until that click, your site stays an unlisted preview, hidden from search engines. Once the business confirms, the site goes public in the design you choose (if the preview has more than one). If that design holds a section marked as a sample, it goes public once you have sent your own details for that section or asked us to remove it. If nobody confirms, the free trial ends on its own and nothing is charged. The confirmation emails each carry a &quot;this wasn&apos;t me&quot; link, and using it cancels the plan at once.
          </p>
          <p className="mt-3">
            Starting the free 30 days does not require a card. Add one before day 30 and the plan continues at <strong>$9.99 per month plus any applicable tax</strong>, renewing each month until you cancel. Add none and the trial simply ends at day 30: nothing is charged, and the site comes down. <strong>You can cancel any time</strong>, yourself, from <a href="https://billing.stripe.com/p/login/aFaeVcbBo1MIdZe8Ik1Jm00" className="text-accent-link underline">your billing page</a>, with no notice period and no phone call. Cancellation takes effect at the end of the month you have already paid for, and the site is taken offline at that point.
          </p>
          <p className="mt-3">
            <strong>You can end the free days early.</strong> Once your business has confirmed the site is its own, you can choose to start paying from your account page before day 30. We then charge the first $9.99 plus any applicable tax as soon as your request reaches Stripe. Once that payment goes through, your free days end, and your unlimited tweaks end with them: from then on the plan covers unlimited content changes, as section 6 says, and the plan renews each month until you cancel. If the payment does not go through, nothing changes. Cancelling after that works as for any paid month: it takes effect at the end of the month you have paid for. Your free days end early this way only if you choose it.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">5. What is not included</h2>
          <p>So there is no confusion later, the plan does <strong>not</strong> include:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>New pages, new functionality, or a new design beyond the ones we built for you. These are quoted separately.</li>
            <li>Email hosting.</li>
            <li>Search engine optimisation services, advertising, or marketing work.</li>
            <li>After the free 30 days, changes to colours, fonts or layout, or a switch to another of the designs we built for you. These are quoted separately.</li>
          </ul>
          <p className="mt-3">
            Hosting, SSL, backups, uptime monitoring, security patches, unlimited tweaks during the free 30 days and unlimited content changes after that are included; see sections 3 and 6. If you already own a domain, you make two changes to its settings and we connect your site to its www address.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">6. The monthly plan</h2>
          <p>
            The monthly plan is how your site stays hosted and looked after once it is public. No card is needed for the free first month. Add one and it bills at <strong>$9.99 per month plus any applicable tax</strong>, renewing each month until you cancel; add none and the trial ends at day 30, nothing is charged, and the site comes down.
          </p>
          <p className="mt-2">It covers:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>Hosting, SSL certificate, backups, uptime monitoring and security updates.</li>
            <li>
              <strong>During the free 30 days, as many tweaks as you like</strong>: the wording and your business details, your own photos, colours and fonts, reordering or hiding sections, or switching to another of the designs we built for you. Ask from your account page or by email to <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>. Most changes are live within 2 business days.
            </li>
            <li>
              <strong>After that, unlimited content changes</strong>: editing text, updating your hours or contact details, swapping an image, adding or removing a service.
            </li>
          </ul>
          <p className="mt-3">
            What your site says still has to be true: we will not add claims we cannot check (for example licensed, insured, award-winning or best in town), reviews or testimonials, or anything about another business.
          </p>
          <p className="mt-3">
            It does not cover new pages, new functionality, or a new design beyond the ones we built for you. Those are quoted separately, and we will always tell you the price before doing any of it.
          </p>
          <p className="mt-3">
            <strong>You can cancel at any time</strong>, yourself, from <a href="https://billing.stripe.com/p/login/aFaeVcbBo1MIdZe8Ik1Jm00" className="text-accent-link underline">your billing page</a>, with no notice period and no phone call. Cancellation takes effect at the end of the month you have already paid for, and the site is taken offline then.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">7. Ownership</h2>
          <p>
            Once it is public, and while you are on the plan, the website is yours to use, show to customers and rely on as your own. The design, layout and copy were made for you and for no one else. We host and maintain it for you. We may reference the work as an example of what we do, unless you ask us not to.
          </p>
          <p className="mt-3">
            Your business name, logo, trademarks, photographs and customer reviews remain yours and always were.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">8. Photos and imagery - please read this one</h2>
          <p>
            <strong>Photographs of your business on your site come from your own website, from photos your business posted to its Google listing or on social media, from photos you send us yourself (such as those you upload from your account page), or from photos our representative took at your business with your permission.</strong> Those that came from you or your business are yours, and you can ask us to remove or replace any photograph of your business.
          </p>
          <p className="mt-3">
            Where we needed more, we used photos from free stock libraries, and some sites also carry imagery drawn in code or generated by AI image tools. That imagery is illustrative: it is not photography of your premises, your staff, your equipment or your completed work, and it is never presented as such. It is licensed for use on the site you purchase.
          </p>
          <p className="mt-3">
            If you want different photographs of your business on the site, send them to us and we will put them in.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">9. Your business information, and reviews</h2>
          <p>
            We assembled the details on your site - services, a restaurant&apos;s menu, service area, hours, contact information - from sources your business controls or that are publicly published. We take care, but we are working from the outside. <strong>You are responsible for checking that everything on the site is accurate before you rely on it</strong>, and we will correct anything you tell us is wrong. A section marked on the page as a sample is not drawn from those sources: it is a placeholder written for your kind of business, and any dishes, descriptions or prices in it are placeholders, not yours. It never goes public; you replace it with your own details, or we remove it, first. A restaurant&apos;s menu taken from its reviews lists only dishes the reviewers named, each in its standard spelling with a short description we wrote of what the dish is, and no prices; a dish may since have changed, so check it like everything else.
          </p>
          <p className="mt-3">
            Any customer reviews shown are real, were published publicly by the people who wrote them, and appear in the reviewer&apos;s own words, shortened only where an ellipsis (…) shows a cut. If you would rather they were not displayed, tell us and we will remove them.
          </p>
          <p className="mt-3">
            On the site of a restaurant, café, bakery or other food and drink business, a line saying the business was featured by a newspaper, magazine, broadcaster or other established publication sits next to the publisher&apos;s name, the year and a link to the article. Words from the article appear only as a quotation, word for word as the article has them, and only the words of a person the article names who is also named on your own site or listing. A quotation is shown whole, or shortened at its start or end, and each cut is shown with an ellipsis (…); it is never shortened in the middle. Apart from a quotation, a fact from an article appears only where your own site or listing says the same. We do not use personal blogs, listing or review sites, newswire releases, or sponsored or paid articles. If you would rather any of it were not displayed, tell us and we will remove it.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">10. Billing and cancellation</h2>
          <p>
            See our <Link href="/webdesign/refunds" className="text-accent-link underline">billing and cancellation policy</Link>. In short: the first 30 days are free, it is then $9.99 a month plus tax, and you can cancel any time from your billing page.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">11. Payment</h2>
          <p>
            Payments are processed by Stripe. We never see or store your card details. Prices are in US dollars, and the plan is a recurring monthly subscription: no card is required to start the free first month. If you add one, the plan renews at $9.99 per month plus any applicable tax until you cancel; if you never add one, the trial ends at day 30, nothing is charged, and the site comes down. You can cancel any time from your billing page, and you are responsible for any taxes that apply to you.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">12. What we promise, and what we don&apos;t</h2>
          <p>
            We build the site with care and we stand behind the work. We do not promise that it will produce any particular result - we cannot promise you more customers, higher rankings, or more revenue, and you should be suspicious of anyone who does.
          </p>
          <p className="mt-3">
            To the fullest extent the law allows, our total liability to you for anything arising out of this purchase is limited to the amount you paid us. We are not liable for indirect or consequential losses such as lost profits or lost business.
          </p>
          <p className="mt-3">
            Nothing here limits any liability that cannot lawfully be limited.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">13. Email from us</h2>
          <p>
            If we contacted you by email, every message includes a working unsubscribe link and our mailing address. Use it and we will stop, permanently and promptly. You can also just reply and tell us.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">14. Changes to these terms</h2>
          <p>
            We may update these terms. The version in force for your purchase is the one published on this page at the moment you paid, and changes are not retroactive.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">15. Governing law</h2>
          <p>
            These terms are governed by the laws of the State of Utah, USA, and any dispute will be handled in the courts of that state.
          </p>
        </section>
      </div>

      <footer className="mt-14 pt-6 border-t border-border text-sm text-ink/60">
        Questions about any of this? Email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a> and a person will answer.
      </footer>
    </div>
  );
}
