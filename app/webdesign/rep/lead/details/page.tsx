import type { Metadata } from 'next';
import Client from './DetailsClient';
import { WORDS } from '../../words';

export const metadata: Metadata = {
  title: WORDS.details.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
