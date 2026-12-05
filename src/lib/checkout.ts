import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getStore } from './db';
import { isPurchasable, publicCatalog } from './catalog';
import { checkCoupon, priceInfo } from './pricing';
import { roundMoney } from './format';
import type { Coupon, Order, OrderItem } from './types';
import { notifyNewOrder } from './notify';

export const cartInputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(20),
        color: z.string().max(60).nullable().optional(),
      })
    )
    .max(50),
  coupon: z.string().trim().max(40).nullable().optional(),
});
export type CartInput = z.infer<typeof cartInputSchema>;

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
  /** Articles retirés car masqués, supprimés ou indisponibles */
  removed: string[];
  subtotal: number;
  coupon: { code: string; discount: number } | null;
  couponError: string | null;
  discount: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  total: number;
};

/** Calcul serveur de référence : prix, promotions, coupon et livraison. Le navigateur n'est jamais cru sur parole. */
export async function quoteCart(input: CartInput): Promise<Quote & { couponRow: Coupon | null }> {
  const store = getStore();
  const [{ products }, settings] = await Promise.all([publicCatalog(), store.getSettings()]);
  const now = new Date();
  const lines: QuoteLine[] = [];
  const removed: string[] = [];
  // Fusion des doublons (même produit, même couleur)
  const merged = new Map<string, { productId: string; quantity: number; color: string | null }>();
  for (const it of input.items) {
    const key = `${it.productId}::${it.color ?? ''}`;
    const prev = merged.get(key);
    merged.set(key, { productId: it.productId, color: it.color ?? null, quantity: Math.min(20, (prev?.quantity ?? 0) + it.quantity) });
  }
  for (const it of merged.values()) {
    const p = products.find((x) => x.id === it.productId);
    if (!p || !isPurchasable(p)) {
      removed.push(it.productId);
      continue;
    }
    const color = it.color && p.colors.some((c) => c.name === it.color) ? it.color : (p.colors[0]?.name ?? null);
    const info = priceInfo(p, now);
    lines.push({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.images[0]?.url ?? null,
      color,
      unitPrice: info.price,
      originalPrice: info.original,
      quantity: it.quantity,
      lineTotal: roundMoney(info.price * it.quantity),
    });
  }
  const subtotal = roundMoney(lines.reduce((s, l) => s + l.lineTotal, 0));

  let coupon: Quote['coupon'] = null;
  let couponError: string | null = null;
  let couponRow: Coupon | null = null;
  if (input.coupon) {
    couponRow = await store.getCouponByCode(input.coupon);
    const res = checkCoupon(couponRow, subtotal, now);
    if (res.ok) coupon = { code: couponRow!.code, discount: res.discount };
    else {
      couponError = res.reason;
      couponRow = null;
    }
  }
  const discount = coupon?.discount ?? 0;
  const afterDiscount = roundMoney(subtotal - discount);
  const threshold = Number(settings.free_delivery_threshold) || 0;
  const deliveryFee = lines.length === 0 || (threshold > 0 && afterDiscount >= threshold) ? 0 : Number(settings.delivery_fee) || 0;
  return {
    lines,
    removed,
    subtotal,
    coupon,
    couponError,
    discount,
    deliveryFee,
    freeDeliveryThreshold: threshold,
    total: roundMoney(afterDiscount + deliveryFee),
    couponRow,
  };
}

const phoneRe = /^(?=(?:\D*\d){8})[+()\d\s.-]{8,20}$/;
export const customerSchema = z.object({
  firstName: z.string().trim().min(1, 'Prénom requis').max(60),
  lastName: z.string().trim().min(1, 'Nom requis').max(60),
  phone: z.string().trim().regex(phoneRe, 'Numéro de téléphone invalide'),
  phone2: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || phoneRe.test(v), 'Second numéro invalide'),
  address: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
});

export const orderInputSchema = cartInputSchema.extend({ customer: customerSchema, expectedTotal: z.number().nonnegative() });

function makeReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  return 'MO-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export type PlaceOrderResult = { ok: true; reference: string } | { ok: false; error: string; quote?: Quote };

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Requête invalide.' };
  const parsed = orderInputSchema.safeParse(raw);
  if (!parsed.success) {
    // Messages personnalisés (téléphone, nom…) en français ; sinon message générique
    const issue = parsed.error.issues[0];
    const custom = issue && issue.path[0] === 'customer' ? issue.message : null;
    return { ok: false, error: custom && !/^Invalid|^Too|^Expected/.test(custom) ? custom : 'Données de commande invalides.' };
  }
  const input = parsed.data;
  const store = getStore();
  const { couponRow, ...quote } = await quoteCart(input);

  if (quote.lines.length === 0) return { ok: false, error: 'Votre panier est vide ou ses articles ne sont plus disponibles.', quote };
  if (quote.removed.length) return { ok: false, error: 'Certains articles ne sont plus disponibles. Votre panier a été mis à jour.', quote };
  if (input.coupon && !quote.coupon) return { ok: false, error: quote.couponError ?? 'Code promo invalide.', quote };
  // Le total affiché au client doit correspondre au total recalculé (un prix a pu changer entre-temps)
  if (Math.abs(quote.total - input.expectedTotal) > 0.001)
    return { ok: false, error: 'Les prix ont été mis à jour. Merci de vérifier le nouveau total avant de confirmer.', quote };

  // Réservation atomique du coupon : un même code ne peut pas dépasser sa limite
  if (couponRow) {
    const ok = await store.redeemCoupon(couponRow.id);
    if (!ok) return { ok: false, error: 'Ce code a atteint sa limite d’utilisation.', quote };
  }

  try {
    const c = input.customer;
    const customerId = await store.upsertCustomer({ first_name: c.firstName, last_name: c.lastName, phone: c.phone, phone2: c.phone2, address: c.address });
    const items: OrderItem[] = quote.lines.map((l) => ({
      id: crypto.randomUUID(),
      product_id: l.productId,
      product_name: l.name,
      product_slug: l.slug,
      image: l.image,
      color: l.color,
      unit_price: l.unitPrice,
      original_price: l.originalPrice,
      quantity: l.quantity,
      line_total: l.lineTotal,
    }));
    let order: Order | null = null;
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      try {
        order = await store.createOrder({
          reference: makeReference(),
          customer_id: customerId,
          first_name: c.firstName,
          last_name: c.lastName,
          phone: c.phone,
          phone2: c.phone2,
          address: c.address,
          customer_note: c.note,
          items,
          subtotal: quote.subtotal,
          coupon_code: quote.coupon?.code ?? null,
          discount: quote.discount,
          delivery_fee: quote.deliveryFee,
          total: quote.total,
          status: 'new',
          admin_notes: '',
        });
      } catch (e) {
        if (attempt === 2) throw e;
      }
    }
    await notifyNewOrder(order!).catch((e) => console.error('[notification commande]', e));
    return { ok: true, reference: order!.reference };
  } catch (e) {
    if (couponRow) await store.releaseCoupon(couponRow.id).catch(() => undefined);
    console.error('[commande]', e);
    return { ok: false, error: 'Une erreur est survenue. Merci de réessayer dans un instant.' };
  }
}
