import type { Metadata } from 'next';
import Client from './SweepClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.sweep.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
