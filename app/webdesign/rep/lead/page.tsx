import type { Metadata } from 'next';
import Client from './LeadClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.lead.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
