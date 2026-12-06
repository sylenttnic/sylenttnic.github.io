import type { Metadata, Viewport } from 'next';
import { WORDS } from './words';

// The contractor portal (W529, owner-decisions row 135). Noindex on every page, never in the sitemap, never linked from a
// public page; installable (the manifest and the shell-only service worker live in public/webdesign/rep/).
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  manifest: '/webdesign/rep/manifest.webmanifest',
  appleWebApp: { capable: true, title: WORDS.app.short_name, statusBarStyle: 'default' },
  icons: { icon: '/webdesign/rep/icon-192.png', apple: '/webdesign/rep/icon-192.png' },
};

export const viewport: Viewport = { themeColor: '#1E2E3D' };

export default function RepLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
