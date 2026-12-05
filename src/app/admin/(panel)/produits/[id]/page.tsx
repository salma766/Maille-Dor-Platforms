import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { discountPercent, promotionState } from '@/lib/pricing';
import { formatDate, formatPrice } from '@/lib/format';
import { Card, PageHeader, Pill } from '@/components/admin/shared';
import { ProductForm } from '@/components/admin/ProductForm';
import { ActionButton } from '@/components/admin/ui';
import { deleteProduct, deletePromotion } from '../../../actions';

export const metadata: Metadata = { title: 'Modifier le produit' };

const STATE = { active: 'En cours', scheduled: 'Programmée', expired: 'Terminée', inactive: 'Désactivée' } as const;

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const store = getStore();
  const [product, categories] = await Promise.all([store.getProduct(id), store.listCategories()]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/produits" className="text-xs text-brown underline-offset-4 hover:underline">
        ← Tous les produits
      </Link>
      <PageHeader
        title={product.name}
        subtitle={product.visible ? 'Visible sur le site' : 'Masqué du site public'}
        actions={
          product.visible ? (
            <Link href={`/produit/${product.slug}`} target="_blank" className="btn-outline">
              Voir sur le site
            </Link>
          ) : undefined
        }
      />
      <ProductForm key={product.updated_at} product={product} categories={categories} created={sp.cree === '1'} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card title="Promotions de ce produit">
          {product.promotions.length === 0 ? (
            <p className="text-sm text-taupe">Aucune promotion. Ajoutez-en une depuis le bloc « Prix » ci-dessus.</p>
          ) : (
            <ul className="divide-y divide-sand/60">
              {product.promotions.map((p) => {
                const st = promotionState(p);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <strong className="font-medium">{formatPrice(p.promo_price)}</strong> <span className="text-taupe">(−{discountPercent(product.price, p.promo_price)} %)</span>
                      <span className="block text-xs text-taupe">
                        {p.starts_at ? `du ${formatDate(p.starts_at, true)} ` : 'dès maintenant '}
                        {p.ends_at ? `au ${formatDate(p.ends_at, true)}` : 'sans date de fin'}
                      </span>
                    </span>
                    <span className="flex items-center gap-4">
                      <Pill tone={st === 'active' ? 'dark' : st === 'scheduled' ? 'gold' : 'muted'}>{STATE[st]}</Pill>
                      <ActionButton action={deletePromotion.bind(null, p.id)} confirm="Confirmer ?" className="text-xs text-brown hover:underline">
                        Supprimer
                      </ActionButton>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card title="Zone sensible">
          <p className="mb-4 text-sm text-brown">La suppression est définitive. Les commandes passées gardent leur copie du produit. Pour retirer temporairement une pièce, préférez « Visible sur le site ».</p>
          <ActionButton action={deleteProduct.bind(null, product.id)} confirm="Cliquer à nouveau pour supprimer" className="btn-outline border-red-900/40! text-red-900 hover:bg-red-900! hover:text-ivory!">
            Supprimer le produit
          </ActionButton>
        </Card>
      </div>
    </>
  );
}
