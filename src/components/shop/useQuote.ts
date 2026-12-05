'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart, type CartItem } from './CartProvider';

export type QuoteLine = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  color: string | null;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  lineTotal: number;
};
export type Quote = {
  lines: QuoteLine[];
  removed: string[];
  subtotal: number;
  coupon: { code: string; discount: number } | null;
  couponError: string | null;
  discount: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  total: number;
};

export function linesToItems(lines: QuoteLine[]): CartItem[] {
  return lines.map((l) => ({
    productId: l.productId,
    slug: l.slug,
    name: l.name,
    image: l.image,
    price: l.unitPrice,
    originalPrice: l.originalPrice,
    color: l.color,
    quantity: l.quantity,
  }));
}

/** Demande au serveur le calcul officiel du panier (prix, promotions, coupon, livraison). */
export function useQuote() {
  const cart = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const seq = useRef(0);

  const key = JSON.stringify([cart.items.map((i) => [i.productId, i.color, i.quantity]), cart.coupon]);

  const refresh = useCallback(async () => {
    if (!cart.ready) return;
    const n = ++seq.current;
    setLoading(true);
    try {
      const res = await fetch('/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity, color: i.color })), coupon: cart.coupon }),
      });
      const q = (await res.json().catch(() => null)) as Quote | null;
      if (n !== seq.current) return;
      if (!res.ok || !q || !Array.isArray(q.lines)) {
        setNotice('Impossible de calculer votre total pour le moment. Merci de réessayer.');
        return;
      }
      setQuote(q);
      if (!q.removed?.length) setNotice((prev) => (prev?.startsWith('Certaines') ? prev : null));
      if (q.removed?.length) setNotice('Certaines pièces ne sont plus disponibles et ont été retirées de votre panier.');
      // Aligne le panier local sur le calcul serveur (prix à jour, articles retirés)
      const next = linesToItems(q.lines);
      const changed = JSON.stringify(next.map((i) => [i.productId, i.color, i.quantity, i.price])) !== JSON.stringify(cart.items.map((i) => [i.productId, i.color, i.quantity, i.price]));
      if (changed) cart.sync(next);
    } catch {
      if (n === seq.current) setNotice('Connexion impossible. Vérifiez votre réseau et réessayez.');
    } finally {
      if (n === seq.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, cart.ready]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronisation avec le serveur
    void refresh();
  }, [refresh]);

  return { quote, loading, notice, refresh, setQuote };
}
