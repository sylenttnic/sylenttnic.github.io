import type { Metadata } from 'next';
import Client from './NumbersClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.numbers.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
