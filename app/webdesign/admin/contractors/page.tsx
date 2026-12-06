import type { Metadata } from 'next';
import Client from './ContractorsClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.contractors.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
