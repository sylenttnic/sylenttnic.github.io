import type { Metadata } from 'next';
import Client from './SettingsClient';
import { WORDS } from '../words';

export const metadata: Metadata = { title: WORDS.settings.meta_title, robots: { index: false, follow: false } };

export default function Page() {
  return <Client />;
}
