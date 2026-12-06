import type { Metadata } from 'next';
import HomeClient from './HomeClient';
import { WORDS } from './words';

export const metadata: Metadata = {
  title: WORDS.signin.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <HomeClient />;
}
