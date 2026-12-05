import 'server-only';
import { getStore } from './db';
import { priceInfo } from './pricing';
import type { Category, Product } from './types';

/**
 * Catalogue public : seules les pièces visibles, dont la catégorie est active, sont exposées.
 * Toutes les pages publiques (boutique, recherche, catégories, fiche produit, panier) passent par ici.
 */
export async function publicCatalog() {
  const store = getStore();
  const [categories, products] = await Promise.all([store.listCategories(), store.listProducts()]);
  const activeCats = categories.filter((c) => c.active);
  const activeIds = new Set(activeCats.map((c) => c.id));
  const visibleProducts = products.filter((p) => p.visible && (!p.category_id || activeIds.has(p.category_id)));
  return { categories: activeCats, products: visibleProducts };
}

export function isPurchasable(p: Product) {
  return p.visible && p.stock_status !== 'out_of_stock';
}

export type ShopSort = 'nouveautes' | 'prix-asc' | 'prix-desc' | 'selection';
export type ShopFilter = { categorie?: string; q?: string; tri?: ShopSort; promo?: boolean; vue?: 'nouveautes' | 'meilleures-ventes' };

export async function shopProducts(filter: ShopFilter) {
  const { categories, products } = await publicCatalog();
  let list = products;
  let category: Category | undefined;
  if (filter.categorie) {
    category = categories.find((c) => c.slug === filter.categorie);
    list = category ? list.filter((p) => p.category_id === category!.id) : [];
  }
  if (filter.vue === 'nouveautes') list = list.filter((p) => p.is_new);
  if (filter.vue === 'meilleures-ventes') list = list.filter((p) => p.is_bestseller);
  if (filter.promo) list = list.filter((p) => priceInfo(p).onSale);
  if (filter.q) {
    const q = normalize(filter.q);
    list = list.filter((p) => normalize(`${p.name} ${p.short_description}`).includes(q));
  }
  const sorted = [...list];
  switch (filter.tri) {
    case 'prix-asc':
      sorted.sort((a, b) => priceInfo(a).price - priceInfo(b).price);
      break;
    case 'prix-desc':
      sorted.sort((a, b) => priceInfo(b).price - priceInfo(a).price);
      break;
    case 'nouveautes':
      sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    default:
      sorted.sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || b.created_at.localeCompare(a.created_at));
  }
  return { categories: categories.filter((c) => c.visible), category, products: sorted };
}

export async function publicProductBySlug(slug: string) {
  const { categories, products } = await publicCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) return null;
  const category = categories.find((c) => c.id === product.category_id) ?? null;
  const related = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.category_id === product.category_id) - Number(a.category_id === product.category_id))
    .slice(0, 4);
  return { product, category, related };
}

function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}
