import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AdminAccount, AdminUser, Category, Coupon, Order, Product, Promotion, Settings } from '../types';
import type { NewOrder, ProductInput, Store } from './store';
import { buildSeed } from './seed';
import { UploadError } from '../upload-error';

/**
 * Stockage local dans un fichier JSON (.data/db.json).
 * Pour le développement et la démonstration uniquement : en production, configurez Supabase.
 */
type Customer = { id: string; first_name: string; last_name: string; phone: string; phone2: string | null; address: string | null; created_at: string };
type Data = {
  settings: Settings;
  categories: Category[];
  products: Omit<Product, 'promotions'>[];
  promotions: Promotion[];
  coupons: Coupon[];
  orders: Order[];
  customers: Customer[];
  subscribers: { email: string; created_at: string }[];
  admins?: (AdminAccount & { password_hash: string; password_version: number })[];
};

// Sur Vercel (sans Supabase), seul /tmp est inscriptible : données éphémères, pour une démonstration uniquement.
const ON_VERCEL = Boolean(process.env.VERCEL);
const FILE =
  process.env.LOCAL_DB_PATH ||
  (ON_VERCEL ? '/tmp/mailledor-db.json' : path.join(/* turbopackIgnore: true */ process.cwd(), '.data', 'db.json'));
const UPLOAD_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads');

// Le cache mémoire est revalidé à chaque lecture via la date de modification du fichier :
// plusieurs modules serveur (pages, routes API) peuvent écrire le même fichier.
let cache: Data | null = null;
let cacheMtime = 0;
let loading: Promise<Data> | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Data> {
  const mtime = await fs.stat(FILE).then((st) => st.mtimeMs, () => 0);
  if (cache && mtime === cacheMtime) return cache;
  loading ??= readOrSeed().finally(() => (loading = null));
  return loading;
}

async function readOrSeed(): Promise<Data> {
  try {
    const mtime = (await fs.stat(FILE)).mtimeMs;
    cache = JSON.parse(await fs.readFile(FILE, 'utf8')) as Data;
    cacheMtime = mtime;
  } catch {
    const seed = buildSeed();
    const promotions = seed.products.flatMap((p) => p.promotions);
    cache = {
      settings: seed.settings,
      categories: seed.categories,
      products: seed.products.map(({ promotions: _p, ...rest }) => rest),
      promotions,
      coupons: seed.coupons,
      orders: seed.orders,
      customers: [],
      subscribers: [],
    };
    await persist(cache);
  }
  return cache!;
}

async function persist(d: Data) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(d, null, 1));
  await fs.rename(tmp, FILE);
  cacheMtime = (await fs.stat(FILE)).mtimeMs;
}

/** Toutes les écritures passent par une file pour rester cohérentes. */
function write<T>(fn: (d: Data) => T): Promise<T> {
  const run = queue.then(async () => {
    const d = await load();
    const result = fn(d);
    await persist(d);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

const clone = <T>(v: T): T => structuredClone(v);
const now = () => new Date().toISOString();

function withPromos(d: Data, p: Omit<Product, 'promotions'>): Product {
  return { ...clone(p), promotions: clone(d.promotions.filter((x) => x.product_id === p.id)) };
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function checkPassword(password: string, stored: string) {
  const [, salt, hash] = stored.split('$');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  const ref = Buffer.from(hash, 'hex');
  return ref.length === test.length && crypto.timingSafeEqual(ref, test);
}
const publicAdmin = (a: AdminAccount): AdminAccount => ({ id: a.id, email: a.email, role: a.role, created_at: a.created_at });

export const localStore: Store = {
  kind: 'local',

  async getSettings() {
    return clone((await load()).settings);
  },
  updateSettings: (patch) => write((d) => void (d.settings = { ...d.settings, ...patch })),

  async listCategories() {
    return clone((await load()).categories).sort((a, b) => a.position - b.position);
  },
  saveCategory: (input) =>
    write((d) => {
      if (input.id) {
        const i = d.categories.findIndex((c) => c.id === input.id);
        if (i < 0) throw new Error('Catégorie introuvable');
        d.categories[i] = { ...d.categories[i], ...input, id: input.id };
        return clone(d.categories[i]);
      }
      const c: Category = { ...input, id: crypto.randomUUID(), created_at: now() };
      d.categories.push(c);
      return clone(c);
    }),
  deleteCategory: (id) =>
    write((d) => {
      d.categories = d.categories.filter((c) => c.id !== id);
      d.products.forEach((p) => p.category_id === id && (p.category_id = null));
      d.settings.featured_category_ids = d.settings.featured_category_ids.filter((x) => x !== id);
    }),

  async listProducts() {
    const d = await load();
    return d.products.map((p) => withPromos(d, p));
  },
  async getProduct(id) {
    const d = await load();
    const p = d.products.find((x) => x.id === id);
    return p ? withPromos(d, p) : null;
  },
  saveProduct: (input: ProductInput) =>
    write((d) => {
      if (input.id) {
        const i = d.products.findIndex((p) => p.id === input.id);
        if (i < 0) throw new Error('Produit introuvable');
        d.products[i] = { ...d.products[i], ...input, id: input.id, updated_at: now() };
        return withPromos(d, d.products[i]);
      }
      const p = { ...input, id: crypto.randomUUID(), created_at: now(), updated_at: now() };
      d.products.push(p);
      return withPromos(d, p);
    }),
  deleteProduct: (id) =>
    write((d) => {
      d.products = d.products.filter((p) => p.id !== id);
      d.promotions = d.promotions.filter((p) => p.product_id !== id);
      // Les commandes conservent leur copie figée ; on détache seulement le lien.
      d.orders.forEach((o) => o.items.forEach((it) => it.product_id === id && (it.product_id = null)));
    }),

  async listPromotions() {
    return clone((await load()).promotions);
  },
  savePromotion: (input) =>
    write((d) => {
      if (input.id) {
        const i = d.promotions.findIndex((p) => p.id === input.id);
        if (i < 0) throw new Error('Promotion introuvable');
        d.promotions[i] = { ...d.promotions[i], ...input, id: input.id };
        return clone(d.promotions[i]);
      }
      const p: Promotion = { ...input, id: crypto.randomUUID(), created_at: now() };
      d.promotions.push(p);
      return clone(p);
    }),
  deletePromotion: (id) => write((d) => void (d.promotions = d.promotions.filter((p) => p.id !== id))),

  async listCoupons() {
    return clone((await load()).coupons);
  },
  async getCouponByCode(code) {
    const c = (await load()).coupons.find((x) => x.code.toUpperCase() === code.toUpperCase());
    return c ? clone(c) : null;
  },
  saveCoupon: (input) =>
    write((d) => {
      const code = input.code.toUpperCase();
      if (d.coupons.some((c) => c.code === code && c.id !== input.id)) throw new Error('Ce code existe déjà.');
      if (input.id) {
        const i = d.coupons.findIndex((c) => c.id === input.id);
        if (i < 0) throw new Error('Coupon introuvable');
        d.coupons[i] = { ...d.coupons[i], ...input, code, id: input.id };
        return clone(d.coupons[i]);
      }
      const c: Coupon = { ...input, code, id: crypto.randomUUID(), used_count: 0, created_at: now() };
      d.coupons.push(c);
      return clone(c);
    }),
  deleteCoupon: (id) => write((d) => void (d.coupons = d.coupons.filter((c) => c.id !== id))),
  redeemCoupon: (id) =>
    write((d) => {
      const c = d.coupons.find((x) => x.id === id);
      if (!c || (c.max_uses !== null && c.used_count >= c.max_uses)) return false;
      c.used_count += 1;
      return true;
    }),
  releaseCoupon: (id) =>
    write((d) => {
      const c = d.coupons.find((x) => x.id === id);
      if (c && c.used_count > 0) c.used_count -= 1;
    }),

  upsertCustomer: (c) =>
    write((d) => {
      const existing = d.customers.find((x) => x.phone.replace(/\D/g, '') === c.phone.replace(/\D/g, ''));
      if (existing) {
        Object.assign(existing, { ...c, phone2: c.phone2 ?? existing.phone2, address: c.address ?? existing.address });
        return existing.id;
      }
      const row = { ...c, id: crypto.randomUUID(), created_at: now() };
      d.customers.push(row);
      return row.id;
    }),
  createOrder: (o: NewOrder) =>
    write((d) => {
      const order: Order = { ...o, id: crypto.randomUUID(), created_at: now(), updated_at: now() };
      d.orders.push(order);
      return clone(order);
    }),
  async listOrders() {
    return clone((await load()).orders).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async getOrder(id) {
    const o = (await load()).orders.find((x) => x.id === id);
    return o ? clone(o) : null;
  },
  async getOrderByReference(reference) {
    const o = (await load()).orders.find((x) => x.reference === reference);
    return o ? clone(o) : null;
  },
  updateOrder: (id, patch) =>
    write((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o) throw new Error('Commande introuvable');
      Object.assign(o, patch, { updated_at: now() });
    }),

  addSubscriber: (email) =>
    write((d) => {
      if (!d.subscribers.some((s) => s.email === email)) d.subscribers.push({ email, created_at: now() });
    }),
  async listSubscribers() {
    return clone((await load()).subscribers);
  },

  async uploadImage(data, ext, folder) {
    if (ON_VERCEL) throw new UploadError('L’envoi d’images en ligne nécessite Supabase (voir README). Les images ne peuvent pas être stockées en mode démonstration.');
    const dir = path.join(/* turbopackIgnore: true */ UPLOAD_DIR, folder);
    await fs.mkdir(dir, { recursive: true });
    const name = `${crypto.randomUUID()}.${ext}`;
    await fs.writeFile(path.join(/* turbopackIgnore: true */ dir, name), data);
    return `/uploads/${folder}/${name}`;
  },

  async verifyAdmin(email, password): Promise<AdminUser | null> {
    const isProd = process.env.NODE_ENV === 'production';
    const adminEmail = process.env.ADMIN_EMAIL || (isProd ? '' : 'admin@mailledor.tn');
    const adminPassword = process.env.ADMIN_PASSWORD || (isProd ? '' : 'MailleDor2026!');
    if (!adminEmail || !adminPassword) return null;
    const ok = safeEqual(email.trim().toLowerCase(), adminEmail.toLowerCase()) && safeEqual(password, adminPassword);
    if (ok) return { id: 'local-admin', email: adminEmail.toLowerCase(), role: 'admin' };
    const a = (await load()).admins?.find((x) => x.email === email.trim().toLowerCase());
    return a && checkPassword(password, a.password_hash) ? { id: a.id, email: a.email, role: a.role } : null;
  },

  async listAdmins() {
    return ((await load()).admins ?? []).map(publicAdmin).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  async getAdmin(id) {
    const a = (await load()).admins?.find((x) => x.id === id);
    return a ? publicAdmin(a) : null;
  },
  async findAdminByEmail(email) {
    const a = (await load()).admins?.find((x) => x.email === email.trim().toLowerCase());
    return a ? publicAdmin(a) : null;
  },
  createAdmin: (email, password, role) =>
    write((d) => {
      d.admins ??= [];
      const e = email.trim().toLowerCase();
      if (d.admins.some((x) => x.email === e)) throw new Error('Ce compte existe déjà.');
      const a = { id: crypto.randomUUID(), email: e, role, created_at: now(), password_hash: hashPassword(password), password_version: 1 };
      d.admins.push(a);
      return publicAdmin(a);
    }),
  updateAdminRole: (id, role) =>
    write((d) => {
      const a = d.admins?.find((x) => x.id === id);
      if (!a) throw new Error('Compte introuvable');
      a.role = role;
    }),
  setAdminPassword: (id, password) =>
    write((d) => {
      const a = d.admins?.find((x) => x.id === id);
      if (!a) throw new Error('Compte introuvable');
      a.password_hash = hashPassword(password);
      a.password_version += 1;
    }),
  deleteAdmin: (id) =>
    write((d) => {
      d.admins = (d.admins ?? []).filter((x) => x.id !== id);
    }),
  async adminPasswordVersion(id) {
    const a = (await load()).admins?.find((x) => x.id === id);
    return a ? String(a.password_version) : null;
  },
};
