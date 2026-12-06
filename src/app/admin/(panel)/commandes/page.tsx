import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { cn, formatDate, formatPrice } from '@/lib/format';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/types';
import { Card, PageHeader, StatusBadge } from '@/components/admin/shared';

export const metadata: Metadata = { title: 'Commandes' };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ statut?: string; q?: string; refus?: string }> }) {
  await requireAdmin('editor');
  const { statut, q, refus } = await searchParams;
  const orders = await getStore().listOrders();
  let list = orders;
  if (statut === 'en-cours') list = list.filter((o) => ['confirmed', 'preparing', 'shipped'].includes(o.status));
  else if (statut) list = list.filter((o) => o.status === statut);
  if (q) {
    const s = q.toLowerCase().replace(/\s/g, '');
    list = list.filter((o) => `${o.reference}${o.first_name}${o.last_name}${o.phone}`.toLowerCase().replace(/\s/g, '').includes(s));
  }
  const tabs = [{ v: '', l: 'Toutes', n: orders.length }, ...ORDER_STATUSES.map((s) => ({ v: s, l: ORDER_STATUS_LABELS[s], n: orders.filter((o) => o.status === s).length }))];

  return (
    <>
      <PageHeader title="Commandes" subtitle="Confirmez chaque commande par téléphone, puis suivez sa préparation jusqu’à la livraison." />
      {refus && <p className="mb-6 bg-rose/40 px-4 py-3 text-sm">Cette section est réservée aux administrateurs.</p>}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <Link
            key={t.v}
            href={t.v ? `/admin/commandes?statut=${t.v}` : '/admin/commandes'}
            className={cn('px-3 py-1.5 text-xs transition-colors', (statut ?? '') === t.v ? 'bg-espresso text-ivory' : 'bg-[#fffdf9] ring-1 ring-sand/70 hover:ring-espresso')}
          >
            {t.l} <span className="opacity-60">({t.n})</span>
          </Link>
        ))}
      </div>
      <Card>
        <form className="mb-5">
          {statut && <input type="hidden" name="statut" value={statut} />}
          <input name="q" defaultValue={q} placeholder="Rechercher : référence, nom, téléphone…" className="w-full border-b border-sand bg-transparent py-2 text-sm outline-none focus:border-espresso md:w-96" />
        </form>
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-taupe">Aucune commande.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto md:-mx-7">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-sand text-left text-[0.62rem] uppercase tracking-[0.16em] text-taupe">
                  <th className="py-3 pl-5 font-normal md:pl-7">Référence</th>
                  <th className="py-3 font-normal">Cliente</th>
                  <th className="py-3 font-normal">Téléphone</th>
                  <th className="py-3 font-normal">Articles</th>
                  <th className="py-3 font-normal">Statut</th>
                  <th className="py-3 pr-5 text-right font-normal md:pr-7">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {list.map((o) => (
                  <tr key={o.id} className={cn('hover:bg-champagne/30', o.status === 'new' && 'bg-champagne/25')}>
                    <td className="py-3.5 pl-5 md:pl-7">
                      <Link href={`/admin/commandes/${o.id}`} className="font-medium tracking-wide underline-offset-4 hover:underline">
                        {o.reference}
                      </Link>
                      <p className="text-xs text-taupe">{formatDate(o.created_at, true)}</p>
                    </td>
                    <td className="py-3.5">
                      {o.first_name} {o.last_name}
                    </td>
                    <td className="py-3.5">
                      <a href={`tel:${o.phone.replace(/\s/g, '')}`} className="underline-offset-4 hover:underline">
                        {o.phone}
                      </a>
                    </td>
                    <td className="py-3.5 text-brown">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td className="py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="py-3.5 pr-5 text-right md:pr-7">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
