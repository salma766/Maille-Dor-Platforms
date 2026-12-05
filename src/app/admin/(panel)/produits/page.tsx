import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { priceInfo } from '@/lib/pricing';
import { formatPrice } from '@/lib/format';
import { LABELS } from '@/lib/cards';
import { Card, PageHeader, Pill } from '@/components/admin/shared';
import { Toggle } from '@/components/admin/ui';
import { toggleProduct } from '../../actions';

export const metadata: Metadata = { title: 'Produits' };

const STOCK = { in_stock: 'En stock', made_to_order: 'Sur commande', out_of_stock: 'Épuisé' } as const;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; supprime?: string }> }) {
  await requireAdmin();
  const { q, cat, supprime } = await searchParams;
  const store = getStore();
  const [products, categories] = await Promise.all([store.listProducts(), store.listCategories()]);
  let list = [...products].sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (cat) list = list.filter((p) => (cat === 'aucune' ? !p.category_id : p.category_id === cat));
  if (q) list = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '—';

  return (
    <>
      <PageHeader
        title="Produits"
        subtitle={`${products.length} produits · ${products.filter((p) => p.visible).length} visibles sur le site`}
        actions={
          <Link href="/admin/produits/nouveau" className="btn-primary">
            Nouveau produit
          </Link>
        }
      />
      {supprime && <p className="mb-5 bg-champagne px-4 py-3 text-sm">Produit supprimé. Les commandes passées restent intactes.</p>}
      <Card>
        <form className="mb-5 flex flex-wrap gap-4">
          <input name="q" defaultValue={q} placeholder="Rechercher un produit…" className="flex-1 border-b border-sand bg-transparent py-2 text-sm outline-none focus:border-espresso md:max-w-xs" />
          <select name="cat" defaultValue={cat ?? ''} className="border-b border-sand bg-transparent py-2 text-sm outline-none">
            <option value="">Toutes les catégories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="aucune">Sans catégorie</option>
          </select>
          <button className="text-xs uppercase tracking-[0.18em] underline-offset-4 hover:underline">Filtrer</button>
        </form>
        <div className="-mx-5 overflow-x-auto md:-mx-7">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-sand text-left text-[0.62rem] uppercase tracking-[0.16em] text-taupe">
                <th className="py-3 pl-5 font-normal md:pl-7">Produit</th>
                <th className="py-3 font-normal">Catégorie</th>
                <th className="py-3 font-normal">Prix</th>
                <th className="py-3 font-normal">Disponibilité</th>
                <th className="py-3 text-center font-normal">Visible</th>
                <th className="py-3 text-center font-normal">Nouveauté</th>
                <th className="py-3 pr-5 text-center font-normal md:pr-7">Best-seller</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {list.map((p) => {
                const info = priceInfo(p);
                return (
                  <tr key={p.id} className={p.visible ? 'hover:bg-champagne/30' : 'bg-sand/15 text-espresso/60'}>
                    <td className="py-3 pl-5 md:pl-7">
                      <Link href={`/admin/produits/${p.id}`} className="flex items-center gap-4">
                        <span className="relative h-14 w-11 shrink-0 overflow-hidden bg-champagne">
                          {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="44px" className="object-cover" />}
                        </span>
                        <span>
                          <span className="block font-medium underline-offset-4 hover:underline">{p.name}</span>
                          <span className="mt-1 flex gap-1.5">
                            {p.label && <Pill>{LABELS[p.label]}</Pill>}
                            {!p.visible && <Pill tone="muted">Masqué</Pill>}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 text-brown">{catName(p.category_id)}</td>
                    <td className="py-3">
                      {info.onSale ? (
                        <>
                          <s className="text-taupe">{formatPrice(info.original)}</s> <span>{formatPrice(info.price)}</span> <Pill tone="gold">−{info.percent} %</Pill>
                        </>
                      ) : (
                        formatPrice(p.price)
                      )}
                    </td>
                    <td className="py-3 text-brown">{STOCK[p.stock_status]}</td>
                    <td className="py-3 text-center">
                      <Toggle on={p.visible} action={toggleProduct.bind(null, p.id, 'visible')} label="Visible sur le site" />
                    </td>
                    <td className="py-3 text-center">
                      <Toggle on={p.is_new} action={toggleProduct.bind(null, p.id, 'is_new')} label="Nouveauté" />
                    </td>
                    <td className="py-3 pr-5 text-center md:pr-7">
                      <Toggle on={p.is_bestseller} action={toggleProduct.bind(null, p.id, 'is_bestseller')} label="Best-seller" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
