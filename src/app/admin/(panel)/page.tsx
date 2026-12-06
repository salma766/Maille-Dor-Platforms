import Link from 'next/link';
import { redirect } from 'next/navigation';
import Image from 'next/image';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { formatDate, formatPrice } from '@/lib/format';
import { Card, PageHeader, StatusBadge } from '@/components/admin/shared';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  const user = await requireAdmin('editor');
  // Les éditrices n'ont accès qu'aux commandes
  if (user.role !== 'admin') redirect('/admin/commandes');
  const sp = await searchParams;
  const store = getStore();
  const [orders, products] = await Promise.all([store.listOrders(), store.listProducts()]);

  const live = orders.filter((o) => o.status !== 'cancelled');
  const count = (s: string[]) => orders.filter((o) => s.includes(o.status)).length;
  const sales = live.reduce((s, o) => s + o.total, 0);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const monthSales = live.filter((o) => o.created_at >= monthStart).reduce((s, o) => s + o.total, 0);

  // Meilleures ventes : quantités commandées (hors annulations)
  const agg = new Map<string, { name: string; qty: number; revenue: number; image: string | null; productId: string | null }>();
  for (const o of live)
    for (const it of o.items) {
      const k = it.product_id ?? it.product_name;
      const a = agg.get(k) ?? { name: it.product_name, qty: 0, revenue: 0, image: it.image, productId: it.product_id };
      a.qty += it.quantity;
      a.revenue += it.line_total;
      agg.set(k, a);
    }
  const best = [...agg.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

  const stats = [
    { label: 'Commandes au total', value: orders.length, href: '/admin/commandes' },
    { label: 'Nouvelles', value: count(['new']), href: '/admin/commandes?statut=new', strong: true },
    { label: 'En attente de confirmation', value: count(['pending']), href: '/admin/commandes?statut=pending' },
    { label: 'Confirmées et en cours', value: count(['confirmed', 'preparing', 'shipped']), href: '/admin/commandes?statut=en-cours' },
    { label: 'Livrées', value: count(['delivered']), href: '/admin/commandes?statut=delivered' },
    { label: 'Produits en ligne', value: products.filter((p) => p.visible).length, href: '/admin/produits' },
  ];

  return (
    <>
      <PageHeader title="Bonjour" subtitle={`Voici l’activité de la boutique. Connectée en tant que ${user.email}.`} />
      {sp.refus && <p className="mb-6 bg-rose/40 px-4 py-3 text-sm">Cette section est réservée à l’administratrice.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-espresso! text-ivory">
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-gold-light">Ventes totales (hors annulations)</p>
          <p className="mt-3 font-serif text-5xl">{formatPrice(sales)}</p>
          <p className="mt-2 text-sm text-ivory/70">Ce mois-ci : {formatPrice(monthSales)}</p>
        </Card>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className={`border border-sand/70 p-4 transition-colors hover:border-espresso ${s.strong && s.value ? 'bg-champagne' : 'bg-[#fffdf9]'}`}>
              <p className="font-serif text-3xl">{s.value}</p>
              <p className="mt-1 text-[0.68rem] leading-snug text-brown">{s.label}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card
          title="Dernières commandes"
          actions={
            <Link href="/admin/commandes" className="text-xs underline underline-offset-4">
              Tout voir
            </Link>
          }
        >
          {orders.length === 0 ? (
            <p className="text-sm text-taupe">Aucune commande pour le moment.</p>
          ) : (
            <div className="-mx-5 overflow-x-auto md:-mx-7">
              <table className="w-full min-w-[560px] text-sm">
                <tbody className="divide-y divide-sand/60">
                  {orders.slice(0, 8).map((o) => (
                    <tr key={o.id} className="hover:bg-champagne/30">
                      <td className="py-3 pl-5 md:pl-7">
                        <Link href={`/admin/commandes/${o.id}`} className="font-medium tracking-wide">
                          {o.reference}
                        </Link>
                        <p className="text-xs text-taupe">{formatDate(o.created_at, true)}</p>
                      </td>
                      <td className="py-3">
                        {o.first_name} {o.last_name}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-3 pr-5 text-right md:pr-7">{formatPrice(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Meilleures ventes">
          {best.length === 0 ? (
            <p className="text-sm text-taupe">Les meilleures ventes apparaîtront après les premières commandes.</p>
          ) : (
            <ol className="space-y-4">
              {best.map((b, i) => (
                <li key={b.name} className="flex items-center gap-4">
                  <span className="w-4 font-serif text-lg text-gold">{i + 1}</span>
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-champagne">{b.image && <Image src={b.image} alt="" fill sizes="40px" className="object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    {b.productId ? (
                      <Link href={`/admin/produits/${b.productId}`} className="block truncate text-sm">
                        {b.name}
                      </Link>
                    ) : (
                      <span className="block truncate text-sm">{b.name} (supprimé)</span>
                    )}
                    <span className="text-xs text-taupe">
                      {b.qty} vendu{b.qty > 1 ? 's' : ''} · {formatPrice(b.revenue)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
