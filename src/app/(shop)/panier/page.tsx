'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/components/shop/CartProvider';
import { useQuote } from '@/components/shop/useQuote';
import { CouponField, Totals } from '@/components/shop/OrderSummary';
import { QuantityStepper } from '@/components/shop/QuantityStepper';
import { formatPrice } from '@/lib/format';

export default function CartPage() {
  const cart = useCart();
  const { quote, loading, notice } = useQuote();

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-28 md:px-10">
      <header className="py-14 text-center md:py-20">
        <p className="eyebrow">Votre sélection</p>
        <h1 className="mt-4 text-5xl md:text-6xl">Panier</h1>
      </header>

      {cart.ready && cart.items.length === 0 ? (
        <div className="flex flex-col items-center gap-7 py-16 text-center">
          <p className="font-serif text-3xl italic text-brown">Votre panier attend sa première pièce.</p>
          <Link href="/boutique" className="btn-primary">
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-20">
          <div>
            {notice && <p className="mb-6 border border-sand bg-champagne/50 px-5 py-4 text-sm text-brown">{notice}</p>}
            <div className="hidden grid-cols-[1fr_140px_120px] border-b border-sand pb-4 text-[0.62rem] uppercase tracking-[0.22em] text-taupe md:grid">
              <span>Pièce</span>
              <span className="text-center">Quantité</span>
              <span className="text-right">Total</span>
            </div>
            <ul className="divide-y divide-sand/70">
              {cart.items.map((it) => {
                const onSale = it.originalPrice > it.price;
                return (
                  <li key={`${it.productId}-${it.color}`} className="grid grid-cols-[96px_1fr] gap-5 py-7 md:grid-cols-[1fr_140px_120px] md:items-center md:gap-0">
                    <div className="contents md:flex md:items-center md:gap-6">
                      <Link href={`/produit/${it.slug}`} className="relative block aspect-[4/5] w-24 overflow-hidden bg-champagne md:w-28">
                        {it.image && <Image src={it.image} alt={it.name} fill sizes="112px" className="object-cover" />}
                      </Link>
                      <div className="flex flex-col gap-1.5">
                        <Link href={`/produit/${it.slug}`} className="font-serif text-xl leading-tight">
                          {it.name}
                        </Link>
                        {it.color && <span className="text-xs text-taupe">Coloris : {it.color}</span>}
                        <span className="text-sm">
                          {onSale && <s className="mr-2 text-taupe">{formatPrice(it.originalPrice)}</s>}
                          {formatPrice(it.price)}
                        </span>
                        <div className="mt-3 flex items-center gap-5 md:hidden">
                          <QuantityStepper small value={it.quantity} onChange={(q) => cart.setQuantity(it.productId, it.color, q)} />
                          <button onClick={() => cart.remove(it.productId, it.color)} className="text-[0.62rem] uppercase tracking-[0.2em] text-taupe">
                            Retirer
                          </button>
                        </div>
                        <button onClick={() => cart.remove(it.productId, it.color)} className="mt-2 hidden self-start text-[0.62rem] uppercase tracking-[0.2em] text-taupe hover:text-espresso md:block">
                          Retirer
                        </button>
                      </div>
                    </div>
                    <div className="hidden justify-center md:flex">
                      <QuantityStepper small value={it.quantity} onChange={(q) => cart.setQuantity(it.productId, it.color, q)} />
                    </div>
                    <p className="hidden text-right md:block">{formatPrice(it.price * it.quantity)}</p>
                  </li>
                );
              })}
            </ul>
            <Link href="/boutique" className="link-underline mt-8 inline-block text-[0.66rem] uppercase tracking-[0.22em]">
              Continuer mes achats
            </Link>
          </div>

          <aside className="h-fit bg-linen-texture p-7 md:p-9 lg:sticky lg:top-[120px]">
            <h2 className="font-serif text-2xl">Récapitulatif</h2>
            <div className="my-7">
              <CouponField quote={quote} />
            </div>
            <Totals quote={quote} loading={loading} />
            <Link href="/commande" className={`btn-primary mt-8 w-full ${!quote?.lines.length ? 'pointer-events-none opacity-40' : ''}`}>
              Passer commande
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
