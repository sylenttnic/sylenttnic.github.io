"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logo from "@/assets/img/logo.webp";
import { Linkedin, Instagram, Facebook } from "lucide-react";
import { PHONE, SECOND_OPINION_PATH } from "@/lib/offer";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const pathname = usePathname();
  const isWebDesign = pathname?.startsWith("/webdesign");

  return (
    <footer className="bg-paper border-t border-ink/10 py-20 text-ink/60">
      <div className="container mx-auto px-4 flex flex-col items-center">
        <div className="mb-10 relative w-full max-w-[22rem] h-28 opacity-60 hover:opacity-80 transition-opacity duration-500">
          <Image
            src={logo}
            alt="Sylentt Partners Logo"
            fill
            className="object-contain"
          />
        </div>
        <div className="flex items-center justify-center gap-2 mb-8">
          {[
            { href: "https://www.linkedin.com/in/nic-aslett/", label: "LinkedIn", Icon: Linkedin },
            { href: "https://www.instagram.com/sylenttpartners/", label: "Instagram", Icon: Instagram },
            { href: "https://www.facebook.com/sylenttpartners/", label: "Facebook", Icon: Facebook },
          ].map(({ href, label, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-full text-ink/60 transition-all hover:text-accent hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              aria-label={label}
            >
              <Icon className="w-5 h-5" />
            </a>
          ))}
        </div>

        {isWebDesign && (
          <div className="flex flex-wrap items-center justify-center gap-6 mb-8 text-sm font-sans">
            <Link
              href="/webdesign/terms"
              className="hover:text-ink transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Terms of Service
            </Link>
            <Link
              href="/webdesign/privacy"
              className="hover:text-ink transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Privacy Policy
            </Link>
            <Link
              href="/webdesign/refunds"
              className="hover:text-ink transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Refund Policy
            </Link>
          </div>
        )}

        <div className="text-center text-sm font-sans space-y-2">
          <p>&copy; {currentYear} Sylentt Partners. All Rights Reserved.</p>
          <p>
            {isWebDesign ? (
              <>
                <a
                  href="mailto:support@sylentt.com"
                  className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  support@sylentt.com
                </a>
              </>
            ) : (
              <>
                Based in Cache Valley, Utah &middot;{" "}
                <a
                  href="mailto:contact@sylentt.com"
                  className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  contact@sylentt.com
                </a>
                {PHONE && (
                  <>
                    {" "}&middot;{" "}
                    <a
                      href={`tel:${PHONE.tel}`}
                      className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                    >
                      {PHONE.display}
                    </a>
                  </>
                )}
                {" "}&middot;{" "}
                <Link
                  href={SECOND_OPINION_PATH}
                  className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  A second opinion
                </Link>
                {/* The main site's only link to the web design plan. Keep it
                    here: the repositioning brief allows web design in the
                    footer and nowhere else on the main site, and
                    scripts/check-copy.mjs enforces that. */}
                {" "}&middot;{" "}
                <Link
                  href="/webdesign/"
                  className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  Web design
                </Link>
              </>
            )}
          </p>
          {/* The main site's own policies. /webdesign/ pages show theirs in
              the row above instead, so these links stay off those pages. */}
          {!isWebDesign && (
            <p>
              <Link
                href="/terms/"
                className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                Terms of Service
              </Link>
              {" "}&middot;{" "}
              <Link
                href="/privacy/"
                className="rounded-sm underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                Privacy Policy
              </Link>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
