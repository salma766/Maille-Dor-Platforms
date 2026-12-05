import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { PageHeader } from '@/components/admin/shared';
import { ProductForm } from '@/components/admin/ProductForm';

export const metadata: Metadata = { title: 'Nouveau produit' };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getStore().listCategories();
  return (
    <>
      <Link href="/admin/produits" className="text-xs text-brown underline-offset-4 hover:underline">← Tous les produits</Link>
      <PageHeader title="Nouveau produit" />
      <ProductForm categories={categories} />
    </>
  );
}
