import type { Metadata } from 'next';
import Client from './SalesClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.sales.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
