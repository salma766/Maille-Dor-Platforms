import Image from 'next/image';
import Link from 'next/link';
import { LABELS, type ProductCardData } from '@/lib/cards';
import { formatPrice } from '@/lib/format';
import { QuickAdd } from './QuickAdd';

export function Price({ price, original, onSale, className = '' }: { price: number; original: number; onSale: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-2.5 ${className}`}>
      {onSale && (
        <s className="text-taupe decoration-taupe/60" aria-label={`Prix initial ${formatPrice(original)}`}>
          {formatPrice(original)}
        </s>
      )}
      <span className={onSale ? 'text-brown' : ''}>{formatPrice(price)}</span>
    </span>
  );
}

export function ProductCard({ p, priority = false }: { p: ProductCardData; priority?: boolean }) {
  const badge = p.onSale ? `−${p.percent} %` : p.label ? LABELS[p.label] : null;
  return (
    <article className="group relative">
      <div className="relative aspect-[4/5] overflow-hidden bg-champagne">
        <Link href={`/produit/${p.slug}`} className="absolute inset-0" aria-label={p.name}>
          {p.image && (
            <Image
              src={p.image}
              alt={p.imageAlt}
              fill
              preload={priority}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.04]"
            />
          )}
          {p.hoverImage && (
            <Image
              src={p.hoverImage}
              alt=""
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          )}
        </Link>
          {badge && (
            <span className="pointer-events-none absolute left-3 top-3 bg-ivory/90 px-2.5 py-1.5 text-[0.58rem] uppercase tracking-[0.2em] text-espresso backdrop-blur-sm md:left-4 md:top-4">
              {badge}
            </span>
          )}
          {!p.purchasable && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-ivory/85 py-2.5 text-center text-[0.6rem] uppercase tracking-[0.25em] text-brown">Victime de son succès</span>
          )}
        {p.purchasable && <QuickAdd p={p} />}
      </div>
      <div className="mt-4 flex flex-col items-start gap-1.5 md:mt-5">
        <Link href={`/produit/${p.slug}`}>
          <h3 className="font-serif text-[1.15rem] leading-tight md:text-[1.3rem]">{p.name}</h3>
        </Link>
        <Price price={p.price} original={p.original} onSale={p.onSale} className="text-[0.82rem] tracking-wide" />
        {p.colors.length > 1 && (
          <span className="mt-1 flex gap-1.5" aria-label={`${p.colors.length} coloris`}>
            {p.colors.map((c) => (
              <span key={c.name} title={c.name} className="h-2.5 w-2.5 rounded-full ring-1 ring-sand" style={{ background: c.hex }} />
            ))}
          </span>
        )}
      </div>
    </article>
  );
}
