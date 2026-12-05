import type { Coupon, Product, Promotion } from './types';
import { roundMoney } from './format';

export function promotionState(p: Promotion, now = new Date()): 'active' | 'scheduled' | 'expired' | 'inactive' {
  if (!p.active) return 'inactive';
  if (p.ends_at && new Date(p.ends_at) <= now) return 'expired';
  if (p.starts_at && new Date(p.starts_at) > now) return 'scheduled';
  return 'active';
}

/** Promotion en cours la plus avantageuse, s'il y en a une valide. */
export function activePromotion(product: Product, now = new Date()): Promotion | null {
  const live = product.promotions.filter(
    (p) => promotionState(p, now) === 'active' && p.promo_price > 0 && p.promo_price < product.price
  );
  if (!live.length) return null;
  return live.reduce((best, p) => (p.promo_price < best.promo_price ? p : best));
}

export type PriceInfo = {
  price: number;
  original: number;
  onSale: boolean;
  percent: number;
  promoEndsAt: string | null;
};

export function priceInfo(product: Product, now = new Date()): PriceInfo {
  const promo = activePromotion(product, now);
  if (!promo) return { price: product.price, original: product.price, onSale: false, percent: 0, promoEndsAt: null };
  return {
    price: promo.promo_price,
    original: product.price,
    onSale: true,
    percent: discountPercent(product.price, promo.promo_price),
    promoEndsAt: promo.ends_at,
  };
}

/** 120 → 95 = -21 % */
export function discountPercent(original: number, promo: number): number {
  if (original <= 0) return 0;
  return Math.round(((original - promo) / original) * 100);
}

export type CouponCheck = { ok: true; discount: number } | { ok: false; reason: string };

export function checkCoupon(coupon: Coupon | null, subtotal: number, now = new Date()): CouponCheck {
  if (!coupon || !coupon.active) return { ok: false, reason: 'Ce code n’est pas valide.' };
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return { ok: false, reason: 'Ce code n’est pas encore actif.' };
  if (coupon.ends_at && new Date(coupon.ends_at) <= now) return { ok: false, reason: 'Ce code a expiré.' };
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses)
    return { ok: false, reason: 'Ce code a atteint sa limite d’utilisation.' };
  if (coupon.min_order !== null && subtotal < coupon.min_order)
    return { ok: false, reason: `Ce code s’applique dès ${coupon.min_order} TND d’achat.` };
  const raw = coupon.type === 'percent' ? (subtotal * Math.min(coupon.value, 100)) / 100 : coupon.value;
  return { ok: true, discount: roundMoney(Math.min(Math.max(raw, 0), subtotal)) };
}
