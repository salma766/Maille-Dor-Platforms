import 'server-only';
import { getStore } from './db';
import { formatPrice } from './format';
import type { Order } from './types';

/**
 * Prévient l'administratrice d'une nouvelle commande.
 * - Toujours : la commande apparaît comme « Nouvelle » dans le tableau de bord.
 * - Par e-mail si RESEND_API_KEY est défini et qu'une adresse de notification est renseignée dans le back-office.
 */
export async function notifyNewOrder(order: Order) {
  const settings = await getStore().getSettings();
  const to = settings.notification_email || process.env.ORDER_NOTIFICATION_EMAIL;
  const key = process.env.RESEND_API_KEY;
  console.info(`[nouvelle commande] ${order.reference} · ${order.first_name} ${order.last_name} · ${formatPrice(order.total)}`);
  if (!key || !to) return;

  const site = process.env.NEXT_PUBLIC_SITE_URL || '';
  const lines = order.items.map((i) => `• ${i.quantity} × ${i.product_name}${i.color ? ` (${i.color})` : ''} : ${formatPrice(i.line_total)}`).join('\n');
  const text = [
    `Nouvelle commande ${order.reference}`,
    '',
    `Cliente : ${order.first_name} ${order.last_name}`,
    `Téléphone : ${order.phone}${order.phone2 ? ` / ${order.phone2}` : ''}`,
    order.address ? `Adresse : ${order.address}` : null,
    '',
    lines,
    '',
    `Sous-total : ${formatPrice(order.subtotal)}`,
    order.coupon_code ? `Code ${order.coupon_code} : -${formatPrice(order.discount)}` : null,
    `Livraison : ${formatPrice(order.delivery_fee)}`,
    `Total : ${formatPrice(order.total)}`,
    '',
    site ? `${site}/admin/commandes/${order.id}` : null,
  ]
    .filter((l) => l !== null)
    .join('\n');

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'MAILLE D’OR <onboarding@resend.dev>',
      to: [to],
      subject: `Nouvelle commande ${order.reference} · ${formatPrice(order.total)}`,
      text,
    }),
  });
}
