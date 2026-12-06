import type { Metadata } from 'next';
import Client from './HomeClient';
import { WORDS } from './words';

export const metadata: Metadata = { title: WORDS.home.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
