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
        Sylentt Partners LLC, doing business as Sylentt &middot; Effective 6 December 2026
      </p>

      <p className="text-lg text-ink/90 mb-4">
        These terms apply when you put a website we built on our monthly plan, or buy one from us outright. Please read them before you start - starting the plan or paying for a site means you accept them.
      </p>

      <p className="text-lg text-ink/90 mb-8">
        A site can reach you in two ways: we may email you a preview we built, or one of our representatives may show you a preview in person and sell you the site there. Most of these terms apply either way. Where a part applies to only one of them, it says so. Sections 16 to 22 set out what a sale made in person adds, and where they differ from sections 1 to 15, sections 16 to 22 apply to a sale made in person.
      </p>

      <div className="prose prose-slate max-w-none text-ink/90 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">1. Who we are</h2>
          <p>
            Sylentt is operated by <strong>Sylentt Partners LLC</strong>, a Utah limited liability company, mailing address 145 E 550 N Unit 75 Richmond, UT 84333 United States. You can reach us at <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">2. How this works, and why you may see a site before you pay for it</h2>
          <p>We build websites for small businesses before anyone pays for them, and we offer them in two ways.</p>
          <p className="mt-3"><strong>A preview we emailed you.</strong> We researched your business using publicly available information, designed and built a complete website for it, and then contacted you to ask whether you want it. Where that information left part of the site empty, such as a restaurant&apos;s menu, the preview may hold a placeholder there, marked on the page as a sample. <strong>You did not commission this work and you are under no obligation of any kind.</strong> If you are not interested, ignore us - the preview comes down on its own.</p>
          <p className="mt-3">Each preview is published at a temporary address, hidden from search engines, and stays online for approximately two weeks. If nobody keeps it, we take it offline within a day or so after the two weeks end, and the address then sends visitors to our offer page. We keep the site&apos;s files in our records and release the address 30 days later. Nothing is billed unless you start the plan, and the first 30 days of the plan are free.</p>
          <p className="mt-3"><strong>A preview our representative showed you.</strong> One of our representatives may have a preview built for your business and show it to you in person. It is built from publicly available information, from details you gave our representative, or from both, and any photographs our representative took at your business were taken with your permission (see section 8). Where that information left part of the site empty, the preview may hold a placeholder there, marked on the page as a sample. <strong>Until you buy it, you are under no obligation of any kind.</strong></p>
          <p className="mt-3">This preview shows no price: our representative tells you the price in person (section 16). It is published at a temporary address, hidden from search engines, and stays online for 30 days. If you don&apos;t buy it, we take it offline after the 30 days end, and the address then sends visitors to our offer page. We keep the site&apos;s files in our records and release the address 30 days later.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">3. What the plan gives you</h2>
          <p>The monthly plan gives you the finished website shown in your preview, with any section marked as a sample replaced by your own details or removed, hosted and looked after:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li><strong>The site working at your own web address once it is public</strong>, hosted and run by us.</li>
            <li><strong>As many tweaks as you like during your free 30 days</strong>, so the site is right before your first monthly payment: the wording and details, your own photos, colours and fonts, the layout, or a switch to another of the designs we built for you. Most changes are live within 2 business days.</li>
            <li>Hosting, SSL, backups, uptime monitoring and security patches, plus <strong>unlimited content changes</strong> (the wording and details, and your own photos) once the free 30 days end.</li>
            <li>Reasonable help getting it public and pointed at your domain.</li>
          </ul>
          <p className="mt-3">The plan gives you these same things however you bought it. Its price and terms are in section 4 if we emailed you a preview, and in sections 17 to 20 if you bought it in person.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">4. The free month and the monthly plan, if we emailed you a preview</h2>
          <p>This section applies to a plan started from a preview we emailed you. A plan bought in person from our representative works differently: see sections 16 to 20.</p>
          <p className="mt-3">We want to be completely straightforward about this, because it is the part that matters most.</p>
          <p className="mt-3"><strong>The first 30 days are free.</strong> They start when you start the plan, and no card is needed. If you cancel within those 30 days, you are charged nothing, unless you have chosen to start paying early (see the last paragraph of this section). Use them to get the site right: during the free 30 days there is no limit on tweaks (see section 6).</p>
          <p className="mt-3"><strong>Before a site goes public, we confirm the business is the customer&apos;s with one click from the email address the business itself lists publicly.</strong> That is the address on the business&apos;s own website or listing, not the address typed at checkout. Until that click, your site stays an unlisted preview, hidden from search engines. Once the business confirms, the site goes public in the design you choose (if the preview has more than one). If that design holds a section marked as a sample, it goes public once you have sent your own details for that section or asked us to remove it. If nobody confirms, the free trial ends on its own and nothing is charged. The confirmation emails each carry a &quot;this wasn&apos;t me&quot; link, and using it cancels the plan at once.</p>
          <p className="mt-3">Starting the free 30 days does not require a card. Add one before day 30 and the plan continues at <strong>$9.99 per month plus any applicable tax</strong>, renewing each month until you cancel. Add none and the trial simply ends at day 30: nothing is charged, and the site comes down. <strong>You can cancel any time</strong>, yourself, from <a href="https://billing.stripe.com/p/login/aFaeVcbBo1MIdZe8Ik1Jm00" className="text-accent-link underline">your billing page</a>, with no notice period and no phone call. Cancellation takes effect at the end of the month you have already paid for, and the site is taken offline at that point.</p>
          <p className="mt-3"><strong>You can end the free days early.</strong> Once your business has confirmed the site is its own, you can choose to start paying from your account page before day 30. We then charge the first $9.99 plus any applicable tax as soon as your request reaches Stripe. Once that payment goes through, your free days end, and your unlimited tweaks end with them: from then on the plan covers unlimited content changes, as section 6 says, and the plan renews each month until you cancel. If the payment does not go through, nothing changes. Cancelling after that works as for any paid month: it takes effect at the end of the month you have paid for. Your free days end early this way only if you choose it.</p>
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
            Hosting, SSL, backups, uptime monitoring, security patches, unlimited tweaks during the free 30 days and unlimited content changes after that are included; see sections 3 and 6.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">6. The monthly plan</h2>
          <p>The monthly plan is how your site stays hosted and looked after once it is public. If you started it from a preview we emailed you, no card is needed for the free first month. Add one and it bills at <strong>$9.99 per month plus any applicable tax</strong>, renewing each month until you cancel; add none and the trial ends at day 30, nothing is charged, and the site comes down. If you bought it in person, it is <strong>$50.00 a month</strong> after a free first month, on the 12-month term in section 17.</p>
          <p className="mt-3">It covers:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>Hosting, SSL certificate, backups, uptime monitoring and security updates.</li>
            <li><strong>During the free 30 days, as many tweaks as you like</strong>: the wording and your business details, photos of your own work or premises (with no people in them), colours and fonts, reordering or hiding sections, or switching to another of the designs we built for you. Ask from your account page or by email to <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>. Most changes are live within 2 business days.</li>
            <li><strong>After that, unlimited content changes</strong>: editing text, updating your hours or contact details, swapping an image, adding or removing a service.</li>
          </ul>
          <p className="mt-3">What your site says still has to be true: we will not add claims we cannot check (for example licensed, insured, award-winning or best in town), reviews or testimonials, or anything about another business.</p>
          <p className="mt-3">It does not cover new pages, new functionality, or a new design beyond the ones we built for you. Those are quoted separately, and we will always tell you the price before doing any of it.</p>
          <p className="mt-3"><strong>You can cancel at any time</strong>, yourself, from <a href="https://billing.stripe.com/p/login/aFaeVcbBo1MIdZe8Ik1Jm00" className="text-accent-link underline">your billing page</a>, with no notice period and no phone call. Cancellation takes effect at the end of the month you have already paid for, and the site is taken offline then. For a plan bought in person, section 19 says what cancelling means for the site&apos;s code.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">7. Ownership</h2>
          <p><strong>A plan started from a preview we emailed you.</strong> Once it is public, and while you are on the plan, the website is yours to use, show to customers and rely on as your own. We host and maintain it for you.</p>
          <p className="mt-3"><strong>A plan bought in person.</strong> The same is true while you are on the plan. If you have not cancelled the plan when its 12 months end, and its monthly payments are up to date, the site&apos;s code also becomes yours, to keep, copy and host wherever you like, as section 19 says. If you cancel before then, the plan ends before then because payments failed, or the build fee is refunded, the code is not handed over.</p>
          <p className="mt-3"><strong>A site bought outright.</strong> Once you have paid, the site&apos;s code is yours, as section 21 says. We do not host it.</p>
          <p className="mt-3">The design, layout and copy were made for you and for no one else. We may reference the work as an example of what we do, unless you ask us not to.</p>
          <p className="mt-3">Your business name, logo, trademarks, photographs and customer reviews remain yours and always were.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">8. Photos and imagery - please read this one</h2>
          <p>
            <strong>Photographs of your business on your site come from your own website, from photos your business posted to its Google listing, from photos you send us yourself (such as those you upload from your account page), or from photos our representative took at your business with your permission.</strong> Those that came from you or your business are yours, and you can ask us to remove or replace any photograph of your business.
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
          <p>See our <Link href="/webdesign/refunds" className="text-accent-link underline">billing and cancellation policy</Link>. In short: if we emailed you a preview, the first 30 days are free, it is then $9.99 a month plus tax, and you can cancel any time from your billing page. If you bought in person, you pay the build fee when you buy. A plan is then $50.00 a month after a free first month, on a 12-month term, and its build fee is refunded if you ask within 14 days of paying. A site bought outright is not refundable.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">11. Payment</h2>
          <p>Payments are processed by Stripe. We never see or store your card details. Prices are in US dollars.</p>
          <p className="mt-3">If we emailed you a preview, the plan is a recurring monthly subscription: no card is required to start the free first month. If you add one, the plan renews at $9.99 per month plus any applicable tax until you cancel; if you never add one, the trial ends at day 30, nothing is charged, and the site comes down.</p>
          <p className="mt-3">If you bought in person, you pay by card on Stripe&apos;s payment page, on your own phone or computer. The build fee is charged when you pay. On a plan, your card is kept for the monthly payments, which start 30 days after you pay and renew at $50.00 a month until you cancel.</p>
          <p className="mt-3">You can cancel any time from your billing page, and you are responsible for any taxes that apply to you.</p>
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

        <h2 className="text-2xl font-bold tracking-tight text-ink mt-14 pt-8 border-t border-border">Sites bought in person from our representative</h2>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">16. Buying in person</h2>
          <p>Our representative sells the site in one of two ways: on the plan (section 17), or outright (section 21). The payment page shows which one you are buying, and its build fee, before you pay.</p>
          <p className="mt-3">Our representative sets the build fee for your site. To pay, open the link or scan the QR code our representative gives you, on your own phone or computer. It takes you to Stripe&apos;s payment page, where you pay by card. The link works for 7 days from when it was made; after that, ask our representative for a new one. If you leave the payment page before paying, nothing is charged.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">17. The plan, bought in person</h2>
          <p>On the plan, you pay the build fee when you pay on the payment page. The plan itself is <strong>$50.00 a month, and the first month is free</strong>, so your first $50.00 is charged 30 days after you pay, and then each month until you cancel. Your card is taken on the payment page and kept for those payments.</p>
          <p className="mt-3">The plan gives you everything sections 3, 5 and 6 describe. Section 4 does not apply to it.</p>
          <p className="mt-3"><strong>The plan runs for a term of 12 months from the day you pay</strong>, the free month included. Section 19 says what happens if you cancel before then, and what happens when the 12 months end.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">18. Confirming the business is yours</h2>
          <p>Before a site bought in person on the plan goes public, we confirm the business is the customer&apos;s in two steps. Our representative confirms meeting the business&apos;s owner in person. Then we email the address you paid with, asking for one click to confirm the business is yours. Until that click, your site stays a preview, hidden from search engines. The plan still runs as section 17 says while you have not clicked: your first $50.00 is charged 30 days after you pay, even if the site is still a preview then. Once you click, the site goes public in the design you choose (if the preview has more than one). If that design holds a section marked as a sample, it goes public once you have sent your own details for that section or asked us to remove it.</p>
          <p className="mt-3">If you did not make the payment, use the &quot;this wasn&apos;t me&quot; link in our confirmation email instead of confirming, before the site goes public. It cancels the plan at once and leaves the preview as it was. If you use it within 14 days of the payment, it counts as asking for the refund in section 20, and the build fee is refunded automatically. If you use it after the 14 days, the fee is not refunded automatically: write to us, and a refund is then our decision.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">19. Cancelling, the 12-month term, and what happens after it</h2>
          <p><strong>Cancelling.</strong> You can cancel the plan any time, from the billing page on your account page once you have confirmed the business is yours (section 18), or by email to <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>, and we will do it for you. Cancellation takes effect at the end of the month you have already paid for, or at the end of the free month if you cancel during it, and the site is taken offline then. Nothing further is charged. Cancelling does not refund the build fee: only a refund asked for within 14 days of paying does (section 20).</p>
          <p className="mt-3"><strong>If you cancel inside the 12 months.</strong> If you cancel the plan before its 12 months are up, the site&apos;s code is not handed over to you, even where the month you have paid for runs past the 12 months. The same is true if the monthly payments fail and the plan ends before the 12 months are up.</p>
          <p className="mt-3"><strong>When the 12 months end.</strong> If you have not cancelled, and your monthly payments are up to date, when the 12 months end, the site&apos;s code is yours. We email you a link to download all of the site&apos;s files as one zip file. The link works for 14 days, so save the files once you have them. If you have a GitHub account, you can instead reply with your GitHub username, and we transfer the code to you as a repository in your own account. The site&apos;s contact form sends messages through our own service, which is not part of the files, so in your copy the form is replaced by links to your business&apos;s phone, email or both.</p>
          <p className="mt-3"><strong>After the 12 months.</strong> Your plan then carries on month to month at $50.00 a month until you cancel, and cancelling works as above. Until you cancel, we keep hosting the site where it is and keep making your changes through your account page. The copy we hand over is a snapshot of the site on the day we hand it over: what you change in your copy does not change the site we host. When you cancel, we stop hosting the site at the end of the month you have paid for, and the code stays yours.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">20. Refunding the build fee on a plan</h2>
          <p>If you bought the plan in person and change your mind, <strong>ask within 14 days of your payment and we refund the build fee</strong> in full to the card that paid it. Email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>, or reply to any email we have sent you.</p>
          <p className="mt-3">A refund ends the plan at once. The site is not made public, or is taken offline if it already is, nothing more is charged, and the site&apos;s code is never handed over. Stripe says a refund takes 5 to 10 business days to reach your card.</p>
          <p className="mt-3">After the 14 days, the build fee is not refunded, and monthly payments are not refunded. A site bought outright has no refund (section 21).</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">21. Buying outright</h2>
          <p>You can instead buy the site outright: a one-time payment of the build fee, with no plan and no monthly charge. <strong>This payment is not refundable.</strong> There is no plan, so the hosting, changes and help in sections 3 and 6 are not included.</p>
          <p className="mt-3">Once it is paid, the site&apos;s code is yours. We email the address you paid with a link to download all of the site&apos;s files as one zip file. The link works for 14 days, so save the files once you have them. If you have a GitHub account, you can instead reply with your GitHub username, and we transfer the code to you as a repository in your own account. As section 19 says, the contact form in your copy is replaced by links to your business&apos;s phone, email or both.</p>
          <p className="mt-3">We do not host the site. Putting it online is up to you, or whoever you choose, and the README file inside the files explains how.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">22. The 30-day warranty on a site bought outright</h2>
          <p>For 30 days from the day you pay, we fix any defects in the work as delivered, free. The warranty does not cover new content or features. To report a defect, reply to the email that brought your files, or email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>, and tell us what is wrong.</p>
        </section>
      </div>

      <footer className="mt-14 pt-6 border-t border-border text-sm text-ink/60">
        Questions about any of this? Email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a> and a person will answer.
      </footer>
    </div>
  );
}
