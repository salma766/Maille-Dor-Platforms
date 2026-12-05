import { priceInfo } from './pricing';
import type { Product, ProductLabel } from './types';

/** Données sérialisables d'une carte produit, calculées côté serveur. */
export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  short: string;
  image: string | null;
  imageAlt: string;
  hoverImage: string | null;
  price: number;
  original: number;
  onSale: boolean;
  percent: number;
  label: ProductLabel;
  isNew: boolean;
  purchasable: boolean;
  madeToOrder: boolean;
  defaultColor: string | null;
  colors: { name: string; hex: string }[];
};

export const LABELS: Record<Exclude<ProductLabel, null>, string> = {
  new: 'Nouveauté',
  bestseller: 'Best-seller',
  limited: 'Édition limitée',
  sale: 'Promotion',
};

export function toCard(p: Product): ProductCardData {
  const info = priceInfo(p);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    short: p.short_description,
    image: p.images[0]?.url ?? null,
    imageAlt: p.images[0]?.alt || p.name,
    hoverImage: p.images[1]?.url ?? null,
    price: info.price,
    original: info.original,
    onSale: info.onSale,
    percent: info.percent,
    label: p.label,
    isNew: p.is_new,
    purchasable: p.visible && p.stock_status !== 'out_of_stock',
    madeToOrder: p.stock_status === 'made_to_order',
    defaultColor: p.colors[0]?.name ?? null,
    colors: p.colors,
  };
}
