-- Create a Supabase project, then run this file in SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'operator' check (role in ('admin','operator')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'operator')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  customer_name text not null,
  phone text not null,
  file_name text,
  file_url text,
  page_count integer not null check (page_count > 0 and page_count <= 10000),
  paper_size text not null default 'A4',
  color_mode text not null default 'B&W',
  sides text not null default 'Satu sisi',
  finishing text not null default 'Tidak ada',
  total integer not null check (total >= 0),
  status text not null default 'Waiting' check (status in ('Waiting','Printing','Ready','Completed','Cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  quantity numeric not null default 0,
  unit text not null default 'pcs',
  low_stock_threshold numeric not null default 5,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.inventory enable row level security;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()))
$$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin());
drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public creates orders" on public.orders;
create policy "Public creates orders" on public.orders for insert to anon, authenticated with check (page_count > 0 and page_count <= 10000 and total >= 0);
drop policy if exists "Staff view orders" on public.orders;
create policy "Staff view orders" on public.orders for select to authenticated using (public.is_staff());
drop policy if exists "Staff update orders" on public.orders;
create policy "Staff update orders" on public.orders for update to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders" on public.orders for delete to authenticated using (public.is_admin());

drop policy if exists "Staff manage inventory" on public.inventory;
create policy "Staff manage inventory" on public.inventory for all to authenticated using (public.is_staff()) with check (public.is_staff());

insert into public.inventory (name, quantity, unit, low_stock_threshold) values
 ('Kertas HVS A4',18,'rim',5),('Kertas HVS F4',3,'rim',5),('Toner printer',2,'cartridge',3),('Spiral comb',64,'pcs',15)
on conflict (name) do nothing;

-- Promote a trusted account after creating it via Supabase Auth:
-- update public.profiles set role = 'admin', full_name = 'Owner Takaoka' where id = (select id from auth.users where email = 'owner@example.com');
