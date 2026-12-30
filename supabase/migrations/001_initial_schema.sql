-- ============================================================================
-- KUZAN STORE — Production PostgreSQL Schema & Row Level Security (Supabase)
-- Currency: Tunisian Dinar stored in integer millimes (1.000 DT = 1000)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Private schema for internal RLS helper functions (not exposed via PostgREST)
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum (
    'super_admin',
    'admin',
    'confirmateur',
    'stock_manager',
    'finance',
    'partner'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.partner_status as enum ('pending', 'approved', 'suspended', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.commission_type as enum ('fixed', 'percent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'nouvelle_commande',
    'a_confirmer',
    'confirmee',
    'transmise_fournisseur',
    'en_livraison',
    'livree',
    'paiement_recu',
    'annulee',
    'retournee',
    'pas_de_reponse'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ledger_entry_type as enum ('pending', 'eligible', 'voided', 'payout');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.offer_type as enum ('buy_x_price', 'bundle_pack', 'promo_code', 'flash_sale');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. PROFILES (Staff & Partners linked to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  role public.user_role not null default 'partner',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Secure helper in private schema to avoid recursive RLS on public.profiles
create or replace function app_private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

revoke all on function app_private.current_user_role() from public;
grant execute on function app_private.current_user_role() to authenticated;

create or replace function app_private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    app_private.current_user_role() in ('super_admin', 'admin', 'confirmateur', 'stock_manager', 'finance'),
    false
  );
$$;

revoke all on function app_private.is_staff() from public;
grant execute on function app_private.is_staff() to authenticated;

-- ----------------------------------------------------------------------------
-- 3. PARTNERS (KUZAN PARTNERS Network)
-- ----------------------------------------------------------------------------
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]{1,30}[a-z0-9]$'),
  store_name text not null,
  bio_fr text default '',
  bio_ar text default '',
  phone text not null,
  city text not null,
  payout_method text not null default 'd17', -- d17, virement, especes
  payout_account text default '',
  status public.partner_status not null default 'pending',
  theme_config jsonb not null default '{}'::jsonb,
  approved_at timestamptz,
  approved_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_partners_slug on public.partners (slug);
create index if not exists idx_partners_status on public.partners (status);

-- ----------------------------------------------------------------------------
-- 4. GOVERNORATES (24 Tunisian Governorates + COD delivery fees)
-- ----------------------------------------------------------------------------
create table if not exists public.governorates (
  code text primary key,
  name_fr text not null,
  name_ar text not null,
  delivery_fee_millimes integer not null check (delivery_fee_millimes >= 0),
  estimated_days text not null default '24-48h',
  is_active boolean not null default true
);

-- ----------------------------------------------------------------------------
-- 5. SUPPLIERS & CATEGORIES
-- ----------------------------------------------------------------------------
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email text,
  city text,
  api_config jsonb not null default '{}'::jsonb, -- future API sync
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fr text not null,
  name_ar text not null,
  icon text default 'package',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. PRODUCTS (Cost price strictly hidden from public & partners)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  category_id uuid not null references public.categories (id),
  supplier_id uuid references public.suppliers (id),
  name_fr text not null,
  name_ar text not null,
  description_fr text not null default '',
  description_ar text not null default '',
  cost_price_millimes integer not null check (cost_price_millimes >= 0),
  sale_price_millimes integer not null check (sale_price_millimes > 0),
  compare_at_price_millimes integer,
  commission_type public.commission_type not null default 'fixed',
  commission_value integer not null check (commission_value >= 0), -- millimes if fixed, basis points or % if percent
  stock_available integer not null default 0 check (stock_available >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0),
  images jsonb not null default '[]'::jsonb,
  ad_creatives jsonb not null default '[]'::jsonb, -- marketing images/videos for partners
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_supplier on public.products (supplier_id);
create index if not exists idx_products_active on public.products (is_active) where is_active = true;

-- Safe public catalog view (NEVER exposes cost_price_millimes or supplier_id)
create or replace view public.public_products_catalog
with (security_invoker = false) -- controlled projection via grant
as
select
  id,
  sku,
  slug,
  category_id,
  name_fr,
  name_ar,
  description_fr,
  description_ar,
  sale_price_millimes,
  compare_at_price_millimes,
  stock_available,
  images,
  is_featured,
  is_active,
  created_at
from public.products
where is_active = true;

-- ----------------------------------------------------------------------------
-- 7. OFFERS, PACKS & PROMO CODES
-- ----------------------------------------------------------------------------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  type public.offer_type not null,
  title_fr text not null,
  title_ar text not null,
  description_fr text default '',
  description_ar text default '',
  product_id uuid references public.products (id) on delete set null,
  min_quantity integer not null default 1,
  bundle_price_millimes integer,
  discount_percent integer check (discount_percent between 0 and 90),
  promo_code text unique,
  partner_commission_override_millimes integer,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. ORDERS, ITEMS & STATUS HISTORY
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  partner_id uuid references public.partners (id),
  status public.order_status not null default 'nouvelle_commande',
  customer_name text not null,
  customer_phone text not null,
  customer_phone_normalized text not null, -- 8 digits Tunisian format for anti-fraud
  governorate_code text not null references public.governorates (code),
  city text not null,
  address text not null,
  customer_note text default '',
  promo_code_used text,
  subtotal_millimes integer not null check (subtotal_millimes >= 0),
  delivery_fee_millimes integer not null check (delivery_fee_millimes >= 0),
  discount_millimes integer not null default 0 check (discount_millimes >= 0),
  total_millimes integer not null check (total_millimes >= 0),
  partner_commission_millimes integer not null default 0 check (partner_commission_millimes >= 0),
  cost_total_millimes integer not null default 0 check (cost_total_millimes >= 0),
  net_profit_millimes integer not null default 0,
  risk_flags jsonb not null default '[]'::jsonb,
  cancellation_reason text,
  internal_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_partner on public.orders (partner_id);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_phone_norm on public.orders (customer_phone_normalized);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  product_name_snapshot text not null,
  quantity integer not null check (quantity > 0),
  unit_price_millimes integer not null,
  unit_cost_millimes integer not null,
  unit_commission_millimes integer not null default 0,
  line_total_millimes integer not null
);

create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_product on public.order_items (product_id);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  changed_by uuid references public.profiles (id),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_history_order on public.order_status_history (order_id);

-- ----------------------------------------------------------------------------
-- 9. COMMISSION LEDGER, PAYOUTS & EXPENSES
-- ----------------------------------------------------------------------------
create table if not exists public.commission_ledger (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete restrict,
  order_id uuid references public.orders (id) on delete set null,
  entry_type public.ledger_entry_type not null,
  amount_millimes integer not null,
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_ledger_partner on public.commission_ledger (partner_id);
create index if not exists idx_ledger_order on public.commission_ledger (order_id);

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete restrict,
  amount_millimes integer not null check (amount_millimes > 0),
  method text not null, -- D17, Virement bancaire, Espèces
  reference text,
  note text,
  paid_by uuid references public.profiles (id),
  paid_at timestamptz not null default now()
);

create index if not exists idx_payouts_partner on public.payouts (partner_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null, -- ads, delivery_loss, packaging, software, salaries, other
  label text not null,
  amount_millimes integer not null check (amount_millimes > 0),
  incurred_on date not null default current_date,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (Strict Multi-Role Isolation)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.partners enable row level security;
alter table public.governorates enable row level security;
alter table public.suppliers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.offers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.commission_ledger enable row level security;
alter table public.payouts enable row level security;
alter table public.expenses enable row level security;

-- Profiles: users read own profile; staff read all
create policy "profiles_select_own_or_staff" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or app_private.is_staff());

-- Governorates & Categories & Offers: publicly readable
create policy "governorates_public_read" on public.governorates
  for select to anon, authenticated
  using (is_active = true);

create policy "categories_public_read" on public.categories
  for select to anon, authenticated
  using (is_active = true or app_private.is_staff());

create policy "offers_public_read" on public.offers
  for select to anon, authenticated
  using (is_active = true or app_private.is_staff());

-- Partners: approved storefronts public; partners read/update own; staff manage all
create policy "partners_public_approved" on public.partners
  for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or app_private.is_staff());

create policy "partners_update_own" on public.partners
  for update to authenticated
  using (user_id = (select auth.uid()) or app_private.is_staff())
  with check (user_id = (select auth.uid()) or app_private.is_staff());

-- Products, Suppliers, Expenses: full table restricted to staff (public/partners use safe server endpoints/views)
create policy "products_staff_all" on public.products
  for all to authenticated
  using (app_private.is_staff())
  with check (app_private.is_staff());

create policy "suppliers_staff_all" on public.suppliers
  for all to authenticated
  using (app_private.is_staff())
  with check (app_private.is_staff());

create policy "expenses_staff_all" on public.expenses
  for all to authenticated
  using (app_private.current_user_role() in ('super_admin', 'admin', 'finance'))
  with check (app_private.current_user_role() in ('super_admin', 'admin', 'finance'));

-- Orders: staff manage all; partners NEVER directly read raw orders table (use masked server API/view)
create policy "orders_staff_all" on public.orders
  for all to authenticated
  using (app_private.is_staff())
  with check (app_private.is_staff());

-- Ledger & Payouts: partners read ONLY their own rows; finance/admin manage
create policy "ledger_partner_own_or_staff" on public.commission_ledger
  for select to authenticated
  using (
    app_private.is_staff()
    or exists (
      select 1 from public.partners p
      where p.id = commission_ledger.partner_id
        and p.user_id = (select auth.uid())
    )
  );

create policy "payouts_partner_own_or_staff" on public.payouts
  for select to authenticated
  using (
    app_private.is_staff()
    or exists (
      select 1 from public.partners p
      where p.id = payouts.partner_id
        and p.user_id = (select auth.uid())
    )
  );
