import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { shopProducts, type ShopFilter, type ShopSort } from '@/lib/catalog';
import { toCard } from '@/lib/cards';
import { ProductCard } from '@/components/shop/ProductCard';
import { Reveal } from '@/components/shop/Reveal';
import { SortSelect } from '@/components/shop/SortSelect';
import { cn } from '@/lib/format';

export const metadata: Metadata = { title: 'Boutique', description: 'Tous les sacs en crochet faits main MAILLE D’OR.' };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filter: ShopFilter = {
    categorie: one(sp.categorie),
    q: one(sp.q)?.slice(0, 80),
    tri: (one(sp.tri) as ShopSort) || 'selection',
    promo: one(sp.promo) === '1',
    vue: one(sp.vue) === 'nouveautes' ? 'nouveautes' : one(sp.vue) === 'meilleures-ventes' ? 'meilleures-ventes' : undefined,
  };
  const { categories, category, products } = await shopProducts(filter);
  if (filter.categorie && !category) notFound();
  const cards = products.map(toCard);

  const href = (patch: Partial<Record<'categorie' | 'promo' | 'vue' | 'q' | 'tri', string | undefined>>) => {
    const params = new URLSearchParams();
    const merged = {
      categorie: filter.categorie,
      promo: filter.promo ? '1' : undefined,
      vue: filter.vue,
      q: filter.q,
      tri: filter.tri !== 'selection' ? filter.tri : undefined,
      ...patch,
    };
    Object.entries(merged).forEach(([k, v]) => v && params.set(k, v));
    const s = params.toString();
    return `/boutique${s ? `?${s}` : ''}`;
  };

  const title = filter.q
    ? `« ${filter.q} »`
    : category?.name ?? (filter.vue === 'nouveautes' ? 'Nouveautés' : filter.vue === 'meilleures-ventes' ? 'Meilleures ventes' : filter.promo ? 'Promotions' : 'Tous les sacs');
  const allActive = !filter.categorie && !filter.promo && !filter.vue;

  const chips = [
    { label: 'Tous les sacs', href: href({ categorie: undefined, promo: undefined, vue: undefined }), active: allActive },
    { label: 'Nouveautés', href: href({ categorie: undefined, promo: undefined, vue: 'nouveautes' }), active: filter.vue === 'nouveautes' },
    { label: 'Meilleures ventes', href: href({ categorie: undefined, promo: undefined, vue: 'meilleures-ventes' }), active: filter.vue === 'meilleures-ventes' },
    ...categories.map((c) => ({ label: c.name, href: href({ categorie: c.slug, promo: undefined, vue: undefined }), active: filter.categorie === c.slug })),
    { label: 'Promotions', href: href({ categorie: undefined, promo: '1', vue: undefined }), active: !!filter.promo },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 md:px-10">
      <header className="flex flex-col items-center py-16 text-center md:py-24">
        <p className="eyebrow">{filter.q ? 'Recherche' : 'La boutique'}</p>
        <h1 className="mt-5 text-5xl md:text-7xl">{title}</h1>
        {category?.description && <p className="mt-5 max-w-lg font-serif text-xl italic text-brown">{category.description}</p>}
      </header>

      {/* Filtres */}
      <div className="sticky top-[72px] z-30 -mx-5 border-y border-sand/60 bg-ivory/95 px-5 backdrop-blur-sm md:top-[88px] md:-mx-10 md:px-10">
        <div className="flex items-center justify-between gap-6 py-3.5">
          <nav className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Filtrer par catégorie">
            {chips.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                scroll={false}
                aria-current={c.active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap px-3.5 py-2 text-[0.66rem] uppercase tracking-[0.18em] transition-colors',
                  c.active ? 'bg-espresso text-ivory' : 'text-brown hover:text-espresso'
                )}
              >
                {c.label}
              </Link>
            ))}
          </nav>
          <div className="hidden shrink-0 items-center gap-6 md:flex">
            <form action="/boutique" className="flex items-center border-b border-sand focus-within:border-espresso">
              {filter.categorie && <input type="hidden" name="categorie" value={filter.categorie} />}
              <input name="q" defaultValue={filter.q} type="search" placeholder="Rechercher" className="w-36 bg-transparent py-1.5 text-sm outline-none placeholder:text-taupe" aria-label="Rechercher par nom" />
            </form>
            <SortSelect value={filter.tri ?? 'selection'} />
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 pb-3 md:hidden">
          <form action="/boutique" className="flex flex-1 items-center border-b border-sand">
            <input name="q" defaultValue={filter.q} type="search" placeholder="Rechercher une pièce" className="w-full bg-transparent py-1.5 text-sm outline-none placeholder:text-taupe" aria-label="Rechercher par nom" />
          </form>
          <SortSelect value={filter.tri ?? 'selection'} />
        </div>
      </div>

      <p className="py-8 text-[0.68rem] uppercase tracking-[0.2em] text-taupe">
        {cards.length} pièce{cards.length > 1 ? 's' : ''}
      </p>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center gap-6 py-24 text-center">
          <p className="font-serif text-3xl italic text-brown">Aucune pièce ne correspond à votre recherche.</p>
          <Link href="/boutique" className="btn-outline">
            Voir toute la boutique
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-14 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
          {cards.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 80}>
              <ProductCard p={p} priority={i < 4} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
