import type { Metadata } from 'next';
import Client from './PayoutsClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.payouts.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
