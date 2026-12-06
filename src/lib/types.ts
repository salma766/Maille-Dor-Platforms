export type StockStatus = 'in_stock' | 'made_to_order' | 'out_of_stock';
export type ProductLabel = 'new' | 'bestseller' | 'limited' | 'sale' | null;

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string | null;
  position: number;
  /** Inactive : la catégorie et ses produits disparaissent du site public. */
  active: boolean;
  /** Masquée : la catégorie n'apparaît pas dans les menus et collections, ses produits restent visibles. */
  visible: boolean;
  created_at: string;
};

export type ProductImage = {
  id: string;
  url: string;
  alt: string;
  position: number;
};

export type ProductColor = { name: string; hex: string };

export type Promotion = {
  id: string;
  product_id: string;
  promo_price: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  category_id: string | null;
  price: number;
  stock_status: StockStatus;
  visible: boolean;
  label: ProductLabel;
  is_new: boolean;
  is_bestseller: boolean;
  materials: string;
  dimensions: string;
  colors: ProductColor[];
  images: ProductImage[];
  promotions: Promotion[];
  created_at: string;
  updated_at: string;
};

export type CouponType = 'percent' | 'fixed';

export type Coupon = {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  used_count: number;
  min_order: number | null;
  active: boolean;
  created_at: string;
};

export const ORDER_STATUSES = ['new', 'pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Nouvelle',
  pending: 'En attente de confirmation',
  confirmed: 'Confirmée',
  preparing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

/** Ligne de commande : copie figée au moment de la commande. */
export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  image: string | null;
  color: string | null;
  unit_price: number;
  original_price: number;
  quantity: number;
  line_total: number;
};

export type Order = {
  id: string;
  reference: string;
  customer_id: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  phone2: string | null;
  address: string | null;
  customer_note: string | null;
  items: OrderItem[];
  subtotal: number;
  coupon_code: string | null;
  discount: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
};

export type Settings = {
  announcement_enabled: boolean;
  announcement_text: string;
  hero_image: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta: string;
  featured_category_ids: string[];
  story_title: string;
  story_text: string;
  story_image: string;
  editorial_images: string[];
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  instagram_url: string;
  footer_text: string;
  delivery_fee: number;
  free_delivery_threshold: number;
  delivery_info: string;
  privacy_text: string;
  terms_text: string;
  notification_email: string;
};

export type AdminRole = 'admin' | 'editor';
export type AdminUser = { id: string; email: string; role: AdminRole };
/** Compte du back-office enregistré en base (hors compte propriétaire défini dans les variables d'environnement) */
export type AdminAccount = AdminUser & { created_at: string };
