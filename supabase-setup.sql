-- Video HuB database setup for Supabase
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  video_url text not null,
  thumbnail_url text not null,
  title text,
  tags text[] not null default '{}',
  country text,
  category_id uuid references public.categories(id) on delete set null,
  is_popular boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  destination_url text not null,
  placement text not null check (placement in ('top','popup')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.videos enable row level security;
alter table public.ads enable row level security;

-- Public visitors can read the published catalogue and active ads.
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);
drop policy if exists "Public read videos" on public.videos;
create policy "Public read videos" on public.videos for select using (true);
drop policy if exists "Public read active ads" on public.ads;
create policy "Public read active ads" on public.ads for select using (active = true);

-- Only authenticated users explicitly listed in admin_users can manage content.
create or replace function public.is_video_hub_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories for all to authenticated
using (public.is_video_hub_admin()) with check (public.is_video_hub_admin());

drop policy if exists "Admins manage videos" on public.videos;
create policy "Admins manage videos" on public.videos for all to authenticated
using (public.is_video_hub_admin()) with check (public.is_video_hub_admin());

drop policy if exists "Admins manage ads" on public.ads;
create policy "Admins manage ads" on public.ads for all to authenticated
using (public.is_video_hub_admin()) with check (public.is_video_hub_admin());

-- admin_users intentionally has no public read/write policy.
