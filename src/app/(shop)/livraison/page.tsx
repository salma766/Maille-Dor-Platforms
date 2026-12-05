import type { Metadata } from 'next';
import { getStore } from '@/lib/db';
import { TextPage } from '@/components/shop/TextPage';

export const metadata: Metadata = { title: 'Livraison et retours' };

export default async function Page() {
  const s = await getStore().getSettings();
  return <TextPage eyebrow="Service client" title="Livraison et retours" text={s.delivery_info} />;
}
