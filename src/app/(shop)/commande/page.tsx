'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '@/components/shop/CartProvider';
import { linesToItems, useQuote } from '@/components/shop/useQuote';
import { CouponField, Totals } from '@/components/shop/OrderSummary';
import { cn, formatPrice } from '@/lib/format';

type Customer = { firstName: string; lastName: string; phone: string; phone2: string; address: string; note: string };
const EMPTY: Customer = { firstName: '', lastName: '', phone: '', phone2: '', address: '', note: '' };
const phoneOk = (v: string) => /^[+()\d\s.-]{8,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 8;

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const { quote, loading, setQuote } = useQuote();
  const [step, setStep] = useState<1 | 2>(1);
  const [c, setC] = useState<Customer>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setC((s) => ({ ...s, [k]: e.target.value }));

  function validate() {
    const e: typeof errors = {};
    if (!c.firstName.trim()) e.firstName = 'Votre prénom est requis.';
    if (!c.lastName.trim()) e.lastName = 'Votre nom est requis.';
    if (!phoneOk(c.phone)) e.phone = 'Merci d’indiquer un numéro valide (8 chiffres minimum).';
    if (c.phone2.trim() && !phoneOk(c.phone2)) e.phone2 = 'Numéro invalide.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!quote) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity, color: i.color })),
          coupon: cart.coupon,
          customer: c,
          expectedTotal: quote.total,
        }),
      });
      const data = await res.json();
      if (res.ok && data.reference) {
        cart.clear();
        router.push(`/commande/confirmation/${data.reference}`);
        return;
      }
      setServerError(data.error ?? 'Une erreur est survenue.');
      if (data.quote) {
        setQuote(data.quote);
        cart.sync(linesToItems(data.quote.lines));
        if (!data.quote.coupon) cart.setCoupon(null);
      }
    } catch {
      setServerError('Connexion impossible. Merci de réessayer.');
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.ready && cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-7 px-6 py-32 text-center">
        <h1 className="text-5xl">Commande</h1>
        <p className="font-serif text-2xl italic text-brown">Votre panier est vide.</p>
        <Link href="/boutique" className="btn-primary">
          Découvrir la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-28 md:px-10">
      <header className="py-12 text-center md:py-16">
        <h1 className="text-5xl md:text-6xl">Commande</h1>
        <ol className="mt-8 flex items-center justify-center gap-4 text-[0.62rem] uppercase tracking-[0.22em]">
          {['Vos coordonnées', 'Vérification'].map((label, i) => (
            <li key={label} className={cn('flex items-center gap-3', step === i + 1 ? 'text-espresso' : 'text-taupe')}>
              <span className={cn('flex h-6 w-6 items-center justify-center rounded-full border text-[0.6rem]', step === i + 1 ? 'border-espresso' : 'border-sand')}>{i + 1}</span>
              {label}
              {i === 0 && <span className="ml-1 h-px w-10 bg-sand" />}
            </li>
          ))}
        </ol>
      </header>

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-20">
        <div>
          {step === 1 ? (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (validate()) {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="space-y-9"
            >
              <p className="font-serif text-xl italic text-brown">Aucun paiement en ligne : nous vous appelons pour confirmer votre commande, puis vous réglez à la livraison.</p>
              <div className="grid gap-9 sm:grid-cols-2">
                <Field label="Prénom *" error={errors.firstName}>
                  <input className="field" value={c.firstName} onChange={set('firstName')} autoComplete="given-name" required />
                </Field>
                <Field label="Nom *" error={errors.lastName}>
                  <input className="field" value={c.lastName} onChange={set('lastName')} autoComplete="family-name" required />
                </Field>
                <Field label="Téléphone *" error={errors.phone}>
                  <input className="field" value={c.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="20 123 456" required />
                </Field>
                <Field label="Second téléphone (facultatif)" error={errors.phone2}>
                  <input className="field" value={c.phone2} onChange={set('phone2')} type="tel" inputMode="tel" />
                </Field>
              </div>
              <Field label="Adresse de livraison (facultatif)">
                <textarea className="field min-h-[84px] resize-none" value={c.address} onChange={set('address')} autoComplete="street-address" placeholder="Rue, ville, code postal" />
              </Field>
              <Field label="Un mot pour l’atelier (facultatif)">
                <textarea className="field min-h-[60px] resize-none" value={c.note} onChange={set('note')} maxLength={500} placeholder="Horaires de disponibilité, message cadeau…" />
              </Field>
              <button type="submit" className="btn-primary w-full sm:w-auto">
                Vérifier ma commande
              </button>
            </form>
          ) : (
            <div className="space-y-10">
              <section>
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl">Vos coordonnées</h2>
                  <button onClick={() => setStep(1)} className="text-[0.62rem] uppercase tracking-[0.2em] text-taupe underline-offset-4 hover:underline">
                    Modifier
                  </button>
                </div>
                <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                  <Info k="Nom" v={`${c.firstName} ${c.lastName}`} />
                  <Info k="Téléphone" v={c.phone} />
                  {c.phone2 && <Info k="Second téléphone" v={c.phone2} />}
                  {c.address && <Info k="Adresse" v={c.address} />}
                  {c.note && <Info k="Message" v={c.note} />}
                </dl>
              </section>

              <section>
                <h2 className="font-serif text-2xl">Vos pièces</h2>
                <ul className="mt-4 divide-y divide-sand/70 border-y border-sand/70">
                  {quote?.lines.map((l) => (
                    <li key={`${l.productId}-${l.color}`} className="flex items-center gap-5 py-5">
                      <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-champagne">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}</div>
                      <div className="flex-1">
                        <p className="font-serif text-lg leading-tight">{l.name}</p>
                        <p className="text-xs text-taupe">
                          {l.color ? `${l.color} · ` : ''}
                          {l.quantity} × {formatPrice(l.unitPrice)}
                          {l.originalPrice > l.unitPrice && <s className="ml-2">{formatPrice(l.originalPrice)}</s>}
                        </p>
                      </div>
                      <p className="text-sm">{formatPrice(l.lineTotal)}</p>
                    </li>
                  ))}
                </ul>
              </section>

              {serverError && <p className="border border-rose bg-rose/25 px-5 py-4 text-sm text-espresso">{serverError}</p>}

              <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center sm:justify-between">
                <button onClick={submit} disabled={submitting || loading || !quote?.lines.length} className="btn-primary w-full sm:w-auto">
                  {submitting ? 'Envoi en cours…' : `Confirmer la commande · ${quote ? formatPrice(quote.total) : ''}`}
                </button>
                <button onClick={() => setStep(1)} className="text-[0.66rem] uppercase tracking-[0.2em] text-brown">
                  Retour
                </button>
              </div>
              <p className="text-xs leading-relaxed text-taupe">
                En confirmant, vous acceptez nos{' '}
                <Link href="/conditions" className="underline">
                  conditions générales
                </Link>
                . Vos informations servent uniquement au traitement de votre commande (
                <Link href="/confidentialite" className="underline">
                  confidentialité
                </Link>
                ).
              </p>
            </div>
          )}
        </div>

        <aside className="h-fit bg-linen-texture p-7 md:p-9 lg:sticky lg:top-[120px]">
          <h2 className="font-serif text-2xl">Récapitulatif</h2>
          {step === 1 && (
            <ul className="mt-6 space-y-4">
              {cart.items.map((it) => (
                <li key={`${it.productId}-${it.color}`} className="flex items-center gap-4 text-sm">
                  <div className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden bg-champagne">
                    {it.image && <Image src={it.image} alt="" fill sizes="48px" className="object-cover" />}
                    <span className="absolute -right-0 -top-0 flex h-4 min-w-4 items-center justify-center bg-espresso px-1 text-[0.55rem] text-ivory">{it.quantity}</span>
                  </div>
                  <span className="flex-1 font-serif text-base leading-tight">{it.name}</span>
                  <span>{formatPrice(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="my-7">
            <CouponField quote={quote} />
          </div>
          <Totals quote={quote} loading={loading} />
        </aside>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="mt-2 block text-xs text-brown">{error}</span>}
    </label>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-taupe">{k}</dt>
      <dd className="mt-1 whitespace-pre-line">{v}</dd>
    </div>
  );
}
