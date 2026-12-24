import type { Metadata, Viewport } from 'next';
import { WORDS } from './words';

// The contractor portal (W529, owner-decisions row 135). Noindex on every page, never in the sitemap, never linked from a
// public page; installable (the manifest and the shell-only service worker live in public/webdesign/rep/).
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  manifest: '/webdesign/rep/manifest.webmanifest',
  // Next 16 writes only mobile-web-app-capable; older iPhones read Apple's name.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  appleWebApp: { capable: true, title: WORDS.app.short_name, statusBarStyle: 'default' },
  icons: { icon: '/webdesign/rep/icon-192.png', apple: '/webdesign/rep/icon-192.png' },
};

// The root layout caps zoom (maximumScale 1); a work tool read outdoors must let him zoom (WCAG 1.4.4).
export const viewport: Viewport = { themeColor: '#1E2E3D', width: 'device-width', initialScale: 1, maximumScale: 5, userScalable: true };

export default function RepLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
