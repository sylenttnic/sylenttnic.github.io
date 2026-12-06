import type { Metadata } from 'next';
import Client from './PlaybookClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.playbook.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
