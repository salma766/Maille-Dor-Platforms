import 'server-only';
import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AdminAccount, AdminRole, AdminUser, Category, Coupon, Order, OrderItem, Product, ProductImage, Promotion, Settings } from '../types';
import type { NewOrder, ProductInput, Store } from './store';
import { DEFAULT_SETTINGS, buildSeed } from './seed';

/**
 * Implémentation Supabase. La clé service n'est utilisée que côté serveur :
 * elle n'est jamais importée dans un composant client (garanti par 'server-only').
 */
// Accepte aussi une URL copiée avec /rest/v1/ ou une barre finale : on garde l'origine seule.
const url = (() => {
  const raw = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  try {
    return raw ? new URL(raw).origin : '';
  } catch {
    return raw;
  }
})();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
const BUCKET = 'media';

let admin: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!admin) admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

type ProductRow = Omit<Product, 'images' | 'promotions'> & { product_images?: ProductImage[]; promotions?: Promotion[] };

function mapPromotion(r: Promotion): Promotion {
  return { ...r, promo_price: num(r.promo_price) };
}
function mapProduct(r: ProductRow): Product {
  const { product_images, promotions, ...rest } = r;
  return {
    ...rest,
    price: num(r.price),
    colors: Array.isArray(r.colors) ? r.colors : [],
    images: (product_images ?? []).sort((a, b) => a.position - b.position),
    promotions: (promotions ?? []).map(mapPromotion),
  };
}
function mapCoupon(r: Coupon): Coupon {
  return { ...r, value: num(r.value), min_order: numOrNull(r.min_order) };
}
type OrderRow = Omit<Order, 'items'> & { order_items?: OrderItem[] };
function mapOrder(r: OrderRow): Order {
  const { order_items, ...rest } = r;
  return {
    ...rest,
    subtotal: num(r.subtotal),
    discount: num(r.discount),
    delivery_fee: num(r.delivery_fee),
    total: num(r.total),
    items: (order_items ?? []).map((i) => ({
      ...i,
      unit_price: num(i.unit_price),
      original_price: num(i.original_price),
      line_total: num(i.line_total),
    })),
  };
}

/**
 * Premier lancement : si la table settings est vide, on importe le contenu de démonstration
 * (catégories, produits, promotions, coupons, contenu) pour que la boutique soit complète.
 * Ne s'exécute qu'une fois : ensuite la ligne settings existe.
 */
let bootstrapped: Promise<void> | null = null;
function ensureBootstrapped(): Promise<void> {
  bootstrapped ??= (async () => {
    const row = check(await db().from('settings').select('id').eq('id', 1).maybeSingle());
    if (row) return;
    // Réserve la ligne d'abord : une seule instance fait l'import
    const claim = await db().from('settings').insert({ id: 1, data: DEFAULT_SETTINGS });
    if (claim.error) return; // déjà créée par une autre instance
    const { count } = await db().from('products').select('id', { count: 'exact', head: true });
    const seed = buildSeed();
    if ((count ?? 0) === 0) {
      const cats = await db().from('categories').select('id', { count: 'exact', head: true });
      if ((cats.count ?? 0) === 0) check(await db().from('categories').insert(seed.categories));
      for (const p of seed.products) {
        const { images, promotions, ...rest } = p;
        check(await db().from('products').insert(rest));
        if (images.length) check(await db().from('product_images').insert(images.map((im) => ({ ...im, product_id: p.id }))));
        if (promotions.length) check(await db().from('promotions').insert(promotions));
      }
      const cps = await db().from('coupons').select('id', { count: 'exact', head: true });
      if ((cps.count ?? 0) === 0) check(await db().from('coupons').insert(seed.coupons));
    }
    check(await db().from('settings').update({ data: seed.settings }).eq('id', 1));
  })().catch((e) => {
    bootstrapped = null;
    console.error('[supabase] import de démonstration', e);
  });
  return bootstrapped;
}

const PRODUCT_SELECT = '*, product_images(*), promotions(*)';
const ORDER_SELECT = '*, order_items(*)';

export const supabaseStore: Store = {
  kind: 'supabase',

  async getSettings() {
    await ensureBootstrapped();
    const row = check(await db().from('settings').select('data').eq('id', 1).maybeSingle());
    return { ...DEFAULT_SETTINGS, ...((row?.data as Partial<Settings>) ?? {}) };
  },
  async updateSettings(patch) {
    const current = await this.getSettings();
    check(await db().from('settings').upsert({ id: 1, data: { ...current, ...patch }, updated_at: new Date().toISOString() }));
  },

  async listCategories() {
    await ensureBootstrapped();
    return check(await db().from('categories').select('*').order('position')) as Category[];
  },
  async saveCategory(input) {
    const { id, ...rest } = input;
    const q = id ? db().from('categories').update(rest).eq('id', id) : db().from('categories').insert(rest);
    return check(await q.select('*').single()) as Category;
  },
  async deleteCategory(id) {
    check(await db().from('categories').delete().eq('id', id));
    const s = await this.getSettings();
    if (s.featured_category_ids.includes(id)) await this.updateSettings({ featured_category_ids: s.featured_category_ids.filter((x) => x !== id) });
  },

  async listProducts() {
    await ensureBootstrapped();
    const rows = check(await db().from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false }));
    return (rows as ProductRow[]).map(mapProduct);
  },
  async getProduct(id) {
    const row = check(await db().from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle());
    return row ? mapProduct(row as ProductRow) : null;
  },
  async saveProduct(input: ProductInput) {
    const { id, images, ...rest } = input;
    const payload = { ...rest, updated_at: new Date().toISOString() };
    const saved = check(
      await (id ? db().from('products').update(payload).eq('id', id) : db().from('products').insert(payload)).select('id').single()
    ) as { id: string };
    // Remplacement des images (ordre inclus)
    check(await db().from('product_images').delete().eq('product_id', saved.id));
    if (images.length) {
      check(
        await db()
          .from('product_images')
          .insert(images.map((im, i) => ({ product_id: saved.id, url: im.url, alt: im.alt, position: i })))
      );
    }
    return (await this.getProduct(saved.id)) as Product;
  },
  async deleteProduct(id) {
    // order_items.product_id passe à null (on delete set null) : l'historique des commandes est conservé.
    check(await db().from('products').delete().eq('id', id));
  },

  async listPromotions() {
    return (check(await db().from('promotions').select('*').order('created_at', { ascending: false })) as Promotion[]).map(mapPromotion);
  },
  async savePromotion(input) {
    const { id, ...rest } = input;
    const q = id ? db().from('promotions').update(rest).eq('id', id) : db().from('promotions').insert(rest);
    return mapPromotion(check(await q.select('*').single()) as Promotion);
  },
  async deletePromotion(id) {
    check(await db().from('promotions').delete().eq('id', id));
  },

  async listCoupons() {
    return (check(await db().from('coupons').select('*').order('created_at', { ascending: false })) as Coupon[]).map(mapCoupon);
  },
  async getCouponByCode(code) {
    const row = check(await db().from('coupons').select('*').eq('code', code.toUpperCase()).maybeSingle());
    return row ? mapCoupon(row as Coupon) : null;
  },
  async saveCoupon(input) {
    const { id, ...rest } = input;
    const payload = { ...rest, code: rest.code.toUpperCase() };
    const res = await (id ? db().from('coupons').update(payload).eq('id', id) : db().from('coupons').insert(payload)).select('*').single();
    if (res.error?.code === '23505') throw new Error('Ce code existe déjà.');
    return mapCoupon(check(res) as Coupon);
  },
  async deleteCoupon(id) {
    check(await db().from('coupons').delete().eq('id', id));
  },
  async redeemCoupon(id) {
    return Boolean(check(await db().rpc('redeem_coupon', { p_id: id })));
  },
  async releaseCoupon(id) {
    check(await db().rpc('release_coupon', { p_id: id }));
  },

  async upsertCustomer(c) {
    const phone_key = c.phone.replace(/\D/g, '');
    const row = check(
      await db()
        .from('customers')
        .upsert({ ...c, phone_key }, { onConflict: 'phone_key' })
        .select('id')
        .single()
    ) as { id: string };
    return row.id;
  },
  async createOrder(o: NewOrder) {
    const { items, ...rest } = o;
    const row = check(await db().from('orders').insert(rest).select('id').single()) as { id: string };
    const ins = await db()
      .from('order_items')
      .insert(items.map(({ id: _id, ...it }) => ({ ...it, order_id: row.id })));
    if (ins.error) {
      await db().from('orders').delete().eq('id', row.id);
      throw new Error(ins.error.message);
    }
    return (await this.getOrder(row.id)) as Order;
  },
  async listOrders() {
    const rows = check(await db().from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(1000));
    return (rows as OrderRow[]).map(mapOrder);
  },
  async getOrder(id) {
    const row = check(await db().from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle());
    return row ? mapOrder(row as OrderRow) : null;
  },
  async getOrderByReference(reference) {
    const row = check(await db().from('orders').select(ORDER_SELECT).eq('reference', reference).maybeSingle());
    return row ? mapOrder(row as OrderRow) : null;
  },
  async updateOrder(id, patch) {
    check(await db().from('orders').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id));
  },

  async addSubscriber(email) {
    check(await db().from('newsletter_subscribers').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true }));
  },
  async listSubscribers() {
    return check(await db().from('newsletter_subscribers').select('*').order('created_at', { ascending: false })) as {
      email: string;
      created_at: string;
    }[];
  },

  async uploadImage(data, ext, folder) {
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const contentType = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    check(await db().storage.from(BUCKET).upload(path, data, { contentType, upsert: false }));
    return db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  },

  async verifyAdmin(email, password): Promise<AdminUser | null> {
    // Compte de la propriétaire défini dans les variables d'environnement (ADMIN_EMAIL / ADMIN_PASSWORD)
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD;
    if (envEmail && envPassword && envPassword.length >= 8 && safeEqual(email.trim().toLowerCase(), envEmail) && safeEqual(password, envPassword)) {
      return { id: 'env-admin', email: envEmail, role: 'admin' };
    }
    const authClient = createClient(url, anonKey || serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await authClient.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;
    const row = check(await db().from('admin_users').select('id, email, role').eq('id', data.user.id).maybeSingle()) as AdminUser | null;
    return row ?? null;
  },

  async listAdmins() {
    return check(await db().from('admin_users').select('id, email, role, created_at').order('created_at')) as AdminAccount[];
  },
  async getAdmin(id) {
    if (!isUuid(id)) return null;
    return check(await db().from('admin_users').select('id, email, role, created_at').eq('id', id).maybeSingle()) as AdminAccount | null;
  },
  async findAdminByEmail(email) {
    const e = email.trim().toLowerCase();
    const rows = check(await db().from('admin_users').select('id, email, role, created_at')) as AdminAccount[];
    return rows.find((r) => r.email.toLowerCase() === e) ?? null;
  },
  async createAdmin(email, password, role: AdminRole) {
    const e = email.trim().toLowerCase();
    if (await supabaseStore.findAdminByEmail(e)) throw new Error('Ce compte existe déjà.');
    let userId: string | undefined;
    const created = await db().auth.admin.createUser({ email: e, password, email_confirm: true, app_metadata: { pwd_v: 1 } });
    if (created.error) {
      // Utilisateur Auth déjà présent (ancien compte) : on le réutilise avec le nouveau mot de passe
      userId = await findAuthUserId(e);
      if (!userId) throw new Error(created.error.message);
      const up = await db().auth.admin.updateUserById(userId, { password, app_metadata: { pwd_v: Date.now() } });
      if (up.error) throw new Error(up.error.message);
    } else userId = created.data.user.id;
    return check(await db().from('admin_users').upsert({ id: userId, email: e, role }).select('id, email, role, created_at').single()) as AdminAccount;
  },
  async updateAdminRole(id, role) {
    check(await db().from('admin_users').update({ role }).eq('id', id));
  },
  async setAdminPassword(id, password) {
    const { data } = await db().auth.admin.getUserById(id);
    const v = Number(data.user?.app_metadata?.pwd_v ?? 0) + 1;
    const up = await db().auth.admin.updateUserById(id, { password, app_metadata: { pwd_v: v } });
    if (up.error) throw new Error(up.error.message);
  },
  async deleteAdmin(id) {
    check(await db().from('admin_users').delete().eq('id', id));
    await db().auth.admin.deleteUser(id).catch(() => undefined);
  },
  async adminPasswordVersion(id) {
    if (!isUuid(id)) return null;
    const { data, error } = await db().auth.admin.getUserById(id);
    if (error || !data.user) return null;
    return String(data.user.app_metadata?.pwd_v ?? 0);
  },
};

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

async function findAuthUserId(email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db().auth.admin.listUsers({ page, perPage: 200 });
    if (error) return undefined;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u.id;
    if (data.users.length < 200) return undefined;
  }
  return undefined;
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export const supabaseConfigured = Boolean(url && serviceKey);
