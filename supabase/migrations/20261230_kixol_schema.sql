-- ============================================================================
-- Kixol Storefront, Admin Dashboard, QR Loyalty & Reservations Schema
-- Project: hkzeyvyuupwvvbjeeudq
-- NOTE: Product photos are strictly local static paths (/images/products/... &
-- /api/static-images/...). ZERO Supabase Storage buckets are used.
-- ============================================================================

create schema if not exists kixol_private;
revoke all on schema kixol_private from public;

-- 1. STORE SETTINGS
create table if not exists public.store_settings (
  id smallint primary key default 1 check (id = 1),
  stamps_for_free integer not null default 9 check (stamps_for_free between 1 and 50),
  birthday_discount_percent integer not null default 50 check (birthday_discount_percent between 0 and 100),
  updated_at timestamptz not null default now()
);

-- 2. ADMIN USERS (Phone + Salted Scrypt Passcode Authentication)
create table if not exists public.admin_users (
  id text primary key,
  phone text not null unique,
  name text not null,
  role text not null default 'owner' check (role in ('owner', 'manager', 'cashier')),
  passcode_hash text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.admin_users add column if not exists passcode_hash text;

-- 2b. ADMIN SECURITY AUDIT LOGS
create table if not exists public.admin_audit_logs (
  id text primary key,
  admin_phone text not null,
  admin_name text not null,
  action text not null,
  details text not null default '',
  ip text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs(created_at desc);

-- 3. ADMIN SESSIONS (Hashed 256-bit HttpOnly session tokens)
create table if not exists public.admin_sessions (
  token_hash text primary key,
  admin_id text not null references public.admin_users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_sessions_admin_id on public.admin_sessions(admin_id);
create index if not exists idx_admin_sessions_expires_at on public.admin_sessions(expires_at);

-- 4. PRODUCTS (Static photo paths only — NO Supabase Storage)
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  category text not null default 'sauce' check (category in ('classic', 'sauce', 'bar')),
  name_en text not null,
  name_ar text not null,
  topping_en text not null,
  topping_ar text not null,
  topping_price integer not null default 0 check (topping_price >= 0),
  small_price integer not null check (small_price >= 0),
  medium_price integer not null check (medium_price >= 0),
  description_en text not null default '',
  description_ar text not null default '',
  badge_en text,
  badge_ar text,
  image text not null default '',
  under_topping_layer_image text,
  topping_layer_image text,
  layer_accent text default '#632713',
  default_view text not null default 'layers' check (default_view in ('layers', 'photo')),
  is_active boolean not null default true,
  is_out_of_stock boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products add column if not exists is_out_of_stock boolean not null default false;
create index if not exists idx_products_active_sort on public.products(is_active, sort_order);

-- 5. EXTRA TOPPINGS & ADD-ONS
create table if not exists public.extra_toppings (
  id text primary key,
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  price integer not null check (price >= 0),
  category text not null default 'sauce' check (category in ('sauce', 'bar', 'special')),
  is_active boolean not null default true,
  is_out_of_stock boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.extra_toppings add column if not exists is_out_of_stock boolean not null default false;
create index if not exists idx_extra_toppings_active_sort on public.extra_toppings(is_active, sort_order);

-- 6. LOYALTY QR CUSTOMERS (Name, Phone & Birthday — email optional/not required)
create table if not exists public.customers (
  id text primary key,
  member_code text not null unique,
  name text not null,
  phone text not null,
  email text not null default '',
  birth_date date not null,
  stamps integer not null default 0 check (stamps >= 0),
  total_purchases integer not null default 0 check (total_purchases >= 0),
  free_rewards_available integer not null default 0 check (free_rewards_available >= 0),
  free_rewards_redeemed integer not null default 0 check (free_rewards_redeemed >= 0),
  birthday_discount_redeemed_year integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_customers_phone on public.customers(phone);
create index if not exists idx_customers_email on public.customers(lower(email));
create index if not exists idx_customers_created_at on public.customers(created_at desc);

-- 7. PURCHASE & REDEMPTION LOGS
create table if not exists public.purchase_logs (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  type text not null check (type in ('purchase', 'free_redeem', 'birthday_discount')),
  item_summary text not null,
  note text,
  stamps_after integer not null default 0,
  free_rewards_after integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_purchase_logs_customer_created on public.purchase_logs(customer_id, created_at desc);

-- 8. RESERVATIONS & FAMILY SIZE PRE-ORDERS
create table if not exists public.reservations (
  id text primary key,
  reservation_code text not null unique,
  type text not null check (type in ('standard', 'family')),
  customer_id text references public.customers(id) on delete set null,
  member_code text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  pickup_date date not null,
  pickup_time text not null,
  items jsonb not null default '[]'::jsonb,
  extras jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0 check (subtotal >= 0),
  birthday_discount_applied boolean not null default false,
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_price integer not null default 0 check (total_price >= 0),
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'ready', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_reservations_created_at on public.reservations(created_at desc);
create index if not exists idx_reservations_phone on public.reservations(customer_phone);
create index if not exists idx_reservations_member_code on public.reservations(member_code);
create index if not exists idx_reservations_status on public.reservations(status);

-- ============================================================================
-- UPDATED_AT TRIGGER HELPER
-- ============================================================================
create or replace function kixol_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
for each row execute function kixol_private.set_updated_at();

drop trigger if exists trg_extra_toppings_updated_at on public.extra_toppings;
create trigger trg_extra_toppings_updated_at before update on public.extra_toppings
for each row execute function kixol_private.set_updated_at();

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at before update on public.customers
for each row execute function kixol_private.set_updated_at();

drop trigger if exists trg_reservations_updated_at on public.reservations;
create trigger trg_reservations_updated_at before update on public.reservations
for each row execute function kixol_private.set_updated_at();

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at before update on public.store_settings
for each row execute function kixol_private.set_updated_at();

-- ============================================================================
-- PRIVATE ADMIN SESSION VERIFIER & PHONE-ONLY LOGIN RPCs
-- ============================================================================
create or replace function kixol_private.request_header(header_name text)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (nullif(current_setting('request.headers', true), '')::jsonb ->> lower(header_name)),
    ''
  );
$$;

create or replace function kixol_private.is_valid_admin_session()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_sessions s
    join public.admin_users u on u.id = s.admin_id
    where s.token_hash = kixol_private.request_header('x-kixol-admin-token')
      and s.expires_at > now()
      and u.is_active = true
  );
$$;

-- Fetch admin auth hash securely for server-side scrypt verification (never lists all admins)
create or replace function public.kixol_admin_get_auth(p_phone text)
returns table (
  admin_id text,
  phone text,
  name text,
  role text,
  passcode_hash text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean text;
begin
  v_clean := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if v_clean like '20%' and length(v_clean) = 12 then
    v_clean := '0' || substring(v_clean from 3);
  elsif v_clean like '0020%' and length(v_clean) = 14 then
    v_clean := '0' || substring(v_clean from 5);
  end if;

  return query
  select u.id, u.phone, u.name, u.role, u.passcode_hash
  from public.admin_users u
  where u.is_active = true
    and (
      regexp_replace(u.phone, '\D', '', 'g') = v_clean
      or (regexp_replace(u.phone, '\D', '', 'g') like '20%' and '0' || substring(regexp_replace(u.phone, '\D', '', 'g') from 3) = v_clean)
    )
  limit 1;
end;
$$;

-- Phone + Passcode verified session creation: stores hashed session token
create or replace function public.kixol_admin_login(
  p_phone text,
  p_token_hash text,
  p_expires_at timestamptz
)
returns table (
  ok boolean,
  admin_id text,
  phone text,
  name text,
  role text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user public.admin_users%rowtype;
  v_clean text;
begin
  v_clean := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  -- Normalize Egyptian phone formats: +201140951093 / 201140951093 -> 01140951093
  if v_clean like '20%' and length(v_clean) = 12 then
    v_clean := '0' || substring(v_clean from 3);
  elsif v_clean like '0020%' and length(v_clean) = 14 then
    v_clean := '0' || substring(v_clean from 5);
  end if;

  select * into v_user
  from public.admin_users u
  where u.is_active = true
    and (
      regexp_replace(u.phone, '\D', '', 'g') = v_clean
      or (regexp_replace(u.phone, '\D', '', 'g') like '20%' and '0' || substring(regexp_replace(u.phone, '\D', '', 'g') from 3) = v_clean)
    )
  limit 1;

  if not found then
    return query select false, null::text, null::text, null::text, null::text;
    return;
  end if;

  -- Clean expired sessions & insert new hashed token
  delete from public.admin_sessions where expires_at <= now();
  insert into public.admin_sessions (token_hash, admin_id, expires_at)
  values (p_token_hash, v_user.id, p_expires_at)
  on conflict (token_hash) do update set expires_at = excluded.expires_at;

  return query select true, v_user.id, v_user.phone, v_user.name, v_user.role;
end;
$$;

create or replace function public.kixol_admin_me(p_token_hash text)
returns table (
  ok boolean,
  admin_id text,
  phone text,
  name text,
  role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select true, u.id, u.phone, u.name, u.role
  from public.admin_sessions s
  join public.admin_users u on u.id = s.admin_id
  where s.token_hash = p_token_hash
    and s.expires_at > now()
    and u.is_active = true
  limit 1;
$$;

create or replace function public.kixol_admin_logout(p_token_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.admin_sessions where token_hash = p_token_hash;
$$;

-- Normalized single-customer lookup RPC (supports Egyptian phone formats +20/01..., KXL-code, or 6-digit code)
create or replace function public.kixol_lookup_customer(p_query text)
returns setof public.customers
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_raw text;
  v_digits text;
  v_code text;
begin
  v_raw := trim(coalesce(p_query, ''));
  if v_raw = '' then
    return;
  end if;

  -- Convert Arabic-Indic / Persian digits to ASCII 0-9
  v_raw := translate(v_raw, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789');
  v_digits := regexp_replace(v_raw, '\D', '', 'g');

  if v_digits like '0020%' and length(v_digits) = 14 then
    v_digits := '0' || substring(v_digits from 5);
  elsif v_digits like '20%' and length(v_digits) = 12 then
    v_digits := '0' || substring(v_digits from 3);
  elsif length(v_digits) = 10 and v_digits like '1%' then
    v_digits := '0' || v_digits;
  end if;

  if upper(v_raw) ~ 'KXL[\s-]?[0-9]{5,8}' then
    v_code := 'KXL-' || (regexp_match(upper(v_raw), 'KXL[\s-]?([0-9]{5,8})'))[1];
  elsif length(v_digits) = 6 and v_raw ~ '^[0-9\s]+$' then
    v_code := 'KXL-' || v_digits;
  else
    v_code := upper(v_raw);
  end if;

  return query
  select c.*
  from public.customers c
  where upper(c.member_code) = v_code
     or c.id = v_raw
     or (v_raw like '%@%' and lower(c.email) = lower(v_raw))
     or (
       length(v_digits) >= 8
       and (
         regexp_replace(c.phone, '\D', '', 'g') = v_digits
         or (regexp_replace(c.phone, '\D', '', 'g') like '20%' and '0' || substring(regexp_replace(c.phone, '\D', '', 'g') from 3) = v_digits)
         or (regexp_replace(c.phone, '\D', '', 'g') like '0020%' and '0' || substring(regexp_replace(c.phone, '\D', '', 'g') from 5) = v_digits)
       )
     )
  limit 1;
end;
$$;

-- ============================================================================
-- EXPLICIT GRANTS & STRICT ROW LEVEL SECURITY (RLS) ON EVERY PUBLIC TABLE
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant usage on schema kixol_private to anon, authenticated;
grant execute on function kixol_private.request_header(text) to anon, authenticated;
grant execute on function kixol_private.is_valid_admin_session() to anon, authenticated;
grant execute on function public.kixol_admin_get_auth(text) to anon, authenticated;
grant execute on function public.kixol_admin_login(text, text, timestamptz) to anon, authenticated;
grant execute on function public.kixol_admin_me(text) to anon, authenticated;
grant execute on function public.kixol_admin_logout(text) to anon, authenticated;
grant execute on function public.kixol_lookup_customer(text) to anon, authenticated;

grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.extra_toppings to anon, authenticated;
grant select, update on public.store_settings to anon, authenticated;
grant select, insert, update, delete on public.admin_users to anon, authenticated;
grant select, delete on public.admin_sessions to anon, authenticated;
grant select, insert on public.admin_audit_logs to anon, authenticated;
grant select, insert, update, delete on public.customers to anon, authenticated;
grant select, insert on public.purchase_logs to anon, authenticated;
grant select, insert, update, delete on public.reservations to anon, authenticated;

alter table public.store_settings enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.products enable row level security;
alter table public.extra_toppings enable row level security;
alter table public.customers enable row level security;
alter table public.purchase_logs enable row level security;
alter table public.reservations enable row level security;

-- Store Settings Policies
drop policy if exists "store_settings_select" on public.store_settings;
create policy "store_settings_select" on public.store_settings
  for select to anon, authenticated using (true);

drop policy if exists "store_settings_update_admin" on public.store_settings;
create policy "store_settings_update_admin" on public.store_settings
  for update to anon, authenticated
  using (kixol_private.is_valid_admin_session())
  with check (kixol_private.is_valid_admin_session());

-- Admin Users Policies (Strictly Admin-Only)
drop policy if exists "admin_users_admin_select" on public.admin_users;
create policy "admin_users_admin_select" on public.admin_users
  for select to anon, authenticated using (kixol_private.is_valid_admin_session());

drop policy if exists "admin_users_admin_insert" on public.admin_users;
create policy "admin_users_admin_insert" on public.admin_users
  for insert to anon, authenticated with check (kixol_private.is_valid_admin_session());

drop policy if exists "admin_users_admin_update" on public.admin_users;
create policy "admin_users_admin_update" on public.admin_users
  for update to anon, authenticated
  using (kixol_private.is_valid_admin_session())
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "admin_users_admin_delete" on public.admin_users;
create policy "admin_users_admin_delete" on public.admin_users
  for delete to anon, authenticated using (kixol_private.is_valid_admin_session());

-- Admin Sessions Policies (Strictly Admin-Only)
drop policy if exists "admin_sessions_admin_select" on public.admin_sessions;
create policy "admin_sessions_admin_select" on public.admin_sessions
  for select to anon, authenticated using (kixol_private.is_valid_admin_session());

drop policy if exists "admin_sessions_admin_delete" on public.admin_sessions;
create policy "admin_sessions_admin_delete" on public.admin_sessions
  for delete to anon, authenticated using (kixol_private.is_valid_admin_session());

-- Admin Audit Logs Policies (Strictly Admin-Only)
drop policy if exists "admin_audit_logs_admin_select" on public.admin_audit_logs;
create policy "admin_audit_logs_admin_select" on public.admin_audit_logs
  for select to anon, authenticated using (kixol_private.is_valid_admin_session());

drop policy if exists "admin_audit_logs_admin_insert" on public.admin_audit_logs;
create policy "admin_audit_logs_admin_insert" on public.admin_audit_logs
  for insert to anon, authenticated with check (kixol_private.is_valid_admin_session());

-- Products Policies (Public sees active items; Admin manages all)
drop policy if exists "products_select" on public.products;
create policy "products_select" on public.products
  for select to anon, authenticated
  using (is_active = true or kixol_private.is_valid_admin_session());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert" on public.products
  for insert to anon, authenticated
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update" on public.products
  for update to anon, authenticated
  using (kixol_private.is_valid_admin_session())
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete" on public.products
  for delete to anon, authenticated
  using (kixol_private.is_valid_admin_session());

-- Extra Toppings Policies
drop policy if exists "extra_toppings_select" on public.extra_toppings;
create policy "extra_toppings_select" on public.extra_toppings
  for select to anon, authenticated
  using (is_active = true or kixol_private.is_valid_admin_session());

drop policy if exists "extra_toppings_admin_insert" on public.extra_toppings;
create policy "extra_toppings_admin_insert" on public.extra_toppings
  for insert to anon, authenticated
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "extra_toppings_admin_update" on public.extra_toppings;
create policy "extra_toppings_admin_update" on public.extra_toppings
  for update to anon, authenticated
  using (kixol_private.is_valid_admin_session())
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "extra_toppings_admin_delete" on public.extra_toppings;
create policy "extra_toppings_admin_delete" on public.extra_toppings
  for delete to anon, authenticated
  using (kixol_private.is_valid_admin_session());

-- Customers Policies (Admin sees all; individual lookup scoped via server header; self-registration insert)
drop policy if exists "customers_select" on public.customers;
create policy "customers_select" on public.customers
  for select to anon, authenticated
  using (
    kixol_private.is_valid_admin_session()
    or (
      kixol_private.request_header('x-kixol-customer-lookup') <> ''
      and (
        upper(member_code) = upper(kixol_private.request_header('x-kixol-customer-lookup'))
        or phone = kixol_private.request_header('x-kixol-customer-lookup')
        or lower(email) = lower(kixol_private.request_header('x-kixol-customer-lookup'))
        or id = kixol_private.request_header('x-kixol-customer-lookup')
      )
    )
  );

drop policy if exists "customers_insert_public" on public.customers;
create policy "customers_insert_public" on public.customers
  for insert to anon, authenticated
  with check (length(trim(name)) >= 2 and length(trim(phone)) >= 8);

drop policy if exists "customers_update_admin_or_bday" on public.customers;
create policy "customers_update_admin_or_bday" on public.customers
  for update to anon, authenticated
  using (
    kixol_private.is_valid_admin_session()
    or (
      kixol_private.request_header('x-kixol-customer-lookup') <> ''
      and upper(member_code) = upper(kixol_private.request_header('x-kixol-customer-lookup'))
    )
  )
  with check (
    kixol_private.is_valid_admin_session()
    or (
      kixol_private.request_header('x-kixol-customer-lookup') <> ''
      and upper(member_code) = upper(kixol_private.request_header('x-kixol-customer-lookup'))
    )
  );

drop policy if exists "customers_delete_admin" on public.customers;
create policy "customers_delete_admin" on public.customers
  for delete to anon, authenticated using (kixol_private.is_valid_admin_session());

-- Purchase Logs Policies
drop policy if exists "purchase_logs_select" on public.purchase_logs;
create policy "purchase_logs_select" on public.purchase_logs
  for select to anon, authenticated
  using (
    kixol_private.is_valid_admin_session()
    or exists (
      select 1 from public.customers c
      where c.id = purchase_logs.customer_id
        and kixol_private.request_header('x-kixol-customer-lookup') <> ''
        and (
          upper(c.member_code) = upper(kixol_private.request_header('x-kixol-customer-lookup'))
          or c.phone = kixol_private.request_header('x-kixol-customer-lookup')
          or lower(c.email) = lower(kixol_private.request_header('x-kixol-customer-lookup'))
          or c.id = kixol_private.request_header('x-kixol-customer-lookup')
        )
    )
  );

drop policy if exists "purchase_logs_insert" on public.purchase_logs;
create policy "purchase_logs_insert" on public.purchase_logs
  for insert to anon, authenticated
  with check (
    kixol_private.is_valid_admin_session()
    or (
      type = 'birthday_discount'
      and kixol_private.request_header('x-kixol-customer-lookup') <> ''
    )
  );

-- Reservations Policies
drop policy if exists "reservations_select" on public.reservations;
create policy "reservations_select" on public.reservations
  for select to anon, authenticated
  using (
    kixol_private.is_valid_admin_session()
    or (
      kixol_private.request_header('x-kixol-res-lookup') <> ''
      and (
        customer_phone = kixol_private.request_header('x-kixol-res-lookup')
        or upper(coalesce(member_code, '')) = upper(kixol_private.request_header('x-kixol-res-lookup'))
      )
    )
  );

drop policy if exists "reservations_insert_public" on public.reservations;
create policy "reservations_insert_public" on public.reservations
  for insert to anon, authenticated
  with check (length(trim(customer_name)) >= 2 and length(trim(customer_phone)) >= 8);

drop policy if exists "reservations_update_admin" on public.reservations;
create policy "reservations_update_admin" on public.reservations
  for update to anon, authenticated
  using (kixol_private.is_valid_admin_session())
  with check (kixol_private.is_valid_admin_session());

drop policy if exists "reservations_delete_admin" on public.reservations;
create policy "reservations_delete_admin" on public.reservations
  for delete to anon, authenticated
  using (kixol_private.is_valid_admin_session());

-- ============================================================================
-- SEED DEFAULT SETTINGS, OWNER PHONE, OFFICIAL KIXOL PRODUCTS & EXTRAS
-- ============================================================================
insert into public.store_settings (id, stamps_for_free, birthday_discount_percent)
values (1, 9, 50)
on conflict (id) do nothing;

insert into public.admin_users (id, phone, name, role, is_active)
values ('adm_owner_kixol', '01140951093', 'Kixol Owner', 'owner', true)
on conflict (phone) do nothing;

insert into public.products (
  id, slug, category, name_en, name_ar, topping_en, topping_ar,
  topping_price, small_price, medium_price, description_en, description_ar,
  badge_en, badge_ar, image, under_topping_layer_image, topping_layer_image,
  layer_accent, default_view, is_active, sort_order
) values
(
  'original-plain', 'original-plain', 'classic',
  'Original Layer Cake', 'كيك الطبقات الأصلي (سادة)',
  'Cracked Coffee Joy', 'بسكوت كوفي جوي مكسر',
  0, 170, 230,
  '3 repeating tiers of loose biscuit powder, whole biscuits & ultra-fluffy cheesecake cream, topped with crispy cracked Coffee Joy.',
  '٣ أدوار متكررة من البسكوت الباودر والبسكوت السليم وكريمة التشيز كيك الفلافي، متزينة ببسكوت كوفي جوي مكسر.',
  'Original Base', 'الأصلي',
  '', null, null,
  '#632713', 'layers', true, 1
),
(
  'pagmen-chocolate', 'pagmen-chocolate', 'sauce',
  'Pagmen Chocolate Layer Cake', 'كيك الطبقات بصوص شوكولاتة باجمن',
  'Pagmen Chocolate Sauce', 'صوص شوكولاتة باجمن',
  30, 200, 260,
  '3 tiers of biscuit powder, whole biscuits & cheesecake cream + crunchy cracked Coffee Joy finished with molten Pagmen Belgian chocolate.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك + كوفي جوي مكسر، متغرقة بصوص شوكولاتة باجمن البلجيكية الدافئة.',
  'Choco Lover', 'لعشاق الشوكولاتة',
  '', null, '/images/layers/topping-pagmen.png',
  '#4A1E10', 'layers', true, 2
),
(
  'lotus-biscoff', 'lotus-biscoff', 'sauce',
  'Lotus Biscoff Layer Cake', 'كيك الطبقات بصوص اللوتس',
  'Lotus Biscoff Sauce', 'صوص اللوتس بيسكوف',
  20, 190, 250,
  '3 tiers of biscuit powder, whole biscuits & cheesecake cream + cracked Coffee Joy topped generously with caramelized Lotus Biscoff sauce.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك + كوفي جوي مكسر، مع طبقة غنية من صوص اللوتس المكرمل.',
  'Best Seller', 'الأكثر طلباً',
  '', null, '/images/layers/topping-lotus.png',
  '#C67D3B', 'layers', true, 3
),
(
  'nutella', 'nutella', 'sauce',
  'Nutella Layer Cake', 'كيك الطبقات بالنوتيلا',
  'Nutella Sauce', 'صوص نوتيلا',
  20, 190, 250,
  '3 tiers of biscuit powder, whole biscuits & velvety cheesecake cream + crunchy Coffee Joy shards topped with silky hazelnut Nutella.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك + كوفي جوي مكسر، متزينة بصوص النوتيلا الغني بالبندق.',
  null, null,
  '', null, '/images/layers/topping-nutella.png',
  '#5B2B15', 'layers', true, 4
),
(
  'kinder-sauce', 'kinder-sauce', 'sauce',
  'Kinder Sauce Layer Cake', 'كيك الطبقات بصوص الكيندر',
  'Kinder Sauce', 'صوص كيندر',
  30, 200, 260,
  '3 tiers of biscuit powder, whole biscuits & cheesecake cream + cracked Coffee Joy drizzled with creamy golden-beige Morgan Kinder hazelnut sauce.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك + كوفي جوي مكسر، مع صوص الكيندر الكريمي بالبندق.',
  'Fan Favorite', 'المفضل للجميع',
  '', null, '/images/layers/topping-kinder-sauce.png?v=morgan',
  '#D8B07D', 'layers', true, 5
),
(
  'kitkat', 'kitkat', 'bar',
  'KitKat Crunch Layer Cake', 'كيك الطبقات بالكيت كات',
  'Belgian Choco + KitKat Bar', 'شوكولاتة بلجيكي + كيت كات',
  35, 205, 265,
  '3 tiers of biscuit powder, whole biscuits & fluffy cheesecake cream + cracked Coffee Joy drenched in liquid Belgian chocolate & crispy KitKat bars.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة فلافي + كوفي جوي مكسر، متغرقة شوكولاتة بلجيكي سائلة وفوقها أصابع كيت كات مقرمشة.',
  null, null,
  '', '/images/layers/topping-pagmen.png', '/images/layers/topping-kitkat.png',
  '#7A2D18', 'layers', true, 6
),
(
  'kinder-bueno', 'kinder-bueno', 'bar',
  'Kinder Bueno Layer Cake', 'كيك الطبقات بالكيندر بوينو',
  'Belgian Choco + Kinder Bueno', 'شوكولاتة بلجيكي + كيندر بوينو',
  35, 205, 265,
  '3 tiers of biscuit powder, whole biscuits & fluffy cheesecake cream + cracked Coffee Joy drenched in liquid Belgian chocolate & crisp Kinder Bueno bars.',
  '٣ أدوار بسكوت باودر وبسكوت سليم وكريمة فلافي + كوفي جوي مكسر، متغرقة شوكولاتة بلجيكي سائلة وفوقها قطع كيندر بوينو المقرمشة.',
  'Signature Hit', 'الأكثر مبيعاً',
  '', '/images/layers/topping-pagmen.png', '/images/layers/topping-kinder-bueno.png',
  '#9C5A2B', 'layers', true, 7
)
on conflict (id) do nothing;

-- Clear removed placeholder product photos on existing databases so layers show until real photos are uploaded
update public.products
set image = '', default_view = 'layers'
where image in (
  '/images/products/original-plain.jpg',
  '/images/products/pagmen-chocolate.jpg',
  '/images/products/lotus-biscoff.jpg',
  '/images/products/nutella-sauce.jpg',
  '/images/products/kinder-sauce.jpg',
  '/images/products/kitkat-bar.jpg',
  '/images/products/kinder-bueno.jpg',
  '/images/products/classic-ganache.jpg'
);

insert into public.extra_toppings (
  id, name_en, name_ar, description_en, description_ar, price, category, is_active, sort_order
) values
('extra-pagmen', 'Extra Pagmen Chocolate Sauce', 'إكسترا صوص شوكولاتة باجمن', 'Side cup of molten Belgian chocolate sauce', 'كب جانبي من صوص شوكولاتة باجمن الغني', 30, 'sauce', true, 1),
('extra-lotus', 'Extra Lotus Biscoff Sauce', 'إكسترا صوص لوتس بيسكوف', 'Warm caramelized Lotus Biscoff drizzle cup', 'كب صوص لوتس بيسكوف مكرمل دافئ', 20, 'sauce', true, 2),
('extra-nutella', 'Extra Nutella Sauce', 'إكسترا صوص نوتيلا', 'Rich hazelnut Nutella sauce cup', 'كب صوص نوتيلا غني بالبندق', 20, 'sauce', true, 3),
('extra-kinder-sauce', 'Extra Kinder Sauce', 'إكسترا صوص كيندر', 'Creamy golden-beige Morgan Kinder hazelnut sauce cup', 'كب صوص كيندر الكريمي بالبندق', 30, 'sauce', true, 4),
('extra-kitkat', 'Extra KitKat Bar', 'إكسترا بار كيت كات', 'Extra crushed crispy KitKat fingers on top', 'أصابع كيت كات مقرمشة إضافية على الوش', 35, 'bar', true, 5),
('extra-kinder-bueno', 'Extra Kinder Bueno Bar', 'إكسترا بار كيندر بوينو', 'Extra Kinder Bueno wafer chunks loaded on top', 'قطع كيندر بوينو إضافية على الوش', 35, 'bar', true, 6),
('extra-crunch', 'Extra Roasted Biscuit Crunch', 'إكسترا كرانش بسكوت محمص', 'Extra jar of signature Kixol crispy biscuit crunch', 'إضافة كرانش بسكوت كوفي جوي المحمص', 25, 'special', true, 7),
('extra-candles', 'Birthday Candles & Party Card', 'شموع عيد ميلاد وكارت إهداء', 'Gold sparkler candles + custom Kixol greeting card', 'شموع احتفال ذهبية مع كارت إهداء من Kixol', 40, 'special', true, 8)
on conflict (id) do nothing;
