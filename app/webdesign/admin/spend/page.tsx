import type { Metadata } from 'next';
import Client from './SpendClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.spend.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
