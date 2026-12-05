'use client';

import Image from 'next/image';
import { useActionState, useMemo, useState } from 'react';
import type { Category, Product, ProductColor, ProductImage } from '@/lib/types';
import { saveProduct } from '@/app/admin/actions';
import { Feedback, SubmitButton, Checkbox, PendingContext, useKeepValuesSubmit } from './ui';
import { Card, inputCls } from './shared';
import { slugify } from '@/lib/format';

export function ProductForm({ product, categories, created }: { product?: Product; categories: Category[]; created?: boolean }) {
  const [state, action] = useActionState(saveProduct, created ? { ok: true, message: 'Produit créé.' } : null);
  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [promo, setPromo] = useState('');
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [colors, setColors] = useState<ProductColor[]>(product?.colors ?? []);
  const [previews, setPreviews] = useState<string[]>([]);
  const { pending, onSubmit } = useKeepValuesSubmit(action);

  // Après un enregistrement, on repart de la version serveur : images envoyées intégrées,
  // champs de promotion et de fichiers vidés (sinon un second clic dupliquerait promotion et images)
  const [syncedAt, setSyncedAt] = useState(product?.updated_at);
  const [resetKey, setResetKey] = useState(0);
  if (product && product.updated_at !== syncedAt) {
    setSyncedAt(product.updated_at);
    setImages(product.images);
    setColors(product.colors);
    setPromo('');
    setPreviews([]);
    setResetKey((k) => k + 1);
  }

  const percent = useMemo(() => {
    const p = Number(price.replace(',', '.'));
    const pr = Number(promo.replace(',', '.'));
    return p > 0 && pr > 0 && pr < p ? Math.round(((p - pr) / p) * 100) : null;
  }, [price, promo]);

  const move = (i: number, d: -1 | 1) =>
    setImages((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <PendingContext.Provider value={pending}>
    <form action={action} onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="existing_images" value={JSON.stringify(images)} />
      <input type="hidden" name="colors" value={JSON.stringify(colors.filter((c) => c.name.trim()))} />

      <div className="space-y-6">
        <Card title="Informations">
          <div className="grid gap-5">
            <label className="block">
              <span className="field-label">Nom du produit *</span>
              <input
                name="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="field-label">Adresse de la page</span>
              <div className="flex items-center gap-1 text-sm text-taupe">
                /produit/
                <input
                  name="slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className={inputCls}
                />
              </div>
            </label>
            <label className="block">
              <span className="field-label">Accroche (une phrase)</span>
              <input name="short_description" defaultValue={product?.short_description} maxLength={240} className={inputCls} />
            </label>
            <label className="block">
              <span className="field-label">Description détaillée</span>
              <textarea name="description" defaultValue={product?.description} rows={8} className={inputCls} placeholder="Laissez une ligne vide entre deux paragraphes." />
            </label>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="field-label">Dimensions</span>
                <input name="dimensions" defaultValue={product?.dimensions} className={inputCls} placeholder="30 × 17 × 9 cm" />
              </label>
              <label className="block">
                <span className="field-label">Matières</span>
                <input name="materials" defaultValue={product?.materials} className={inputCls} placeholder="Fil de coton recyclé…" />
              </label>
            </div>
          </div>
        </Card>

        <Card title="Images">
          <p className="mb-4 text-xs text-taupe">La première image est l’image principale ; la deuxième apparaît au survol. JPEG, PNG, WebP ou AVIF, 5 Mo maximum chacune.</p>
          {images.length > 0 && (
            <ul className="mb-5 grid grid-cols-3 gap-3 md:grid-cols-4">
              {images.map((im, i) => (
                <li key={im.id} className="group relative">
                  <div className="relative aspect-[4/5] overflow-hidden bg-champagne">
                    <Image src={im.url} alt="" fill sizes="160px" className="object-cover" />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 bg-ivory/90 px-1.5 py-0.5 text-[0.55rem] uppercase tracking-wider">Principale</span>}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="flex gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1.5 disabled:opacity-25" aria-label="Avancer">
                        ←
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} className="px-1.5 disabled:opacity-25" aria-label="Reculer">
                        →
                      </button>
                    </span>
                    <button type="button" onClick={() => setImages((l) => l.filter((x) => x.id !== im.id))} className="text-brown underline-offset-2 hover:underline">
                      Retirer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-sand bg-ivory/50 px-4 py-8 text-center text-sm text-brown transition-colors hover:border-espresso">
            <span>Ajouter des images</span>
            <span className="text-xs text-taupe">Vous pouvez en sélectionner plusieurs</span>
            <input
              key={resetKey}
              type="file"
              name="images"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(e) => {
                previews.forEach(URL.revokeObjectURL);
                setPreviews(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)));
              }}
            />
          </label>
          {previews.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {previews.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="h-20 w-16 object-cover" />
              ))}
              <span className="self-center text-xs text-taupe">seront ajoutées à l’enregistrement</span>
            </div>
          )}
        </Card>

        <Card title="Coloris">
          <ul className="space-y-3">
            {colors.map((c, i) => (
              <li key={i} className="flex items-center gap-3">
                <input
                  type="color"
                  value={c.hex}
                  onChange={(e) => setColors((l) => l.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))}
                  className="h-10 w-12 cursor-pointer border border-sand bg-transparent p-1"
                  aria-label="Teinte"
                />
                <input value={c.name} onChange={(e) => setColors((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Nom du coloris" className={inputCls} />
                <button type="button" onClick={() => setColors((l) => l.filter((_, j) => j !== i))} className="text-xs text-brown hover:underline">
                  Retirer
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setColors((l) => [...l, { name: '', hex: '#e9dfd2' }])} className="mt-4 text-xs uppercase tracking-[0.18em] underline underline-offset-4">
            Ajouter un coloris
          </button>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Publication">
          <div className="space-y-4">
            <Checkbox name="visible" defaultChecked={product?.visible ?? true} label="Visible sur le site" hint="Décoché : le produit n’apparaît nulle part (boutique, recherche, catégories)." />
            <Checkbox name="is_new" defaultChecked={product?.is_new} label="Nouveauté" />
            <Checkbox name="is_bestseller" defaultChecked={product?.is_bestseller} label="Best-seller" hint="Mis en avant sur la page d’accueil." />
          </div>
          <div className="mt-6 grid gap-5">
            <label className="block">
              <span className="field-label">Catégorie</span>
              <select name="category_id" defaultValue={product?.category_id ?? ''} className={inputCls}>
                <option value="">Aucune</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {!c.active ? ' (inactive)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">Disponibilité</span>
              <select name="stock_status" defaultValue={product?.stock_status ?? 'in_stock'} className={inputCls}>
                <option value="in_stock">En stock</option>
                <option value="made_to_order">Réalisé sur commande</option>
                <option value="out_of_stock">Épuisé (non commandable)</option>
              </select>
            </label>
            <label className="block">
              <span className="field-label">Étiquette</span>
              <select name="label" defaultValue={product?.label ?? ''} className={inputCls}>
                <option value="">Aucune</option>
                <option value="new">Nouveauté</option>
                <option value="bestseller">Best-seller</option>
                <option value="limited">Édition limitée</option>
                <option value="sale">Promotion</option>
              </select>
            </label>
          </div>
        </Card>

        <Card title="Prix">
          <label className="block">
            <span className="field-label">Prix normal (TND) *</span>
            <input name="price" required inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} />
          </label>
          <div className="mt-6 border-t border-sand/70 pt-5">
            <p className="field-label">Ajouter une promotion (facultatif)</p>
            <div className="grid gap-4">
              <label className="block">
                <span className="text-xs text-brown">Prix promotionnel (TND)</span>
                <input name="promo_price" inputMode="decimal" value={promo} onChange={(e) => setPromo(e.target.value)} className={inputCls} />
              </label>
              {percent !== null && <p className="text-sm">Remise affichée : <strong>−{percent} %</strong></p>}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-brown">Début</span>
                  <input key={resetKey} type="datetime-local" name="promo_start" className={inputCls} />
                </label>
                <label className="block">
                  <span className="text-xs text-brown">Fin</span>
                  <input key={resetKey} type="datetime-local" name="promo_end" className={inputCls} />
                </label>
              </div>
              <p className="text-xs text-taupe">Sans date : la promotion démarre immédiatement et reste active jusqu’à désactivation.</p>
            </div>
          </div>
        </Card>

        <div className="sticky bottom-4 z-10 border border-sand/70 bg-ivory/95 p-4 backdrop-blur">
          <SubmitButton className="w-full">{product ? 'Enregistrer les modifications' : 'Créer le produit'}</SubmitButton>
          <Feedback state={state} />
        </div>
      </div>
    </form>
    </PendingContext.Provider>
  );
}
