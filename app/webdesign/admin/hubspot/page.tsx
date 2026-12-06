import type { Metadata } from 'next';
import Client from './HubspotClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.hubspot.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
