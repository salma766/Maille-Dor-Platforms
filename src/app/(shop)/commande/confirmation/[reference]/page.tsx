import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getStore } from '@/lib/db';
import { formatDate, formatPrice } from '@/lib/format';
import { Monogram } from '@/components/brand/Logo';

export const metadata: Metadata = { title: 'Commande confirmée', robots: { index: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  if (!/^MO-[A-Z0-9]{6}$/.test(reference)) notFound();
  const [order, settings] = await Promise.all([getStore().getOrderByReference(reference), getStore().getSettings()]);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-6 pb-28 pt-16 text-center md:pt-24">
      <Monogram id="conf" className="mx-auto h-20 w-20 animate-fade-in text-espresso" />
      <p className="eyebrow mt-10 animate-fade-up">Commande enregistrée</p>
      <h1 className="mt-5 animate-fade-up text-5xl [animation-delay:100ms] md:text-6xl">Merci, {order.first_name}.</h1>
      <p className="mx-auto mt-6 max-w-md animate-fade-up font-serif text-xl italic leading-relaxed text-brown [animation-delay:200ms]">
        Votre commande a bien été reçue. Nous vous appelons très vite au {order.phone} pour la confirmer avec vous.
      </p>

      <div className="mt-12 animate-fade-up border border-sand/80 bg-linen-texture p-8 text-left [animation-delay:300ms] md:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-sand pb-5">
          <div>
            <p className="text-[0.6rem] uppercase tracking-[0.22em] text-taupe">Référence</p>
            <p className="mt-1 font-serif text-2xl tracking-wider">{order.reference}</p>
          </div>
          <p className="text-xs text-taupe">{formatDate(order.created_at, true)}</p>
        </div>
        <ul className="divide-y divide-sand/60">
          {order.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-4 py-4 text-sm">
              <span>
                <span className="font-serif text-lg">{it.product_name}</span>
                <span className="block text-xs text-taupe">
                  {it.color ? `${it.color} · ` : ''}
                  {it.quantity} × {formatPrice(it.unit_price)}
                </span>
              </span>
              <span>{formatPrice(it.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-sand pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-brown">Sous-total</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          {order.coupon_code && (
            <div className="flex justify-between text-brown">
              <dt>Remise ({order.coupon_code})</dt>
              <dd>−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-brown">Livraison</dt>
            <dd>{order.delivery_fee ? formatPrice(order.delivery_fee) : 'Offerte'}</dd>
          </div>
          <div className="flex items-baseline justify-between pt-3">
            <dt className="eyebrow">Total à régler à la livraison</dt>
            <dd className="font-serif text-2xl">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-10 text-sm text-brown">
        Une question ? Écrivez-nous ou appelez le{' '}
        <a href={`tel:${settings.contact_phone.replace(/\s/g, '')}`} className="underline underline-offset-4">
          {settings.contact_phone}
        </a>{' '}
        en indiquant votre référence.
      </p>
      <Link href="/boutique" className="btn-outline mt-10">
        Retour à la boutique
      </Link>
    </div>
  );
}
