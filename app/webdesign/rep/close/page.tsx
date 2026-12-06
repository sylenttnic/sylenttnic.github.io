import type { Metadata } from 'next';
import Client from './CloseClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.close.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
