'use client';

import { useState } from 'react';
import { formatPrice } from '@/lib/format';
import { useCart } from './CartProvider';
import type { Quote } from './useQuote';

export function CouponField({ quote }: { quote: Quote | null }) {
  const { coupon, setCoupon } = useCart();
  const [value, setValue] = useState('');
  if (coupon && quote?.coupon) {
    return (
      <div className="flex items-center justify-between text-sm">
        <span>
          Code <strong className="font-medium tracking-wider">{quote.coupon.code}</strong> appliqué
        </span>
        <button className="text-[0.62rem] uppercase tracking-[0.2em] text-taupe hover:text-espresso" onClick={() => setCoupon(null)}>
          Retirer
        </button>
      </div>
    );
  }
  return (
    <div>
      <form
        className="flex items-center border-b border-sand focus-within:border-espresso"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) setCoupon(value.trim().toUpperCase());
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Code promo"
          aria-label="Code promo"
          className="w-full bg-transparent py-3 text-sm uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-taupe"
        />
        <button type="submit" className="py-3 pl-4 text-[0.62rem] uppercase tracking-[0.22em]">
          Appliquer
        </button>
      </form>
      {coupon && quote?.couponError && (
        <p className="mt-2 flex items-center justify-between text-xs text-brown">
          {quote.couponError}
          <button className="underline" onClick={() => setCoupon(null)}>
            Effacer
          </button>
        </p>
      )}
    </div>
  );
}

export function Totals({ quote, loading }: { quote: Quote | null; loading?: boolean }) {
  if (!quote) return <div className="h-40 animate-pulse bg-champagne/40" />;
  const remaining = quote.freeDeliveryThreshold > 0 ? quote.freeDeliveryThreshold - (quote.subtotal - quote.discount) : 0;
  return (
    <dl className={`space-y-3 text-sm transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <div className="flex justify-between">
        <dt className="text-brown">Sous-total</dt>
        <dd>{formatPrice(quote.subtotal)}</dd>
      </div>
      {quote.coupon && (
        <div className="flex justify-between text-brown">
          <dt>Remise ({quote.coupon.code})</dt>
          <dd>−{formatPrice(quote.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-brown">Livraison</dt>
        <dd>{quote.deliveryFee === 0 ? 'Offerte' : formatPrice(quote.deliveryFee)}</dd>
      </div>
      {remaining > 0 && quote.deliveryFee > 0 && (
        <p className="text-xs italic text-taupe">Plus que {formatPrice(remaining)} pour profiter de la livraison offerte.</p>
      )}
      <div className="flex items-baseline justify-between border-t border-sand pt-4">
        <dt className="eyebrow">Total</dt>
        <dd className="font-serif text-[1.9rem] leading-none">{formatPrice(quote.total)}</dd>
      </div>
      <p className="text-xs text-taupe">Paiement à la livraison, après confirmation par téléphone.</p>
    </dl>
  );
}
