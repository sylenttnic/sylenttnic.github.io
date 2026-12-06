import type { Metadata } from 'next';
import Client from './RequestsClient';
import { REQ_WORDS } from '../../rep/requests/words';

export const metadata: Metadata = { title: REQ_WORDS.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
