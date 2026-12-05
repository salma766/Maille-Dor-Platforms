'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  price: number;
  originalPrice: number;
  color: string | null;
  quantity: number;
};

type CartState = { items: CartItem[]; coupon: string | null };

type CartContextValue = CartState & {
  ready: boolean;
  count: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  add: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  setQuantity: (productId: string, color: string | null, quantity: number) => void;
  remove: (productId: string, color: string | null) => void;
  setCoupon: (code: string | null) => void;
  /** Remplace les lignes par la version recalculée par le serveur */
  sync: (items: CartItem[]) => void;
  clear: () => void;
};

const KEY = 'mailledor.cart.v1';
const CartContext = createContext<CartContextValue | null>(null);

const same = (a: { productId: string; color: string | null }, b: { productId: string; color: string | null }) =>
  a.productId === b.productId && (a.color ?? '') === (b.color ?? '');

/** Relit le panier stocké en écartant toute donnée abîmée ou modifiée à la main */
function parseCart(raw: string | null): CartState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.items)) return null;
    const items: CartItem[] = data.items
      .filter((i: Partial<CartItem>) => i && typeof i.productId === 'string' && i.productId.length <= 64 && typeof i.name === 'string')
      .slice(0, 50)
      .map((i: CartItem) => ({
        productId: i.productId,
        slug: String(i.slug ?? ''),
        name: i.name,
        image: typeof i.image === 'string' ? i.image : null,
        price: Number(i.price) || 0,
        originalPrice: Number(i.originalPrice) || Number(i.price) || 0,
        color: typeof i.color === 'string' ? i.color.slice(0, 60) : null,
        quantity: Math.max(1, Math.min(20, Math.floor(Number(i.quantity)) || 1)),
      }));
    const coupon = typeof data.coupon === 'string' && data.coupon.length <= 40 ? data.coupon : null;
    return { items, coupon };
  } catch {
    return null;
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>({ items: [], coupon: null });
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Le panier persiste dans le navigateur, entre les pages et les visites
  useEffect(() => {
    let saved: CartState | null = null;
    try {
      saved = parseCart(localStorage.getItem(KEY));
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du stockage local au montage
    if (saved) setState(saved);
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      setState(parseCart(e.newValue) ?? { items: [], coupon: null });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, ready]);

  const add = useCallback<CartContextValue['add']>((item, quantity = 1) => {
    setState((s) => {
      const existing = s.items.find((i) => same(i, item));
      const items = existing
        ? s.items.map((i) => (same(i, item) ? { ...i, ...item, quantity: Math.min(20, i.quantity + quantity) } : i))
        : [...s.items, { ...item, quantity: Math.min(20, quantity) }];
      return { ...s, items };
    });
    setDrawerOpen(true);
  }, []);

  const setQuantity = useCallback<CartContextValue['setQuantity']>((productId, color, quantity) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (same(i, { productId, color }) ? { ...i, quantity: Math.max(1, Math.min(20, quantity)) } : i)),
    }));
  }, []);

  const remove = useCallback<CartContextValue['remove']>((productId, color) => {
    setState((s) => ({ ...s, items: s.items.filter((i) => !same(i, { productId, color })) }));
  }, []);

  const setCoupon = useCallback((coupon: string | null) => setState((s) => ({ ...s, coupon })), []);
  const sync = useCallback((items: CartItem[]) => setState((s) => ({ ...s, items })), []);
  const clear = useCallback(() => setState({ items: [], coupon: null }), []);

  const value = useMemo<CartContextValue>(() => {
    const count = state.items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = state.items.reduce((n, i) => n + i.price * i.quantity, 0);
    return { ...state, ready, count, subtotal, drawerOpen, setDrawerOpen, add, setQuantity, remove, setCoupon, sync, clear };
  }, [state, ready, drawerOpen, add, setQuantity, remove, setCoupon, sync, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}
