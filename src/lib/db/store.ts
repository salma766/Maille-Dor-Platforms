import type { AdminAccount, AdminRole, AdminUser, Category, Coupon, Order, Product, Promotion, Settings } from '../types';

export type NewOrder = Omit<Order, 'id' | 'created_at' | 'updated_at'>;
export type ProductInput = Omit<Product, 'id' | 'created_at' | 'updated_at' | 'promotions'> & { id?: string };

/**
 * Accès aux données. Deux implémentations :
 * - Supabase (production) dès que les variables d'environnement sont définies,
 * - fichier JSON local (développement / démonstration) sinon.
 */
export interface Store {
  readonly kind: 'supabase' | 'local';

  getSettings(): Promise<Settings>;
  updateSettings(patch: Partial<Settings>): Promise<void>;

  listCategories(): Promise<Category[]>;
  saveCategory(input: Omit<Category, 'id' | 'created_at'> & { id?: string }): Promise<Category>;
  deleteCategory(id: string): Promise<void>;

  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  saveProduct(input: ProductInput): Promise<Product>;
  deleteProduct(id: string): Promise<void>;

  listPromotions(): Promise<Promotion[]>;
  savePromotion(input: Omit<Promotion, 'id' | 'created_at'> & { id?: string }): Promise<Promotion>;
  deletePromotion(id: string): Promise<void>;

  listCoupons(): Promise<Coupon[]>;
  getCouponByCode(code: string): Promise<Coupon | null>;
  saveCoupon(input: Omit<Coupon, 'id' | 'created_at' | 'used_count'> & { id?: string }): Promise<Coupon>;
  deleteCoupon(id: string): Promise<void>;
  /** Réserve une utilisation de façon atomique ; false si la limite est atteinte. */
  redeemCoupon(id: string): Promise<boolean>;
  releaseCoupon(id: string): Promise<void>;

  upsertCustomer(c: { first_name: string; last_name: string; phone: string; phone2: string | null; address: string | null }): Promise<string>;
  createOrder(order: NewOrder): Promise<Order>;
  listOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  getOrderByReference(reference: string): Promise<Order | null>;
  updateOrder(id: string, patch: Partial<Pick<Order, 'status' | 'admin_notes'>>): Promise<void>;

  addSubscriber(email: string): Promise<void>;
  listSubscribers(): Promise<{ email: string; created_at: string }[]>;

  uploadImage(data: Buffer, ext: string, folder: string): Promise<string>;
  verifyAdmin(email: string, password: string): Promise<AdminUser | null>;

  // Comptes du back-office
  listAdmins(): Promise<AdminAccount[]>;
  getAdmin(id: string): Promise<AdminAccount | null>;
  findAdminByEmail(email: string): Promise<AdminAccount | null>;
  /** Lève « Ce compte existe déjà. » si l'e-mail est pris */
  createAdmin(email: string, password: string, role: AdminRole): Promise<AdminAccount>;
  updateAdminRole(id: string, role: AdminRole): Promise<void>;
  setAdminPassword(id: string, password: string): Promise<void>;
  deleteAdmin(id: string): Promise<void>;
  /** Change à chaque nouveau mot de passe : rend les liens de réinitialisation à usage unique */
  adminPasswordVersion(id: string): Promise<string | null>;
}
