'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getStore } from '@/lib/db';
import { MissingSecretError, clearLoginFailures, createSession, destroySession, loginAllowed, recordLoginFailure, requireAdmin } from '@/lib/auth';
import { filesFrom, saveImage, UploadError } from '@/lib/uploads';
import { slugify } from '@/lib/format';
import { ORDER_STATUSES, type ProductColor, type ProductImage } from '@/lib/types';

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

const refresh = () => revalidatePath('/', 'layout');
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const bool = (f: FormData, k: string) => f.get(k) === 'on' || f.get(k) === 'true';
const numOrNull = (f: FormData, k: string) => {
  const v = str(f, k).replace(',', '.');
  return v === '' ? null : Number(v);
};
/** Champ datetime-local (heure de Tunis) → ISO */
const dateOrNull = (f: FormData, k: string) => {
  const v = str(f, k);
  if (!v) return null;
  const d = new Date(`${v}:00+01:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

function fail(e: unknown): ActionState {
  if (e instanceof UploadError) return { error: e.message };
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? 'Données invalides' };
  if (e instanceof Error && /existe déjà/.test(e.message)) return { error: e.message };
  console.error('[admin]', e);
  return { error: 'Une erreur est survenue. Merci de réessayer.' };
}

// ---------------------------------------------------------------------------
// Authentification
// ---------------------------------------------------------------------------
export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const email = str(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const key = `${ip}:${email}`;
  if (!loginAllowed(key)) return { error: 'Trop de tentatives. Réessayez dans 15 minutes.' };
  if (!email || !password) return { error: 'E-mail et mot de passe requis.' };
  const user = await getStore().verifyAdmin(email, password);
  if (!user && process.env.NODE_ENV === 'production' && !process.env.ADMIN_EMAIL && getStore().kind === 'local')
    return { error: 'Configuration incomplète : ajoutez ADMIN_EMAIL et ADMIN_PASSWORD sur l’hébergement.' };
  if (!user) {
    recordLoginFailure(key);
    return { error: 'Identifiants incorrects.' };
  }
  clearLoginFailures(key);
  try {
    await createSession(user);
  } catch (e) {
    if (e instanceof MissingSecretError) return { error: 'Configuration incomplète : ajoutez la variable ADMIN_SESSION_SECRET sur l’hébergement.' };
    throw e;
  }
  redirect('/admin');
}

export async function logout() {
  await destroySession();
  redirect('/admin/login');
}

// ---------------------------------------------------------------------------
// Produits
// ---------------------------------------------------------------------------
const productSchema = z.object({
  name: z.string().min(1, 'Le nom est requis').max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Adresse (slug) invalide').max(80),
  short_description: z.string().max(240),
  description: z.string().max(6000),
  category_id: z.string().nullable(),
  price: z.number({ message: 'Prix invalide' }).nonnegative('Prix invalide').max(100000),
  stock_status: z.enum(['in_stock', 'made_to_order', 'out_of_stock']),
  visible: z.boolean(),
  label: z.enum(['new', 'bestseller', 'limited', 'sale']).nullable(),
  is_new: z.boolean(),
  is_bestseller: z.boolean(),
  materials: z.string().max(500),
  dimensions: z.string().max(200),
  colors: z.array(z.object({ name: z.string().min(1).max(40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).max(12),
});

export async function saveProduct(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('editor');
  try {
    const store = getStore();
    const id = str(form, 'id') || undefined;
    const name = str(form, 'name');
    const data = productSchema.parse({
      name,
      slug: slugify(str(form, 'slug') || name),
      short_description: str(form, 'short_description'),
      description: str(form, 'description'),
      category_id: str(form, 'category_id') || null,
      price: numOrNull(form, 'price') ?? NaN,
      stock_status: str(form, 'stock_status') || 'in_stock',
      visible: bool(form, 'visible'),
      label: str(form, 'label') || null,
      is_new: bool(form, 'is_new'),
      is_bestseller: bool(form, 'is_bestseller'),
      materials: str(form, 'materials'),
      dimensions: str(form, 'dimensions'),
      colors: JSON.parse(str(form, 'colors') || '[]') as ProductColor[],
    });
    const all = await store.listProducts();
    if (all.some((p) => p.slug === data.slug && p.id !== id)) return { error: 'Un autre produit utilise déjà cette adresse (slug).' };

    // Promotion facultative : validée avant tout enregistrement, pour ne jamais créer le produit à moitié
    const promoPrice = numOrNull(form, 'promo_price');
    let promo: { promo_price: number; starts_at: string | null; ends_at: string | null } | null = null;
    if (promoPrice !== null) {
      if (!(promoPrice > 0 && promoPrice < data.price)) return { error: 'Le prix promotionnel doit être inférieur au prix normal.' };
      const starts_at = dateOrNull(form, 'promo_start');
      const ends_at = dateOrNull(form, 'promo_end');
      if (starts_at && ends_at && ends_at <= starts_at) return { error: 'La fin de la promotion doit suivre son début.' };
      promo = { promo_price: promoPrice, starts_at, ends_at };
    }

    // Images : ordre des existantes conservées + nouveaux envois
    const kept = (JSON.parse(str(form, 'existing_images') || '[]') as ProductImage[]).filter(
      (im) => typeof im.url === 'string' && (im.url.startsWith('/') || im.url.startsWith('https://'))
    );
    const files = filesFrom(form, 'images');
    if (kept.length + files.length > 12) return { error: '12 images maximum par produit.' };
    const uploaded: ProductImage[] = [];
    for (const f of files) uploaded.push({ id: crypto.randomUUID(), url: await saveImage(f, 'products'), alt: data.name, position: 0 });
    const images = [...kept, ...uploaded].map((im, i) => ({ ...im, alt: im.alt || data.name, position: i }));

    const saved = await store.saveProduct({ ...data, id, images });

    if (promo) await store.savePromotion({ product_id: saved.id, ...promo, active: true });
    refresh();
    if (!id) redirect(`/admin/produits/${saved.id}?cree=1`);
    return { ok: true, message: 'Produit enregistré.' };
  } catch (e) {
    if (e && typeof e === 'object' && 'digest' in e) throw e; // redirection Next
    return fail(e);
  }
}

export async function deleteProduct(id: string) {
  await requireAdmin('editor');
  await getStore().deleteProduct(id);
  refresh();
  redirect('/admin/produits?supprime=1');
}

export async function toggleProduct(id: string, field: 'visible' | 'is_new' | 'is_bestseller') {
  await requireAdmin('editor');
  const store = getStore();
  const p = await store.getProduct(id);
  if (!p) return;
  const { promotions: _p, created_at: _c, updated_at: _u, ...rest } = p;
  await store.saveProduct({ ...rest, [field]: !p[field] });
  refresh();
}

// ---------------------------------------------------------------------------
// Catégories
// ---------------------------------------------------------------------------
export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('editor');
  try {
    const store = getStore();
    const id = str(form, 'id') || undefined;
    const name = str(form, 'name');
    if (!name) return { error: 'Le nom est requis.' };
    const slug = slugify(str(form, 'slug') || name);
    const cats = await store.listCategories();
    if (cats.some((c) => c.slug === slug && c.id !== id)) return { error: 'Cette adresse (slug) est déjà utilisée.' };
    const current = cats.find((c) => c.id === id);
    const file = filesFrom(form, 'image')[0];
    const image = file ? await saveImage(file, 'categories') : current?.image ?? null;
    await store.saveCategory({
      id,
      name: name.slice(0, 80),
      slug,
      description: str(form, 'description').slice(0, 400),
      image,
      position: current?.position ?? (cats.reduce((m, c) => Math.max(m, c.position), 0) + 1),
      active: bool(form, 'active'),
      visible: bool(form, 'visible'),
    });
    refresh();
    return { ok: true, message: id ? 'Catégorie mise à jour.' : 'Catégorie créée.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string) {
  await requireAdmin('editor');
  await getStore().deleteCategory(id);
  refresh();
}

export async function moveCategory(id: string, dir: -1 | 1) {
  await requireAdmin('editor');
  const store = getStore();
  const cats = await store.listCategories();
  const i = cats.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= cats.length) return;
  [cats[i], cats[j]] = [cats[j], cats[i]];
  for (const [pos, c] of cats.entries()) if (c.position !== pos + 1) await store.saveCategory({ ...c, position: pos + 1 });
  refresh();
}

export async function toggleCategory(id: string, field: 'active' | 'visible') {
  await requireAdmin('editor');
  const store = getStore();
  const c = (await store.listCategories()).find((x) => x.id === id);
  if (!c) return;
  await store.saveCategory({ ...c, [field]: !c[field] });
  refresh();
}

// ---------------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------------
export async function updateOrder(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('editor');
  const id = str(form, 'id');
  const status = str(form, 'status');
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return { error: 'Statut invalide.' };
  await getStore().updateOrder(id, { status: status as (typeof ORDER_STATUSES)[number], admin_notes: str(form, 'admin_notes').slice(0, 4000) });
  refresh();
  return { ok: true, message: 'Commande mise à jour.' };
}

export async function setOrderStatus(id: string, status: (typeof ORDER_STATUSES)[number]) {
  await requireAdmin('editor');
  if (!ORDER_STATUSES.includes(status)) return;
  await getStore().updateOrder(id, { status });
  refresh();
}

// ---------------------------------------------------------------------------
// Coupons et promotions (administratrice uniquement)
// ---------------------------------------------------------------------------
export async function saveCoupon(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('admin');
  try {
    const id = str(form, 'id') || undefined;
    const code = str(form, 'code').toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: 'Code : 3 à 30 caractères (lettres, chiffres, - ou _).' };
    const type = str(form, 'type') === 'fixed' ? 'fixed' : 'percent';
    const value = numOrNull(form, 'value');
    if (value === null || !(value > 0)) return { error: 'Valeur de remise invalide.' };
    if (type === 'percent' && value > 100) return { error: 'Un pourcentage ne peut dépasser 100.' };
    const starts_at = dateOrNull(form, 'starts_at');
    const ends_at = dateOrNull(form, 'ends_at');
    if (starts_at && ends_at && ends_at <= starts_at) return { error: 'La date d’expiration doit suivre la date de début.' };
    const max_uses = numOrNull(form, 'max_uses');
    const min_order = numOrNull(form, 'min_order');
    if (max_uses !== null && !(Number.isInteger(max_uses) && max_uses > 0)) return { error: 'Utilisations maximales invalides.' };
    if (min_order !== null && !(min_order >= 0)) return { error: 'Montant minimum invalide.' };
    await getStore().saveCoupon({ id, code, type, value, starts_at, ends_at, max_uses, min_order, active: bool(form, 'active') });
    refresh();
    return { ok: true, message: id ? 'Coupon mis à jour.' : `Coupon ${code} créé.` };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCoupon(id: string) {
  await requireAdmin('admin');
  await getStore().deleteCoupon(id);
  refresh();
}

export async function toggleCoupon(id: string) {
  await requireAdmin('admin');
  const store = getStore();
  const c = (await store.listCoupons()).find((x) => x.id === id);
  if (!c) return;
  const { used_count: _u, created_at: _c, ...rest } = c;
  await store.saveCoupon({ ...rest, active: !c.active });
  refresh();
}

export async function savePromotion(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('admin');
  try {
    const store = getStore();
    const id = str(form, 'id') || undefined;
    const product = await store.getProduct(str(form, 'product_id'));
    if (!product) return { error: 'Choisissez un produit.' };
    const promo_price = numOrNull(form, 'promo_price');
    if (promo_price === null || !(promo_price > 0 && promo_price < product.price))
      return { error: `Le prix promotionnel doit être compris entre 0 et ${product.price} TND.` };
    const starts_at = dateOrNull(form, 'starts_at');
    const ends_at = dateOrNull(form, 'ends_at');
    if (starts_at && ends_at && ends_at <= starts_at) return { error: 'La fin doit suivre le début.' };
    await store.savePromotion({ id, product_id: product.id, promo_price, starts_at, ends_at, active: bool(form, 'active') });
    refresh();
    return { ok: true, message: 'Promotion enregistrée.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePromotion(id: string) {
  // Les éditrices peuvent ajouter une promotion depuis la fiche produit, elles peuvent donc la retirer
  await requireAdmin('editor');
  await getStore().deletePromotion(id);
  refresh();
}

export async function togglePromotion(id: string) {
  await requireAdmin('admin');
  const store = getStore();
  const p = (await store.listPromotions()).find((x) => x.id === id);
  if (!p) return;
  const { created_at: _c, ...rest } = p;
  await store.savePromotion({ ...rest, active: !p.active });
  refresh();
}

// ---------------------------------------------------------------------------
// Contenu du site
// ---------------------------------------------------------------------------
export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('admin');
  try {
    const store = getStore();
    const current = await store.getSettings();
    const instagram = str(form, 'instagram_url');
    if (instagram && !/^https:\/\//.test(instagram)) return { error: 'Le lien Instagram doit commencer par https://' };
    const email = str(form, 'notification_email');
    if (email && !z.string().email().safeParse(email).success) return { error: 'E-mail de notification invalide.' };
    const deliveryFee = numOrNull(form, 'delivery_fee') ?? 0;
    const threshold = numOrNull(form, 'free_delivery_threshold') ?? 0;
    if (!Number.isFinite(deliveryFee) || deliveryFee < 0) return { error: 'Frais de livraison invalides.' };
    if (!Number.isFinite(threshold) || threshold < 0) return { error: 'Seuil de livraison offerte invalide.' };

    const heroFile = filesFrom(form, 'hero_image_file')[0];
    const storyFile = filesFrom(form, 'story_image_file')[0];
    const editorialFiles = [0, 1, 2].map((i) => filesFrom(form, `editorial_${i}`)[0]);
    const editorial = [...current.editorial_images];
    for (const [i, f] of editorialFiles.entries()) if (f) editorial[i] = await saveImage(f, 'site');

    await store.updateSettings({
      announcement_enabled: bool(form, 'announcement_enabled'),
      announcement_text: str(form, 'announcement_text').slice(0, 160),
      hero_image: heroFile ? await saveImage(heroFile, 'site') : current.hero_image,
      hero_eyebrow: str(form, 'hero_eyebrow').slice(0, 80),
      hero_title: str(form, 'hero_title').slice(0, 120) || current.hero_title,
      hero_subtitle: str(form, 'hero_subtitle').slice(0, 400),
      hero_cta: str(form, 'hero_cta').slice(0, 40) || current.hero_cta,
      featured_category_ids: form.getAll('featured_category_ids').map(String).slice(0, 3),
      story_title: str(form, 'story_title').slice(0, 120) || current.story_title,
      story_text: str(form, 'story_text').slice(0, 4000),
      story_image: storyFile ? await saveImage(storyFile, 'site') : current.story_image,
      editorial_images: editorial,
      contact_email: str(form, 'contact_email').slice(0, 120),
      contact_phone: str(form, 'contact_phone').slice(0, 40),
      contact_address: str(form, 'contact_address').slice(0, 200),
      instagram_url: instagram,
      footer_text: str(form, 'footer_text').slice(0, 300),
      delivery_fee: deliveryFee,
      free_delivery_threshold: threshold,
      delivery_info: str(form, 'delivery_info').slice(0, 4000),
      privacy_text: str(form, 'privacy_text').slice(0, 8000),
      terms_text: str(form, 'terms_text').slice(0, 8000),
      notification_email: email,
    });
    refresh();
    return { ok: true, message: 'Contenu du site mis à jour.' };
  } catch (e) {
    return fail(e);
  }
}
