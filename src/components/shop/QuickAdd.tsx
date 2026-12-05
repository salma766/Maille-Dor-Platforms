'use client';

import type { ProductCardData } from '@/lib/cards';
import { useCart } from './CartProvider';
import { PlusIcon } from './Icons';

/** Ajout rapide depuis une carte produit : visible au survol sur ordinateur, en pastille sur mobile. */
export function QuickAdd({ p }: { p: ProductCardData }) {
  const { add } = useCart();
  return (
    <button
      type="button"
      onClick={() =>
        add({ productId: p.id, slug: p.slug, name: p.name, image: p.image, price: p.price, originalPrice: p.original, color: p.defaultColor })
      }
      className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-ivory/90 text-espresso shadow-sm backdrop-blur-sm transition-all duration-500 hover:bg-espresso hover:text-ivory md:inset-x-4 md:bottom-4 md:h-11 md:w-auto md:translate-y-2 md:rounded-none md:opacity-0 md:shadow-none md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      aria-label={`Ajouter ${p.name} au panier`}
    >
      <PlusIcon className="h-4 w-4 md:hidden" />
      <span className="hidden text-[0.62rem] uppercase tracking-[0.22em] md:inline">Ajouter au panier</span>
    </button>
  );
}
