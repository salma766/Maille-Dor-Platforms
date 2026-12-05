import type { Metadata } from 'next';
import { getStore } from '@/lib/db';
import { TextPage } from '@/components/shop/TextPage';

export const metadata: Metadata = { title: 'Politique de confidentialité' };

export default async function Page() {
  const s = await getStore().getSettings();
  return <TextPage eyebrow="Informations" title="Politique de confidentialité" text={s.privacy_text} />;
}
