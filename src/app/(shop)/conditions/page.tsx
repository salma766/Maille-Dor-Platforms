import type { Metadata } from 'next';
import { getStore } from '@/lib/db';
import { TextPage } from '@/components/shop/TextPage';

export const metadata: Metadata = { title: 'Conditions générales de vente' };

export default async function Page() {
  const s = await getStore().getSettings();
  return <TextPage eyebrow="Informations" title="Conditions générales de vente" text={s.terms_text} />;
}
