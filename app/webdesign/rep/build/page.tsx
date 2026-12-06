import type { Metadata } from 'next';
import Client from './BuildClient';
import { WORDS } from '../words';

export const metadata: Metadata = {
  title: WORDS.build.meta_title,
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Client />;
}
