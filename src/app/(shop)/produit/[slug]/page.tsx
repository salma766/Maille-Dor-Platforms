import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicProductBySlug, isPurchasable } from '@/lib/catalog';
import { priceInfo } from '@/lib/pricing';
import { toCard, LABELS } from '@/lib/cards';
import { formatDate, formatPrice } from '@/lib/format';
import { ProductGallery } from '@/components/shop/ProductGallery';
import { AddToCart } from '@/components/shop/AddToCart';
import { ProductCard } from '@/components/shop/ProductCard';
import { Reveal } from '@/components/shop/Reveal';

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await publicProductBySlug((await params).slug);
  if (!data) return { title: 'Pièce introuvable' };
  return {
    title: data.product.name,
    description: data.product.short_description,
    openGraph: { images: data.product.images[0] ? [{ url: data.product.images[0].url }] : undefined },
  };
}

const STOCK: Record<string, string> = {
  in_stock: 'Disponible, expédiée sous 2 à 5 jours',
  made_to_order: 'Réalisée sur commande, sous 10 à 15 jours',
  out_of_stock: 'Momentanément indisponible',
};

export default async function ProductPage({ params }: { params: Params }) {
  const data = await publicProductBySlug((await params).slug);
  if (!data) notFound();
  const { product: p, category, related } = data;
  const info = priceInfo(p);
  const purchasable = isPurchasable(p);
  const label = info.onSale ? `−${info.percent} %` : p.label ? LABELS[p.label] : null;

  return (
    <>
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <nav className="py-6 text-[0.62rem] uppercase tracking-[0.2em] text-taupe" aria-label="Fil d’Ariane">
          <Link href="/boutique" className="hover:text-espresso">
            Boutique
          </Link>
          {category && (
            <>
              <span className="mx-3">/</span>
              <Link href={`/boutique?categorie=${category.slug}`} className="hover:text-espresso">
                {category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-10 pb-24 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-14 lg:gap-20">
          <ProductGallery images={p.images} name={p.name} />

          <div className="md:sticky md:top-[120px] md:self-start md:py-4">
            {label && <p className="eyebrow mb-4 text-gold">{label}</p>}
            <h1 className="text-[2.6rem] leading-[1.05] md:text-[3.4rem]">{p.name}</h1>
            <p className="mt-4 font-serif text-xl italic text-brown">{p.short_description}</p>

            <div className="mt-7 flex items-baseline gap-4 text-xl">
              {info.onSale && <s className="text-base text-taupe">{formatPrice(info.original)}</s>}
              <span>{formatPrice(info.price)}</span>
            </div>
            {info.onSale && info.promoEndsAt && <p className="mt-2 text-xs text-taupe">Offre valable jusqu’au {formatDate(info.promoEndsAt)}</p>}

            <div className="mt-8 h-px bg-sand/70" />

            <AddToCart
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                image: p.images[0]?.url ?? null,
                price: info.price,
                originalPrice: info.original,
                colors: p.colors,
              }}
              purchasable={purchasable}
            />

            <p className="mt-5 flex items-center gap-3 text-[0.8rem] text-brown">
              <span className={`h-1.5 w-1.5 rounded-full ${p.stock_status === 'out_of_stock' ? 'bg-taupe' : 'bg-gold'}`} />
              {STOCK[p.stock_status]}
            </p>

            <div className="mt-10 divide-y divide-sand/70 border-y border-sand/70">
              <Detail title="Description" open>
                <div className="prose-luxe text-[0.92rem]">
                  {p.description.split(/\n{2,}/).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              </Detail>
              {p.dimensions && (
                <Detail title="Dimensions">
                  <p className="text-[0.92rem] text-brown">{p.dimensions}</p>
                </Detail>
              )}
              {p.materials && (
                <Detail title="Matières et entretien">
                  <p className="text-[0.92rem] leading-relaxed text-brown">{p.materials}</p>
                  <p className="mt-3 text-[0.85rem] leading-relaxed text-taupe">
                    Nettoyer délicatement à la main, sécher à plat à l’abri du soleil. Ranger rembourré de papier de soie pour garder son volume.
                  </p>
                </Detail>
              )}
              <Detail title="Livraison et paiement">
                <p className="text-[0.92rem] leading-relaxed text-brown">
                  Livraison partout en Tunisie. Votre commande est confirmée par téléphone, puis réglée à la livraison.{' '}
                  <Link href="/livraison" className="underline underline-offset-4">
                    En savoir plus
                  </Link>
                </p>
              </Detail>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-champagne/45 py-20 md:py-28">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 text-center">
              <p className="eyebrow">À découvrir aussi</p>
              <h2 className="mt-4 text-4xl md:text-5xl">Pièces assorties</h2>
            </Reveal>
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
              {related.map(toCard).map((c, i) => (
                <Reveal key={c.id} delay={i * 80}>
                  <ProductCard p={c} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function Detail({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group py-5" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between text-[0.68rem] uppercase tracking-[0.22em] [&::-webkit-details-marker]:hidden">
        {title}
        <span className="relative h-3 w-3">
          <span className="absolute left-0 top-1/2 h-px w-3 bg-espresso" />
          <span className="absolute left-0 top-1/2 h-px w-3 rotate-90 bg-espresso transition-transform duration-300 group-open:rotate-0" />
        </span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}
