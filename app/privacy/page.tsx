import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LegalPage, LegalSection, LegalList, legalLinkClass } from "@/components/LegalPage";

// The privacy policy for the main site and Nic's fractional CIO work. The
// /webdesign/ pages keep their own policy (they run a Meta Pixel behind a
// consent notice and use other providers); this page says so and links there.
//
// What it says about the site must stay true of the code: app/layout.tsx loads
// Google Analytics (G-VEJHL7CN64) and Google Tag Manager (GTM-W9N6FDH6) on every
// page; the IT check sends one anonymous GA4 event (components/FitAssessment.tsx);
// the floating chat is off (components/Layout.tsx); there is no contact form on
// the main site, and every IT check question is multiple choice. If any of
// that changes, or the GTM container starts loading another tag, change
// section 2 the same day.
//
// What it says about client work follows /terms/ sections 11 to 15 and 18, which
// come from the signed fractional CTO agreement. The providers in section 6 are
// the ones that agreement's Schedule A approves (Claude on a business plan,
// Plaud with sharing and training off) plus the ones the site itself uses.
// When the substance changes, change EFFECTIVE, the sitemap lastmod and the
// llms files.
const EFFECTIVE = "9 December 2026";

const pageTitle = "Privacy Policy | Sylentt Partners";
const pageDescription =
  "What information Sylentt Partners LLC collects through this website and in Nic Aslett's fractional CIO work, who else handles it, how long it is kept, and what you can ask for.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "https://sylentt.com/privacy/",
    images: [{ url: "/logo_full.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/logo_full.png"],
  },
  alternates: {
    canonical: "https://sylentt.com/privacy/",
  },
};

const contents = [
  { id: "who", title: "Who I am, and what this covers" },
  { id: "visiting", title: "When you visit this website" },
  { id: "contact", title: "When you get in touch or book a call" },
  { id: "clients", title: "When you become a client" },
  { id: "client-data", title: "Information I see while working for you" },
  { id: "providers", title: "Who else handles information" },
  { id: "retention", title: "How long I keep things" },
  { id: "security", title: "How I protect it" },
  { id: "rights", title: "Your choices and rights" },
  { id: "children", title: "Children" },
  { id: "changes", title: "Changes to this policy" },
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

function TermsRef({ hash, children }: { hash: string; children: ReactNode }) {
  return (
    <Link href={`/terms/#${hash}`} className={legalLinkClass}>
      {children}
    </Link>
  );
}

const jsonLdPage = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://sylentt.com/privacy/#webpage",
  url: "https://sylentt.com/privacy/",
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
    { "@type": "ListItem", position: 2, name: "Privacy Policy", item: "https://sylentt.com/privacy/" },
  ],
};

export default function PrivacyPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPage) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }} />
      <LegalPage
        title="Privacy Policy"
        effective={EFFECTIVE}
        intro={
          <p>
            This explains what information I collect, why, who else handles it, how long I keep it, and what you can ask me to do with it.
          </p>
        }
        summary={[
          "I don't sell your information, and I don't share it for anyone's advertising.",
          "This website counts visits with Google Analytics. It has no contact forms, and the IT check is anonymous.",
          "What I see while working for you is your company's information. It stays in your systems, stays confidential, and is deleted when the work ends.",
        ]}
        contents={[...contents]}
      >
        <Section id="who">
          <p>
            &quot;I&quot; and &quot;me&quot; mean <strong>Sylentt Partners LLC</strong>, a Utah limited liability company owned by Nic Aslett, mailing address 145 E 550 N Unit 75, Richmond, UT 84333. You can reach me at{" "}
            <a href="mailto:contact@sylentt.com" className={legalLinkClass}>
              contact@sylentt.com
            </a>
            .
          </p>
          <p>
            This policy covers sylentt.com and my fractional CIO work, including the free call and the second opinion. Pages under sylentt.com/webdesign/ have{" "}
            <Link href="/webdesign/privacy/" className={legalLinkClass}>
              their own privacy policy
            </Link>
            , and that policy, not this one, applies to them.
          </p>
        </Section>

        <Section id="visiting">
          <LegalList>
            <li>
              <strong>Google Analytics</strong>, loaded through Google Tag Manager, tells me how many people visit, which pages they read, and how they found the site. It uses cookies, and records things like the pages you view, your browser and device, the site that sent you, and your rough location (worked out from your IP address). I look at it as totals and trends, not as named people.
            </li>
            <li>
              <strong>The IT check</strong> on the home page sends your answers and your result to Google Analytics as one anonymous event. It doesn&apos;t ask for your name or email, and I can&apos;t tell who took it.
            </li>
            <li>
              <strong>Hosting.</strong> This site is hosted on GitHub Pages, which keeps technical logs, including visitors&apos; IP addresses, for security. GitHub handles those under its own privacy statement.
            </li>
            <li>There are no contact forms on these pages, and no chat.</li>
          </LegalList>
          <p>
            You can block or delete cookies in your browser settings, or install Google&apos;s{" "}
            <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className={legalLinkClass}>
              Analytics opt-out add-on
            </a>
            . The site works the same either way.
          </p>
        </Section>

        <Section id="contact">
          <LegalList>
            <li>
              <strong>Email or phone:</strong> your name, your contact details, and whatever you tell me.
            </li>
            <li>
              <strong>Booking a call:</strong> my calendar links go to Calendly. When you book, Calendly collects your name, email address and any answers you give, sends the invitation, and adds the call to my calendar.
            </li>
          </LegalList>
          <p>
            I use this to reply, hold the call, and follow up on what you asked about. I don&apos;t sell it or pass it to anyone for their marketing. What you tell me in a free call or a second opinion stays confidential.
          </p>
        </Section>

        <Section id="clients">
          <LegalList>
            <li>
              <strong>Contact details</strong> for the people I work with: names, job titles, work email addresses and phone numbers, and your billing address.
            </li>
            <li>
              <strong>Agreements.</strong> When you sign an agreement electronically, the e-signature service I use records each signer&apos;s name, email address, signature, IP address and the time of signing, so the signature can be proven later.
            </li>
            <li>
              <strong>Invoices and payments:</strong> what was billed, what was paid and when. If you pay online, the company that processes the payment handles your card or bank details. I don&apos;t see or keep full card numbers.
            </li>
          </LegalList>
          <p>I use these to do the work, bill for it, and keep the records the law requires.</p>
        </Section>

        <Section id="client-data">
          <p>
            While I work for you I see your company&apos;s information, and some of it may be personal information about your staff and customers. That information belongs to your company. I use it only to do the work you hired me for, under the rules in my{" "}
            <TermsRef hash="confidentiality">Terms of Service</TermsRef>. In short:
          </p>
          <LegalList>
            <li>I open sensitive data, such as customer records, payroll, health information and passwords, only inside your systems, only when a task needs it, and I don&apos;t copy it out without your written approval.</li>
            <li>
              Your information goes only into AI tools on business plans that don&apos;t train on it, and sensitive data not at all, unless it&apos;s an account you provide and control (<TermsRef hash="ai-tools">terms, AI tools</TermsRef>).
            </li>
            <li>I record meetings only when everyone has agreed (<TermsRef hash="recording">terms, recording</TermsRef>).</li>
            <li>When the work ends, I delete your information within 10 business days (<TermsRef hash="ending">terms, ending the work</TermsRef>).</li>
          </LegalList>
          <p>
            If one of your staff or customers asks about their information, please answer them as the company that holds it. I&apos;ll help you find and gather whatever I have.
          </p>
        </Section>

        <Section id="providers">
          <p>I use a small number of service providers. Each one sees only what it needs:</p>
          <LegalList>
            <li>
              <strong>Google:</strong> my email, calendar and file storage (Google Workspace), and this site&apos;s visitor counts (Google Analytics and Google Tag Manager).
            </li>
            <li>
              <strong>Calendly:</strong> booking calls.
            </li>
            <li>
              <strong>Anthropic</strong> (maker of Claude): AI help with drafting, research and analysis, on a business plan whose terms don&apos;t allow training on what I put in, with training turned off. Never sensitive data, unless it&apos;s an account you provide.
            </li>
            <li>
              <strong>Plaud:</strong> recording and transcribing meetings, only when everyone has agreed, under my business account with its data-sharing and training options turned off. Never sensitive data.
            </li>
            <li>
              <strong>GitHub:</strong> hosting this website.
            </li>
            <li>
              <strong>My e-signature service:</strong> sending and signing agreements.
            </li>
            <li>
              <strong>My accounting software, and the payment company</strong> that processes any online payment: invoices and payments.
            </li>
          </LegalList>
          <p>
            <strong>I don&apos;t sell personal information, and I don&apos;t share it for advertising.</strong> Beyond the providers above, I share it only if you ask me to, or if the law requires it.
          </p>
        </Section>

        <Section id="retention">
          <LegalList>
            <li>
              <strong>Emails and booking details</strong> from people who don&apos;t become clients: kept as ordinary business email until you ask me to delete them.
            </li>
            <li>
              <strong>Your company&apos;s information that I see during the work:</strong> deleted within 10 business days after the work ends.
            </li>
            <li>
              <strong>Meeting recordings:</strong> deleted within 30 days. <strong>Transcripts and meeting notes:</strong> within 90 days. Sooner if the work ends sooner.
            </li>
            <li>
              <strong>Agreements, invoices, hour records, the final work I delivered and our emails about it:</strong> one confidential copy, with no sensitive data, kept for as long as tax, legal and insurance needs require.
            </li>
            <li>
              <strong>Website analytics:</strong> Google keeps the detailed data for no more than 14 months. Totals in reports can be kept longer.
            </li>
          </LegalList>
        </Section>

        <Section id="security">
          <LegalList>
            <li>Two-step login on every account I use for my business and for your work.</li>
            <li>Encrypted devices that lock their screens, get security updates, and aren&apos;t shared with anyone.</li>
            <li>Passwords kept in password managers, never in email or documents.</li>
            <li>The least access I need in your systems, read-only unless a task needs more.</li>
          </LegalList>
          <p>
            No system is perfect. If something happens that affects a client&apos;s information, I tell that client within 24 hours of finding out (<TermsRef hash="incidents">terms, security incidents</TermsRef>). If it affects anyone else&apos;s, I tell them promptly.
          </p>
        </Section>

        <Section id="rights">
          <LegalList>
            <li>
              You can ask what I hold about you, get a copy, have it corrected, or have it deleted. Email{" "}
              <a href="mailto:contact@sylentt.com" className={legalLinkClass}>
                contact@sylentt.com
              </a>{" "}
              and I&apos;ll answer within 30 days, usually much sooner.
            </li>
            <li>If the law requires me to keep something, such as an invoice, I&apos;ll tell you what I&apos;m keeping and why.</li>
            <li>For information that belongs to a client company, see <Ref id="client-data" />.</li>
            <li>Depending on where you live, you may have more rights over your information. Ask, and I&apos;ll honor them.</li>
            <li>Asking will never change how I treat you.</li>
          </LegalList>
        </Section>

        <Section id="children">
          <p>This site and my services are for businesses. I don&apos;t knowingly collect information from anyone under 18.</p>
        </Section>

        <Section id="changes">
          <p>
            If I change this policy, the new version appears here with a new effective date. If you&apos;re a client and the change matters to how I handle your information, I&apos;ll also tell you in writing.
          </p>
        </Section>
      </LegalPage>
    </>
  );
}
