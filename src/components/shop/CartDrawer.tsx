'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { useCart } from './CartProvider';
import { CloseIcon } from './Icons';
import { cn, formatPrice } from '@/lib/format';
import { QuantityStepper } from './QuantityStepper';

/** Panneau latéral qui s'ouvre après un ajout au panier. */
export function CartDrawer() {
  const { items, drawerOpen, setDrawerOpen, subtotal, setQuantity, remove } = useCart();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDrawerOpen]);

  // Bloque le défilement de la page derrière le panneau ouvert
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  return (
    <div className={cn('fixed inset-0 z-[60]', drawerOpen ? '' : 'pointer-events-none')} aria-hidden={!drawerOpen} inert={!drawerOpen}>
      <div
        className={cn('absolute inset-0 bg-espresso/25 transition-opacity duration-500', drawerOpen ? 'opacity-100' : 'opacity-0')}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        role="dialog"
        aria-label="Votre panier"
        className={cn(
          'absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-ivory shadow-[-20px_0_60px_rgba(51,40,32,0.08)] transition-transform duration-700',
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        )}
        style={{ transitionTimingFunction: 'cubic-bezier(0.22,0.61,0.36,1)' }}
      >
        <div className="flex items-center justify-between border-b border-sand/60 px-7 py-6">
          <p className="font-serif text-2xl">Votre panier</p>
          <button onClick={() => setDrawerOpen(false)} aria-label="Fermer le panier" className="-mr-2 p-2" tabIndex={drawerOpen ? 0 : -1}>
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
            <p className="font-serif text-2xl italic text-brown">Votre panier est vide.</p>
            <Link href="/boutique" className="btn-outline" onClick={() => setDrawerOpen(false)} tabIndex={drawerOpen ? 0 : -1}>
              Découvrir la boutique
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-sand/50 overflow-y-auto px-7">
              {items.map((it) => (
                <li key={`${it.productId}-${it.color}`} className="flex gap-5 py-6">
                  <Link href={`/produit/${it.slug}`} onClick={() => setDrawerOpen(false)} className="relative h-28 w-22 shrink-0 overflow-hidden bg-champagne" tabIndex={drawerOpen ? 0 : -1}>
                    {it.image && <Image src={it.image} alt={it.name} fill sizes="88px" className="object-cover" />}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/produit/${it.slug}`} onClick={() => setDrawerOpen(false)} className="font-serif text-lg leading-tight" tabIndex={drawerOpen ? 0 : -1}>
                        {it.name}
                      </Link>
                      <p className="whitespace-nowrap text-sm">{formatPrice(it.price * it.quantity)}</p>
                    </div>
                    {it.color && <p className="mt-1 text-xs text-taupe">{it.color}</p>}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QuantityStepper value={it.quantity} onChange={(q) => setQuantity(it.productId, it.color, q)} small />
                      <button className="text-[0.65rem] uppercase tracking-[0.2em] text-taupe hover:text-espresso" onClick={() => remove(it.productId, it.color)} tabIndex={drawerOpen ? 0 : -1}>
                        Retirer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-sand/60 bg-linen-texture px-7 py-7">
              <div className="flex items-baseline justify-between">
                <span className="eyebrow">Sous-total</span>
                <span className="font-serif text-2xl">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-taupe">Codes promo et livraison calculés à l’étape suivante.</p>
              <div className="mt-6 grid gap-3">
                <Link href="/commande" className="btn-primary w-full" onClick={() => setDrawerOpen(false)} tabIndex={drawerOpen ? 0 : -1}>
                  Passer commande
                </Link>
                <Link href="/panier" className="btn-outline w-full" onClick={() => setDrawerOpen(false)} tabIndex={drawerOpen ? 0 : -1}>
                  Voir le panier
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
