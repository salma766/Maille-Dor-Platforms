-- MAILLE D'OR : schéma initial
-- À exécuter dans Supabase (SQL Editor) ou via `supabase db push`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Administrateurs (liés aux comptes Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image text,
  position integer not null default 0,
  active boolean not null default true,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  category_id uuid references public.categories (id) on delete set null,
  price numeric(10, 3) not null check (price >= 0),
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'made_to_order', 'out_of_stock')),
  visible boolean not null default true,
  label text check (label in ('new', 'bestseller', 'limited', 'sale')),
  is_new boolean not null default false,
  is_bestseller boolean not null default false,
  materials text not null default '',
  dimensions text not null default '',
  colors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  alt text not null default '',
  position integer not null default 0
);
create index if not exists product_images_product_idx on public.product_images (product_id, position);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  promo_price numeric(10, 3) not null check (promo_price > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);
create index if not exists promotions_product_idx on public.promotions (product_id);

-- ---------------------------------------------------------------------------
-- Coupons
-- ---------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  type text not null check (type in ('percent', 'fixed')),
  value numeric(10, 3) not null check (value > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  min_order numeric(10, 3) check (min_order is null or min_order >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (type <> 'percent' or value <= 100)
);

-- Réservation atomique d'une utilisation (évite de dépasser max_uses en cas de commandes simultanées)
create or replace function public.redeem_coupon(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  update public.coupons
     set used_count = used_count + 1
   where id = p_id and active and (max_uses is null or used_count < max_uses)
  returning true into ok;
  return coalesce(ok, false);
end $$;

create or replace function public.release_coupon(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.coupons set used_count = greatest(used_count - 1, 0) where id = p_id;
$$;

revoke execute on function public.redeem_coupon(uuid) from public, anon, authenticated;
revoke execute on function public.release_coupon(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Clients et commandes (les lignes sont des copies figées)
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  phone text not null,
  phone_key text not null unique,
  phone2 text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references public.customers (id) on delete set null,
  first_name text not null,
  last_name text not null,
  phone text not null,
  phone2 text,
  address text,
  customer_note text,
  subtotal numeric(10, 3) not null,
  coupon_code text,
  discount numeric(10, 3) not null default 0,
  delivery_fee numeric(10, 3) not null default 0,
  total numeric(10, 3) not null,
  status text not null default 'new' check (status in ('new', 'pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  product_slug text not null,
  image text,
  color text,
  unit_price numeric(10, 3) not null,
  original_price numeric(10, 3) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(10, 3) not null
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- Contenu du site et newsletter
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Sécurité : RLS partout. Le serveur Next.js utilise la clé service (jamais exposée au navigateur).
-- Les politiques ci-dessous limitent ce qu'une clé publique (anon) pourrait lire.
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.promotions enable row level security;
alter table public.coupons enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Lecture publique : uniquement ce qui est visible
create policy "public read categories" on public.categories for select using (active);
create policy "public read products" on public.products for select using (
  visible and (category_id is null or exists (select 1 from public.categories c where c.id = category_id and c.active))
);
create policy "public read images" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and p.visible)
);
create policy "public read promotions" on public.promotions for select using (
  active and exists (select 1 from public.products p where p.id = product_id and p.visible)
);
create policy "public read settings" on public.settings for select using (true);

-- Administrateurs connectés : accès complet
create policy "admin all categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all images" on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all promotions" on public.promotions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all coupons" on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all customers" on public.customers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all order_items" on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read subscribers" on public.newsletter_subscribers for select to authenticated using (public.is_admin());
create policy "admin self read" on public.admin_users for select to authenticated using (id = auth.uid());

-- Aucune politique d'écriture pour anon : commandes, coupons et inscriptions passent par le serveur.

-- ---------------------------------------------------------------------------
-- Stockage des images (lecture publique, écriture serveur uniquement)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;
