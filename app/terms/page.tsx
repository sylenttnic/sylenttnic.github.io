import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LegalPage, LegalSection, LegalList, legalLinkClass } from "@/components/LegalPage";
import { EXTRA_HOUR_PRICE, HOURS_RULES, INDEPENDENCE, planById, plans } from "@/lib/offer";

// The terms for Nic's fractional CIO work, the free call, the second opinion
// and this website. Agreements sent for e-signature point here, so this page
// is part of every signed Order (section 2).
//
// Drawn from the signed fractional CTO agreement (Nov 2026) and its hands-on
// addendum (confidentiality, AI tools, recording, system access, incidents,
// return and deletion of data, ownership, decision authority) and the July 2026
// MSA template (payment, warranty, liability, general terms), rewritten in the
// site's plain first-person voice. No client is named here.
//
// Prices, hours and inclusions come from lib/offer.ts so this page cannot drift
// from /pricing/. When the substance of these terms changes, change EFFECTIVE,
// the sitemap lastmod, and the llms files, and tell existing clients in writing
// 30 days ahead (section 20).
const EFFECTIVE = "9 December 2026";

const pageTitle = "Terms of Service | Sylentt Partners";
const pageDescription =
  "The terms for working with Sylentt Partners LLC: Nic Aslett's fractional CIO services, the free call, the second opinion, and this website.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "https://sylentt.com/terms/",
    images: [{ url: "/logo_full.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/logo_full.png"],
  },
  alternates: {
    canonical: "https://sylentt.com/terms/",
  },
};

const assessment = planById("assessment");

const contents = [
  { id: "who", title: "Who I am, and what these terms cover" },
  { id: "agreeing", title: "How we agree, and which document wins" },
  { id: "what-you-get", title: "What you get" },
  { id: "not-included", title: "What isn't included" },
  { id: "free", title: "The free call and the second opinion" },
  { id: "decisions", title: "Who decides" },
  { id: "your-part", title: "Your part" },
  { id: "fees", title: "Fees, invoices and payment" },
  { id: "independence", title: "Independence" },
  { id: "ownership", title: "Everything I produce is yours" },
  { id: "confidentiality", title: "Confidentiality" },
  { id: "ai-tools", title: "AI tools" },
  { id: "recording", title: "Recording meetings" },
  { id: "access", title: "Access to your systems" },
  { id: "incidents", title: "Security incidents" },
  { id: "care", title: "Care, and what I don't promise" },
  { id: "liability", title: "Liability" },
  { id: "ending", title: "Ending the work" },
  { id: "website", title: "This website" },
  { id: "changes", title: "Changes to these terms" },
  { id: "general", title: "The rest of the fine print" },
] as const;

type SectionId = (typeof contents)[number]["id"];

const num = (id: SectionId) => contents.findIndex((c) => c.id === id) + 1;
const title = (id: SectionId) => contents.find((c) => c.id === id)!.title;

function Ref({ id }: { id: SectionId }) {
  return (
    <a href={`#${id}`} className={legalLinkClass}>
      section {num(id)}
    </a>
  );
}

function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  return (
    <LegalSection id={id} n={num(id)} title={title(id)}>
      {children}
    </LegalSection>
  );
}

const jsonLdPage = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://sylentt.com/terms/#webpage",
  url: "https://sylentt.com/terms/",
  name: pageTitle,
  description: pageDescription,
  publisher: { "@id": "https://sylentt.com/#organization" },
  inLanguage: "en-US",
};

const jsonLdBreadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://sylentt.com/" },
    { "@type": "ListItem", position: 2, name: "Terms of Service", item: "https://sylentt.com/terms/" },
  ],
};

export default function TermsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPage) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }} />
      <LegalPage
        title="Terms of Service"
        effective={EFFECTIVE}
        intro={
          <p>
            These are the terms for working with me. They&apos;re written to be read. When you sign an agreement or proposal with me, these terms are part of it.
          </p>
        }
        summary={[
          "Prices are fixed and published. Monthly plans are month-to-month with 30 days' notice.",
          "You make the final decisions about your business. I advise, and I act in your systems or spend your money only when you've said yes in writing.",
          "Your information stays confidential, stays in your systems, and never goes into an AI tool that trains on it.",
          "Everything I produce for you is yours.",
          "I don't sell anything or take commissions. The only person paying me is you.",
        ]}
        contents={[...contents]}
      >
        <Section id="who">
          <p>
            &quot;I&quot; and &quot;me&quot; mean <strong>Sylentt Partners LLC</strong>, a Utah limited liability company, mailing address 145 E 550 N Unit 75, Richmond, UT 84333. Nic Aslett owns it and does the work himself. &quot;You&quot; means the business that hires me, or that talks with me about hiring me, and the person who agrees to these terms for it.
          </p>
          <p>These terms cover:</p>
          <LegalList>
            <li>my fractional CIO services: the {assessment.name}, the monthly plans, and extra hours;</li>
            <li>the free 30-minute call, and the second opinion session;</li>
            <li>your use of this website.</li>
          </LegalList>
          <p>
            Pages and plans under sylentt.com/webdesign/ have{" "}
            <Link href="/webdesign/terms/" className={legalLinkClass}>
              their own terms
            </Link>
            , and those terms, not these, apply to them.
          </p>
        </Section>

        <Section id="agreeing">
          <p>
            We agree to work together when you sign a proposal, order form or agreement with me that names a plan or the assessment (an &quot;Order&quot;). Signing electronically counts the same as signing on paper. These terms are part of every Order.
          </p>
          <p>
            If an Order, or another agreement we have both signed, says something different from these terms, the signed document wins for the work it covers. For anything it doesn&apos;t cover, these terms apply.
          </p>
        </Section>

        <Section id="what-you-get">
          <p>
            The prices and inclusions are the ones published on my{" "}
            <Link href="/pricing/" className={legalLinkClass}>
              pricing page
            </Link>{" "}
            on the day you sign your Order. Today they are:
          </p>
          <div className="space-y-4">
            {plans.map((plan) => (
              <div key={plan.id} className="bg-surface border border-ink/10 rounded-xl p-6">
                <h3 className="font-display text-2xl text-ink mb-1">
                  {plan.name}: {plan.price}
                  {plan.monthly ? ` a month` : `, ${plan.priceUnit}`}
                </h3>
                <p className="text-ink/80 mb-3">{plan.term}</p>
                <ul className="list-disc pl-6 space-y-1 marker:text-accent text-base">
                  {plan.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                {plan.footnote && <p className="mt-3 text-base text-ink/80">{plan.footnote}</p>}
              </div>
            ))}
          </div>
          <p>For the monthly plans:</p>
          <LegalList>
            {HOURS_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
            <li>I keep a record of my hours and send it with each invoice, or sooner if you ask.</li>
          </LegalList>
          <p>
            I do the work myself. I don&apos;t hand any of your work to anyone else without your written OK.
          </p>
        </Section>

        <Section id="not-included">
          <p>So there&apos;s no confusion later, my services don&apos;t include:</p>
          <LegalList>
            <li>Helpdesk or day-to-day support. Your IT company keeps doing that.</li>
            <li>Hardware repair.</li>
            <li>
              After-hours or emergency support. I don&apos;t watch your systems or their alerts, and I don&apos;t promise a response time beyond what your plan says.
            </li>
            <li>Building software. When something needs to be built, I help you choose who builds it, and I manage them.</li>
            <li>
              Legal, tax, accounting or insurance advice. The AI policy and other policies I write are practical guidance for your team. If one needs to meet a law, a contract or an insurer&apos;s requirements, have your lawyer or advisor review it.
            </li>
            <li>
              A full security audit, a penetration test, or any certification. The assessment&apos;s security basics check looks for common gaps. It doesn&apos;t certify that you are secure, or that you comply with any law or standard.
            </li>
          </LegalList>
          <p>Anything else beyond your plan is only done if we both agree to it in writing first.</p>
        </Section>

        <Section id="free">
          <p>
            The free 30-minute call and the second opinion session cost nothing and create no obligation on either side. Having one doesn&apos;t make you a client.
          </p>
          <p>
            What I tell you in them is general guidance based on what you tell me in the time we have. It isn&apos;t a review of your systems, and what you do with it is your decision. I keep what you tell me confidential, the same as for a client (<Ref id="confidentiality" />), and I don&apos;t record either conversation unless you agree.
          </p>
        </Section>

        <Section id="decisions">
          <LegalList>
            <li>
              You keep final authority over every decision about your systems, vendors, spending, data and staff. My recommendations are advice until you adopt them.
            </li>
            <li>
              Where your plan has me making decisions or owning something for you (on Director, for example, your IT budget and renewals), I act within the limits you set in writing, and I keep you informed.
            </li>
            <li>
              I don&apos;t sign contracts, accept a vendor&apos;s new terms, buy anything, add paid seats or spend your money unless you have approved it in writing. An email is enough.
            </li>
            <li>
              I don&apos;t make changes in your live systems unless you have approved that specific task in writing. Otherwise changes are made by your IT company or your own administrators, with my input on what to check.
            </li>
            <li>
              My advice depends on the information and access you give me. When something is incomplete, or I couldn&apos;t check it, I&apos;ll say so in writing and say what it would take to check it.
            </li>
            <li>
              When I make a change you approved, carefully (<Ref id="care" />), the decision to make it was yours. If I advise against a change and you choose to go ahead, that&apos;s your call, and I may note my advice in writing.
            </li>
            <li>
              I&apos;m an independent contractor, not your employee, officer or agent. A title like fractional CIO describes the role. I can&apos;t bind your company to anything.
            </li>
          </LegalList>
        </Section>

        <Section id="your-part">
          <LegalList>
            <li>Give me the access, information and people I reasonably need, and name one person who can make decisions and approve my work.</li>
            <li>Answer my questions within a reasonable time. If a date depends on something from you, it moves when that does.</li>
            <li>Keep at least one administrator of your own on every system I have admin access to, so I&apos;m never the only one.</li>
            <li>
              Keep your own backups, licenses and vendor contracts in place. Your systems, data, staff and vendors, including your IT company, stay your responsibility.
            </li>
            <li>
              Tell me about any promises you&apos;ve made about data, for example to customers, regulators or your insurer, that I need to keep. I&apos;ll follow your written instructions to keep them.
            </li>
          </LegalList>
        </Section>

        <Section id="fees">
          <LegalList>
            <li>Fees are the prices in your Order. They are in US dollars and don&apos;t include tax. If a tax applies, it&apos;s added to the invoice.</li>
            <li>Monthly plans are invoiced at the start of each plan month, for that month. A plan month starts on the same day of the month your plan started.</li>
            <li>The assessment is invoiced when it starts.</li>
            <li>
              Extra hours happen only if you say yes first. They are {EXTRA_HOUR_PRICE} each, billed on the next invoice with a list of the date, the time spent (in 15-minute steps) and one line on what each was for.
            </li>
            <li>Invoices are due within 15 days.</li>
            <li>If an invoice is still unpaid 15 days after it&apos;s due, I may pause work until it&apos;s paid. I&apos;ll tell you in writing before I do.</li>
            <li>
              I don&apos;t charge you expenses or anyone else&apos;s costs unless you approve them in writing first. Software, services and equipment you decide to buy are billed to you directly by whoever sells them, in your name and your accounts.
            </li>
            <li>
              I may change my prices for future months by telling you in writing at least 30 days ahead. If you give notice to end your plan before the new price starts, you pay the old price until your plan ends.
            </li>
          </LegalList>
        </Section>

        <Section id="independence">
          <p>{INDEPENDENCE}</p>
          <p>
            That&apos;s a promise in these terms, not just a line on my website. While we work together I won&apos;t accept payment, commission or a referral fee from any vendor or IT company I recommend or manage for you. If that ever changes, I&apos;ll tell you in writing before I make any recommendation it could affect.
          </p>
        </Section>

        <Section id="ownership">
          <LegalList>
            <li>
              Everything I make for you, such as plans, reports, policies, documentation, diagrams and recommendations (your &quot;work product&quot;), belongs to you from the moment I make it. Where the law needs it, I assign my rights in it to you.
            </li>
            <li>
              I put it in your accounts, not mine, so ending the work needs no handover. Vendor accounts, contracts and relationships I manage for you stay in your company&apos;s name.
            </li>
            <li>
              I keep my general know-how, and the templates, checklists and methods I had before working with you or develop without your information. If any of them are part of your work product, you get a permanent, free license to use, copy and change them as part of it.
            </li>
            <li>I won&apos;t use your information, or work product that contains it, to make materials, templates or examples for other clients.</li>
          </LegalList>
        </Section>

        <Section id="confidentiality">
          <p>
            <strong>Confidential information</strong> means anything non-public I learn through working with you, in any form: finances, pricing, vendor terms, plans, meeting content, documents, system settings, staff information, and anything in your accounts.
          </p>
          <p>
            <strong>Sensitive data</strong> is the most sensitive part of it: personal information about your customers, patients, students or staff; payment card, bank account, tax ID and Social Security numbers; health, payroll and HR records; and passwords, keys, recovery codes and other credentials.
          </p>
          <LegalList>
            <li>
              I use your confidential information only to work for you, protect it at least as carefully as my own most sensitive information, and don&apos;t share it with anyone else.
            </li>
            <li>
              I open sensitive data only inside your own systems, and only when a task needs it. I don&apos;t copy, download or keep it anywhere else, including my own devices and cloud storage, unless you approve that specific task in writing.
            </li>
            <li>
              This doesn&apos;t cover information that is public through no fault of mine, that I already knew, that I worked out independently without yours, or that I got from someone free to share it. If the law requires me to disclose something, I&apos;ll tell you first where the law allows.
            </li>
            <li>These promises last for 5 years after our work ends, and with no end date for sensitive data and trade secrets.</li>
            <li>If you&apos;d like your own non-disclosure agreement, send it over. I&apos;ll sign a reasonable one.</li>
            <li>
              I ask the same care of you for non-public information about my business that I mark as confidential. That doesn&apos;t limit your ownership of your work product.
            </li>
          </LegalList>
        </Section>

        <Section id="ai-tools">
          <p>I use AI tools in my work, under these rules:</p>
          <LegalList>
            <li>
              I use only AI tools on business plans whose written terms say your information isn&apos;t used to train their models, and I keep any training setting turned off. I never use free, consumer or personal AI accounts for your work. The tools I use today are listed in my{" "}
              <Link href="/privacy/" className={legalLinkClass}>
                privacy policy
              </Link>
              .
            </li>
            <li>No sensitive data goes into an AI tool, unless it&apos;s an account you provide and control and you tell me to use it.</li>
            <li>I don&apos;t connect an AI tool to any of your systems without your written approval of that connection, what it can reach, and why.</li>
            <li>
              I use the shortest data-retention setting each tool offers, keep your material in its own project, and turn off memory features that would carry it into other work.
            </li>
            <li>
              I personally check everything an AI tool helps me produce before you see it, and I&apos;m responsible for it as if I&apos;d written it without one. I&apos;ll tell you when a deliverable was mostly produced with AI.
            </li>
            <li>If you ask, I&apos;ll tell you within 5 business days which AI tools I&apos;ve used for your work, on which plans, with their training and retention settings.</li>
            <li>If a provider changes its terms so a tool no longer meets these rules, I stop using it for your work and tell you within 5 business days.</li>
            <li>If your company has its own AI policy and it&apos;s stricter than this, I follow yours.</li>
          </LegalList>
        </Section>

        <Section id="recording">
          <LegalList>
            <li>I record or transcribe a meeting only if everyone is told at the start and agrees. Anyone can ask me to stop, for all or part of it.</li>
            <li>I don&apos;t record conversations you mark as confidential, such as about staff, HR, legal matters, pay or ownership.</li>
            <li>I don&apos;t share recordings or transcripts with anyone outside your company.</li>
            <li>I delete recordings within 30 days, and transcripts and meeting notes within 90 days, unless you ask me to keep a copy in your own storage.</li>
          </LegalList>
        </Section>

        <Section id="access">
          <LegalList>
            <li>
              You decide which systems I can reach and at what level. Read-only is the default. Admin or write access is for a task you approve in writing and comes off when it ends, unless we agree in writing that I keep it for ongoing work.
            </li>
            <li>
              I use only accounts in my own name or accounts you give me. I don&apos;t share logins or use anyone else&apos;s, and I keep your passwords only in your password manager.
            </li>
            <li>I turn on two-step login for every account I use for your work.</li>
            <li>I use your systems only from devices that are encrypted, lock their screens, have current security updates, and aren&apos;t shared with anyone.</li>
            <li>
              Having access doesn&apos;t make me responsible for watching your systems or their alerts. I&apos;ll still tell you about any risk I notice (<Ref id="care" />).
            </li>
          </LegalList>
        </Section>

        <Section id="incidents">
          <p>I&apos;ll tell you within 24 hours of finding out about any actual or suspected:</p>
          <LegalList>
            <li>unauthorized access to, loss of, or disclosure of your information;</li>
            <li>compromise of an account or device I use for your work;</li>
            <li>breach, or change of terms, at a provider I use that affects your information.</li>
          </LegalList>
          <p>
            I&apos;ll help you look into it and contain it, and keep the records that matter. I won&apos;t tell anyone outside your company about your incident without your written approval, unless the law requires it.
          </p>
        </Section>

        <Section id="care">
          <LegalList>
            <li>
              I do the work with the care and skill of an experienced technology leader. I&apos;ll tell you about any risk to your money, data or systems that I notice, even if you didn&apos;t ask.
            </li>
            <li>
              I don&apos;t promise particular results. I can&apos;t promise you won&apos;t have an outage or a cyberattack, or that a vendor or your IT company will do what they promised. The results on my website are from teams I led in the past, not a promise of what you&apos;ll get.
            </li>
            <li>
              Beyond the promises in these terms and your Order, I give no other warranties, express or implied, including any warranty of merchantability or fitness for a particular purpose.
            </li>
          </LegalList>
        </Section>

        <Section id="liability">
          <LegalList>
            <li>Neither of us is liable to the other for indirect or consequential losses, such as lost profits or lost business.</li>
            <li>Each of our total liability for anything arising from an Order or these terms is limited to the fees you paid me in the 12 months before the claim.</li>
            <li>
              Those limits don&apos;t apply to fraud, gross negligence, willful misconduct, or a deliberate breach of confidentiality (<Ref id="confidentiality" />), meaning a knowing and intentional one, not a good-faith mistake fixed promptly once found. They also don&apos;t limit your obligation to pay for work done.
            </li>
            <li>
              Each of us brings any claim about the work only against the other&apos;s company, not against its owners or staff personally, except for fraud or willful misconduct.
            </li>
            <li>Nothing here limits any liability that the law doesn&apos;t allow to be limited.</li>
          </LegalList>
        </Section>

        <Section id="ending">
          <LegalList>
            <li>
              Monthly plans are month-to-month. Either of us can end a plan with 30 days&apos; written notice, and email counts. I keep working through the notice period, including handing over to whoever comes next. Fees run until the plan ends, and for a part month at the end I charge only for the days up to the end date.
            </li>
            <li>
              The assessment: if you cancel before it starts, you pay nothing, and I refund anything you&apos;ve paid. If you stop it after it starts, you pay for the hours I&apos;ve worked at {EXTRA_HOUR_PRICE} an hour, up to {assessment.price}, and you get everything I&apos;ve finished.
            </li>
            <li>
              Either of us can end an Order at once, by written notice, if the other seriously breaks these terms and doesn&apos;t fix it within 10 business days of being told in writing. You can also end it at once if I break sections {num("confidentiality")} to {num("incidents")} in a way that exposes your information.
            </li>
          </LegalList>
          <p>When the work ends:</p>
          <LegalList>
            <li>On the last day, you remove my access to your systems and I sign out of every account of yours.</li>
            <li>
              Within 10 business days, I give you anything I haven&apos;t yet delivered and delete your information from my devices, my cloud storage, every AI tool I used for your work, and my recordings and notes. If you ask, I confirm it in writing.
            </li>
            <li>
              I keep one copy of our agreement, my invoices and hour records, the final work I delivered, and our emails about the work, only for legal, tax and insurance records. That copy stays confidential and holds no sensitive data, passwords, AI chats or recordings.
            </li>
            <li>
              You pay for work done up to the end date. Sections {num("ownership")} to {num("incidents")}, {num("liability")} and this one keep applying after the work ends.
            </li>
          </LegalList>
        </Section>

        <Section id="website">
          <LegalList>
            <li>What&apos;s on sylentt.com is general information, not advice for your situation.</li>
            <li>Results shown on the site are past results from teams I led, not a promise.</li>
            <li>Links to other sites, such as my booking calendar, go to services run by others, under their own terms.</li>
            <li>
              The words, design and images on this site belong to Sylentt Partners LLC or are used with permission. Please don&apos;t copy them for your own business use.
            </li>
            <li>
              How I handle information about visitors is in my{" "}
              <Link href="/privacy/" className={legalLinkClass}>
                privacy policy
              </Link>
              .
            </li>
          </LegalList>
        </Section>

        <Section id="changes">
          <LegalList>
            <li>I may update these terms. The date at the top shows when they last changed.</li>
            <li>
              If you&apos;re a client, a change applies to your plan only from 30 days after I&apos;ve told you about it in writing. If you&apos;d rather not continue under it, give notice within that time, and the old terms apply until your plan ends.
            </li>
            <li>An assessment already under way stays under the terms that applied when you signed for it.</li>
            <li>Earlier versions of these terms are available on request.</li>
          </LegalList>
        </Section>

        <Section id="general">
          <LegalList>
            <li>Utah law governs these terms and every Order. Any dispute goes to the state or federal courts in Utah.</li>
            <li>
              Neither of us may transfer an Order to someone else without the other&apos;s written consent, except to a business that takes over all or nearly all of the transferring party&apos;s business.
            </li>
            <li>Written notice by email counts: to contact@sylentt.com for me, and to the email address in your Order for you.</li>
            <li>
              Neither of us is responsible for a delay caused by something outside our reasonable control, such as a natural disaster, a widespread outage or a government order, as long as we tell the other and get going again as soon as we can.
            </li>
            <li>If any part of these terms can&apos;t be enforced, the rest still applies. Not enforcing a term once doesn&apos;t give up the right to enforce it later.</li>
            <li>
              An Order, these terms and any agreement in <Ref id="agreeing" /> are the whole agreement about the work, and replace earlier discussions. Changes to an Order must be in writing and agreed by both of us.
            </li>
            <li>Electronic signatures and copies count as originals.</li>
          </LegalList>
        </Section>
      </LegalPage>
    </>
  );
}
