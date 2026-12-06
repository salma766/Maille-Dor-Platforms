import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { formatDate, formatPrice, whatsappNumber } from '@/lib/format';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/types';
import { Card, PageHeader, StatusBadge, inputCls } from '@/components/admin/shared';
import { ActionButton, ActionForm, SubmitButton } from '@/components/admin/ui';
import { setOrderStatus, updateOrder } from '../../../actions';
import { PhoneIcon } from '@/components/shop/Icons';

export const metadata: Metadata = { title: 'Commande' };

const NEXT: Record<string, (typeof ORDER_STATUSES)[number] | null> = {
  new: 'pending',
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'shipped',
  shipped: 'delivered',
  delivered: null,
  cancelled: null,
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin('editor');
  const { id } = await params;
  const order = await getStore().getOrder(id);
  if (!order) notFound();
  const next = NEXT[order.status];
  const tel = order.phone.replace(/\s/g, '');
  const wa = `https://wa.me/${whatsappNumber(order.phone)}?text=${encodeURIComponent(`Bonjour ${order.first_name}, ici MAILLE D’OR au sujet de votre commande ${order.reference}.`)}`;

  return (
    <>
      <Link href="/admin/commandes" className="text-xs text-brown underline-offset-4 hover:underline">
        ← Toutes les commandes
      </Link>
      <PageHeader
        title={order.reference}
        subtitle={`Passée le ${formatDate(order.created_at, true)}`}
        actions={
          <>
            <StatusBadge status={order.status} />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card title="Articles commandés">
            <ul className="divide-y divide-sand/60">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-4 py-4">
                  <div className="relative h-16 w-13 shrink-0 overflow-hidden bg-champagne">{it.image && <Image src={it.image} alt="" fill sizes="52px" className="object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    {it.product_id ? (
                      <Link href={`/admin/produits/${it.product_id}`} className="font-serif text-lg leading-tight">
                        {it.product_name}
                      </Link>
                    ) : (
                      <span className="font-serif text-lg leading-tight">
                        {it.product_name} <span className="text-xs text-taupe">(produit supprimé)</span>
                      </span>
                    )}
                    <p className="text-xs text-taupe">
                      {it.color ? `${it.color} · ` : ''}
                      {it.quantity} × {formatPrice(it.unit_price)}
                      {it.original_price > it.unit_price && <s className="ml-2">{formatPrice(it.original_price)}</s>}
                    </p>
                  </div>
                  <span className="text-sm">{formatPrice(it.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
              <Row k="Sous-total" v={formatPrice(order.subtotal)} />
              <Row k={`Coupon${order.coupon_code ? ` (${order.coupon_code})` : ''}`} v={order.coupon_code ? `−${formatPrice(order.discount)}` : 'Aucun'} />
              <Row k="Livraison" v={order.delivery_fee ? formatPrice(order.delivery_fee) : 'Offerte'} />
              <div className="flex items-baseline justify-between pt-2">
                <dt className="text-[0.62rem] uppercase tracking-[0.2em] text-brown">Total à encaisser</dt>
                <dd className="font-serif text-3xl">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Suivi et notes internes">
            {next && (
              <div className="mb-6 flex flex-wrap items-center gap-3 bg-champagne/50 p-4 text-sm">
                <span>Étape suivante :</span>
                <ActionButton action={setOrderStatus.bind(null, order.id, next)} className="btn-primary min-h-10! px-5!">
                  Passer en « {ORDER_STATUS_LABELS[next]} »
                </ActionButton>
              </div>
            )}
            <ActionForm action={updateOrder} className="space-y-5">
              <input type="hidden" name="id" value={order.id} />
              <label className="block">
                <span className="field-label">Statut</span>
                {/* key : le menu suit le statut réel après le bouton « Passer en… », sinon « Enregistrer » le ferait revenir en arrière */}
                <select key={order.status} name="status" defaultValue={order.status} className={inputCls}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="field-label">Notes internes (non visibles par la cliente)</span>
                <textarea name="admin_notes" defaultValue={order.admin_notes} rows={5} className={inputCls} placeholder="Ex. : confirmée par téléphone, livraison jeudi après-midi…" />
              </label>
              <SubmitButton>Enregistrer</SubmitButton>
            </ActionForm>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Cliente">
            <p className="font-serif text-2xl">
              {order.first_name} {order.last_name}
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-taupe">Téléphone</dt>
                <dd>{order.phone}</dd>
              </div>
              {order.phone2 && (
                <div>
                  <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-taupe">Second téléphone</dt>
                  <dd>
                    <a href={`tel:${order.phone2.replace(/\s/g, '')}`} className="underline underline-offset-4">
                      {order.phone2}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-taupe">Adresse de livraison</dt>
                <dd className="whitespace-pre-line">{order.address || <span className="text-taupe">Non renseignée</span>}</dd>
              </div>
              {order.customer_note && (
                <div>
                  <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-taupe">Message de la cliente</dt>
                  <dd className="whitespace-pre-line italic">{order.customer_note}</dd>
                </div>
              )}
            </dl>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <a href={`tel:${tel}`} className="btn-primary min-h-11! gap-2! px-3!">
                <PhoneIcon className="h-4 w-4" /> Appeler
              </a>
              <a href={wa} target="_blank" rel="noreferrer" className="btn-outline min-h-11! px-3!">
                WhatsApp
              </a>
            </div>
          </Card>
          <p className="text-xs leading-relaxed text-taupe">
            Les prix et remises de cette commande sont figés au moment de l’achat : une modification ultérieure des produits ne la change pas.
          </p>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-brown">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
