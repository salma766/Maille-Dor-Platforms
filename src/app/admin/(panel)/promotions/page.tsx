import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { discountPercent, promotionState } from '@/lib/pricing';
import { formatDate, formatPrice } from '@/lib/format';
import type { Coupon, Product, Promotion } from '@/lib/types';
import { Card, PageHeader, Pill, inputCls } from '@/components/admin/shared';
import { ActionButton, ActionForm, Checkbox, SubmitButton, Toggle } from '@/components/admin/ui';
import { deleteCoupon, deletePromotion, saveCoupon, savePromotion, toggleCoupon, togglePromotion } from '../../actions';

export const metadata: Metadata = { title: 'Coupons et promotions' };

/** ISO → valeur de champ datetime-local à l'heure de Tunis (UTC+1) */
function toInput(iso: string | null) {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16);
}

function couponState(c: Coupon, now = new Date()) {
  if (!c.active) return { label: 'Désactivé', tone: 'muted' as const };
  if (c.ends_at && new Date(c.ends_at) <= now) return { label: 'Expiré', tone: 'muted' as const };
  if (c.starts_at && new Date(c.starts_at) > now) return { label: 'Programmé', tone: 'gold' as const };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { label: 'Épuisé', tone: 'muted' as const };
  return { label: 'Actif', tone: 'dark' as const };
}

export default async function PromotionsPage() {
  await requireAdmin('admin');
  const store = getStore();
  const [coupons, products, orders] = await Promise.all([store.listCoupons(), store.listProducts(), store.listOrders()]);
  const promos = products.flatMap((p) => p.promotions.map((pr) => ({ ...pr, product: p })));
  const groups = (['active', 'scheduled', 'expired', 'inactive'] as const).map((s) => ({ s, items: promos.filter((p) => promotionState(p) === s) }));
  const titles = { active: 'Promotions en cours', scheduled: 'Promotions programmées', expired: 'Promotions terminées', inactive: 'Promotions désactivées' };

  const stats = (code: string) => {
    const used = orders.filter((o) => o.coupon_code === code && o.status !== 'cancelled');
    return { orders: used.length, discount: used.reduce((s, o) => s + o.discount, 0), revenue: used.reduce((s, o) => s + o.total, 0) };
  };

  return (
    <>
      <PageHeader title="Coupons et promotions" subtitle="Les codes sont vérifiés côté serveur : dates, limite d’utilisation et montant minimum." />

      {/* COUPONS */}
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Card title="Coupons">
          <div className="-mx-5 overflow-x-auto md:-mx-7">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-sand text-left text-[0.62rem] uppercase tracking-[0.16em] text-taupe">
                  <th className="py-3 pl-5 font-normal md:pl-7">Code</th>
                  <th className="py-3 font-normal">Remise</th>
                  <th className="py-3 font-normal">Validité</th>
                  <th className="py-3 font-normal">Utilisations</th>
                  <th className="py-3 font-normal">Statistiques</th>
                  <th className="py-3 pr-5 font-normal md:pr-7">Actif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {coupons.map((c) => {
                  const st = couponState(c);
                  const s = stats(c.code);
                  return (
                    <tr key={c.id} className="align-top">
                      <td className="py-3.5 pl-5 md:pl-7">
                        <p className="font-medium tracking-wider">{c.code}</p>
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </td>
                      <td className="py-3.5">
                        {c.type === 'percent' ? `${c.value} %` : formatPrice(c.value)}
                        {c.min_order !== null && <p className="text-xs text-taupe">dès {formatPrice(c.min_order)}</p>}
                      </td>
                      <td className="py-3.5 text-xs text-brown">
                        {c.starts_at ? formatDate(c.starts_at) : 'Immédiate'}
                        <br />→ {c.ends_at ? formatDate(c.ends_at) : 'sans fin'}
                      </td>
                      <td className="py-3.5">
                        {c.used_count}
                        {c.max_uses !== null ? ` / ${c.max_uses}` : ''}
                      </td>
                      <td className="py-3.5 text-xs text-brown">
                        {s.orders} commande(s)
                        <br />−{formatPrice(s.discount)} accordés
                      </td>
                      <td className="py-3.5 pr-5 md:pr-7">
                        <Toggle on={c.active} action={toggleCoupon.bind(null, c.id)} label="Activer le coupon" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-6 space-y-2">
            {coupons.map((c) => (
              <details key={c.id} className="border border-sand/60">
                <summary className="cursor-pointer list-none px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-brown [&::-webkit-details-marker]:hidden">Modifier {c.code}</summary>
                <div className="p-4 pt-0">
                  <CouponForm coupon={c} />
                  <ActionButton action={deleteCoupon.bind(null, c.id)} confirm="Cliquer à nouveau pour supprimer" className="mt-4 text-xs text-red-900 hover:underline">
                    Supprimer ce coupon
                  </ActionButton>
                </div>
              </details>
            ))}
          </div>
        </Card>
        <Card title="Nouveau coupon">
          <CouponForm />
        </Card>
      </div>

      {/* PROMOTIONS */}
      <div className="mt-10 grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          {groups.map((g) => (
            <Card key={g.s} title={`${titles[g.s]} (${g.items.length})`}>
              {g.items.length === 0 ? (
                <p className="text-sm text-taupe">Aucune.</p>
              ) : (
                <ul className="divide-y divide-sand/60">
                  {g.items.map((p) => (
                    <PromoRow key={p.id} promo={p} product={p.product} />
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
        <Card title="Nouvelle promotion" className="h-fit">
          <ActionForm action={savePromotion} className="grid gap-4" resetOnSuccess>
            <label className="block">
              <span className="field-label">Produit *</span>
              <select name="product_id" required className={inputCls}>
                <option value="">Choisir…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {formatPrice(p.price)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">Prix promotionnel (TND) *</span>
              <input name="promo_price" required inputMode="decimal" className={inputCls} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="field-label">Début</span>
                <input type="datetime-local" name="starts_at" className={inputCls} />
              </label>
              <label className="block">
                <span className="field-label">Fin</span>
                <input type="datetime-local" name="ends_at" className={inputCls} />
              </label>
            </div>
            <Checkbox name="active" defaultChecked label="Activée" />
            <p className="text-xs text-taupe">Le prix barré et le pourcentage (ex. 120 → 95 TND = −21 %) s’affichent automatiquement sur la carte produit, la fiche et le panier.</p>
            <SubmitButton className="justify-self-start">Créer la promotion</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}

function PromoRow({ promo, product }: { promo: Promotion; product: Product }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
      <div>
        <Link href={`/admin/produits/${product.id}`} className="font-medium underline-offset-4 hover:underline">
          {product.name}
        </Link>
        <p>
          <s className="text-taupe">{formatPrice(product.price)}</s> → {formatPrice(promo.promo_price)} <Pill tone="gold">−{discountPercent(product.price, promo.promo_price)} %</Pill>
        </p>
        <p className="text-xs text-taupe">
          {promo.starts_at ? `Du ${formatDate(promo.starts_at, true)}` : 'Dès sa création'} · {promo.ends_at ? `jusqu’au ${formatDate(promo.ends_at, true)}` : 'sans date de fin'}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <Toggle on={promo.active} action={togglePromotion.bind(null, promo.id)} label="Activer la promotion" />
        <ActionButton action={deletePromotion.bind(null, promo.id)} confirm="Confirmer ?" className="text-xs text-brown hover:underline">
          Supprimer
        </ActionButton>
      </div>
    </li>
  );
}

function CouponForm({ coupon }: { coupon?: Coupon }) {
  return (
    <ActionForm action={saveCoupon} className="grid gap-4" resetOnSuccess={!coupon}>
      {coupon && <input type="hidden" name="id" value={coupon.id} />}
      <label className="block">
        <span className="field-label">Code *</span>
        <input name="code" required defaultValue={coupon?.code} className={`${inputCls} uppercase tracking-wider`} placeholder="BIENVENUE10" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="field-label">Type</span>
          <select name="type" defaultValue={coupon?.type ?? 'percent'} className={inputCls}>
            <option value="percent">Pourcentage</option>
            <option value="fixed">Montant fixe (TND)</option>
          </select>
        </label>
        <label className="block">
          <span className="field-label">Valeur *</span>
          <input name="value" required inputMode="decimal" defaultValue={coupon?.value} className={inputCls} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="field-label">Début</span>
          <input type="datetime-local" name="starts_at" defaultValue={toInput(coupon?.starts_at ?? null)} className={inputCls} />
        </label>
        <label className="block">
          <span className="field-label">Expiration</span>
          <input type="datetime-local" name="ends_at" defaultValue={toInput(coupon?.ends_at ?? null)} className={inputCls} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="field-label">Utilisations max.</span>
          <input name="max_uses" inputMode="numeric" defaultValue={coupon?.max_uses ?? ''} className={inputCls} placeholder="Illimité" />
        </label>
        <label className="block">
          <span className="field-label">Commande min. (TND)</span>
          <input name="min_order" inputMode="decimal" defaultValue={coupon?.min_order ?? ''} className={inputCls} placeholder="Aucun" />
        </label>
      </div>
      <Checkbox name="active" defaultChecked={coupon?.active ?? true} label="Actif" />
      <SubmitButton className="justify-self-start">{coupon ? 'Enregistrer' : 'Créer le coupon'}</SubmitButton>
    </ActionForm>
  );
}
