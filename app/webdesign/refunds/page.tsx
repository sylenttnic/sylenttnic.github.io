import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Billing & Cancellation | Sylentt',
  description: 'Billing, free trial and cancellation policy for Sylentt Partners LLC Web Design.',
  alternates: {
    canonical: 'https://sylentt.com/webdesign/refunds/',
  },
  openGraph: {
    title: 'Billing & Cancellation | Sylentt',
    description: 'Billing, free trial and cancellation policy for Sylentt Partners LLC Web Design.',
    url: 'https://sylentt.com/webdesign/refunds/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Billing & Cancellation | Sylentt',
    description: 'Billing, free trial and cancellation policy for Sylentt Partners LLC Web Design.',
  },
};

export default function BillingAndCancellation() {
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
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink mb-2">Billing &amp; Cancellation</h1>
      <p className="text-sm text-ink/60 pb-6 mb-8 border-b border-border">
        Sylentt Partners LLC &middot; Effective 6 December 2026
      </p>

      <div className="border-l-4 border-accent pl-4 py-2 my-6 bg-surface/50 text-ink/90 rounded-r">
        <p className="font-semibold mb-2">
          If we emailed you a preview, there is nothing to buy up front, so there is nothing to refund. Your first 30 days are free. After that it is $9.99 a month plus tax, and you can cancel any time from your billing page.
        </p>
        <p className="font-semibold mb-0">
          If you bought a site in person from our representative, you paid a build fee. On the plan, that fee is refunded if you ask within 14 days of paying, and the plan is $50.00 a month after a free first month. A site bought outright is not refundable.
        </p>
      </div>

      <div className="prose prose-slate max-w-none text-ink/90 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">How the plan works, if we emailed you a preview</h2>
          <p>We build your website before you pay anything and put it on our monthly plan. The <strong>first 30 days are free</strong>, and no card is required to start. If you add a card before day 30, the plan continues at <strong>$9.99 per month plus any applicable tax</strong>, renewing each month until you cancel. If you never add one, the trial simply ends at day 30: nothing is charged, and the site comes down. You can cancel at any time, and you will not be charged again after you do.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">The free trial, if we emailed you a preview</h2>
          <p>If you cancel within the first 30 days, you are charged nothing at all, unless you chose to start paying before day 30. That is the whole point of the free month: you get to use the finished site, on your own address, before any money changes hands.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">If you bought in person: the plan</h2>
          <p>You paid the build fee when you bought. The plan is <strong>$50.00 a month, and the first month is free</strong>, so your first $50.00 is charged 30 days after you paid, renewing each month until you cancel. The plan runs for a term of 12 months from the day you paid. If you have not cancelled when the 12 months end, and your payments are up to date, the site&apos;s code is yours, and the plan carries on month to month at $50.00 a month until you cancel. Our <Link href="/webdesign/terms" className="text-accent-link underline">Terms of Service</Link>, sections 16 to 20, set this out in full.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">If you bought in person: refunding the build fee</h2>
          <p>Ask within 14 days of your payment, by email to <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>, and we refund the build fee in full to the card that paid it. The plan ends at once, the site is not made public or is taken offline, nothing more is charged, and the site&apos;s code is never handed over. After the 14 days, the build fee is not refunded.</p>
          <p className="mt-3">If you did not make the payment, use the &quot;this wasn&apos;t me&quot; link in our confirmation email before the site goes public. It cancels the plan at once, and if you use it within 14 days of the payment, the build fee is refunded automatically.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">If you bought outright</h2>
          <p>A site bought outright is a one-time payment of the build fee, with no plan and no monthly charge, and it is not refundable. For 30 days from the day you pay, we fix any defects in the work as delivered, free. See <Link href="/webdesign/terms" className="text-accent-link underline">sections 21 and 22 of our Terms of Service</Link>.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">How to cancel</h2>
          <p>Cancel yourself, any time, from <a href="https://billing.stripe.com/p/login/aFaeVcbBo1MIdZe8Ik1Jm00" className="text-accent-link underline">your billing page</a>. No notice period, no phone call, no reason needed. If you bought in person, your account page links to your billing page too, once you have confirmed the business is yours. You can also email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a> and we will do it for you. Cancellation takes effect at the end of the month you have already paid for, and you keep the site until then. If you bought in person, cancelling does not refund the build fee.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">Monthly payments are not refunded</h2>
          <p>However you bought the plan, monthly payments are not refunded as a matter of course. If we emailed you a preview, you get a free month to decide, and you choose whether to end it early. If you bought in person, you also get a free first month, and the build fee has its own 14-day refund, above. If something has genuinely gone wrong, write to us anyway. We would rather hear about it than not.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">What happens to the site when you cancel</h2>
          <p>If you cancel, we take the site offline at the end of your paid period. There is nothing for you to return and no account to close.</p>
          <p className="mt-3">If you bought the plan in person and cancel inside its 12 months, the site&apos;s code is not handed over to you. If you cancel after the 12 months have ended, the code that became yours then stays yours.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink mt-8 mb-3">Charges you don&apos;t recognise</h2>
          <p>
            Payments from us appear on card statements as <strong>SYLENTT PARTNERS</strong>. If you see that and can&apos;t place it, email <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a> before contacting your bank. We&apos;ll identify the charge straight away and refund it immediately if it isn&apos;t yours.
          </p>
        </section>
      </div>

      <footer className="mt-14 pt-6 border-t border-border text-sm text-ink/60">
        Sylentt Partners LLC &middot; 145 E 550 N Unit 75 Richmond, UT 84333 United States &middot; <a href="mailto:support@sylentt.com" className="text-accent-link underline">support@sylentt.com</a>
      </footer>
    </div>
  );
}
