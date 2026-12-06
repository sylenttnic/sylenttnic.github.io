import type { Metadata, Viewport } from 'next';

// Nic's admin pages (W530, owner-decisions row 135; PLAN section 2). Noindex on every page, never in the sitemap, never
// linked from a public page. Every read and write is the reps Worker's, behind its admin role; the pages hold no data.
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };
export const viewport: Viewport = { themeColor: '#1E2E3D', width: 'device-width', initialScale: 1, maximumScale: 5, userScalable: true };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
