create extension if not exists pgcrypto;

create or replace function public.is_amanah_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users
    where id = (select auth.uid())
      and coalesce(raw_app_meta_data ->> 'role', '') = 'admin'
  );
$$;

revoke all on function public.is_amanah_admin() from public;
grant execute on function public.is_amanah_admin() to authenticated;
grant execute on function public.is_amanah_admin() to anon;

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 3 and 100),
  category text not null check (length(category) between 2 and 40),
  summary text not null check (length(summary) between 10 and 500),
  suggested_amount numeric(12, 2) not null default 0 check (suggested_amount >= 0),
  impact_label text not null default 'Suggested contribution' check (length(impact_label) <= 120),
  is_published boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  kind text not null check (kind in ('bank_transfer', 'hosted_link')),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  destination text not null default '',
  instructions text not null default '' check (length(instructions) <= 500),
  checkout_url text not null default '',
  is_enabled boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, currency),
  constraint payment_method_destination check (
    (kind = 'bank_transfer' and length(destination) between 4 and 160)
    or (kind = 'hosted_link' and length(checkout_url) between 9 and 2000 and checkout_url ~ '^https://[^[:space:]]+$')
  )
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists campaigns_set_updated_at on public.campaigns;
create trigger campaigns_set_updated_at
before update on public.campaigns
for each row execute function public.set_updated_at();

drop trigger if exists payment_methods_set_updated_at on public.payment_methods;
create trigger payment_methods_set_updated_at
before update on public.payment_methods
for each row execute function public.set_updated_at();

alter table public.campaigns enable row level security;
alter table public.payment_methods enable row level security;
alter table public.campaigns force row level security;
alter table public.payment_methods force row level security;

drop policy if exists "Anyone can read published campaigns" on public.campaigns;
create policy "Anyone can read published campaigns"
on public.campaigns for select
to anon, authenticated
using (is_published or (select public.is_amanah_admin()));

drop policy if exists "Admins manage campaigns" on public.campaigns;
create policy "Admins manage campaigns"
on public.campaigns for all
to authenticated
using ((select public.is_amanah_admin()))
with check ((select public.is_amanah_admin()));

drop policy if exists "Anyone can read enabled payment methods" on public.payment_methods;
create policy "Anyone can read enabled payment methods"
on public.payment_methods for select
to anon, authenticated
using (is_enabled or (select public.is_amanah_admin()));

drop policy if exists "Admins manage payment methods" on public.payment_methods;
create policy "Admins manage payment methods"
on public.payment_methods for all
to authenticated
using ((select public.is_amanah_admin()))
with check ((select public.is_amanah_admin()));

grant select on public.campaigns, public.payment_methods to anon, authenticated;
grant insert, update, delete on public.campaigns, public.payment_methods to authenticated;

insert into public.campaigns
  (slug, title, category, summary, suggested_amount, impact_label, is_published, sort_order)
values
  ('ramadan-food-and-essentials', 'Make room for one more at iftar', 'Ramadan', 'Help make nourishing food and essential support more accessible to neighbours observing Ramadan.', 2500, 'Illustrative suggested amount', false, 10),
  ('community-food-support', 'A table with enough', 'Essentials', 'Support community access to nourishing food and everyday essentials with dignity.', 2500, 'Illustrative suggested amount', false, 20),
  ('community-learning', 'Room to grow', 'Learning', 'Support welcoming, community-led learning spaces for children.', 4000, 'Illustrative suggested amount', false, 30),
  ('community-wellbeing', 'Care, within reach', 'Wellbeing', 'Help connect families with practical wellbeing and community support.', 1500, 'Illustrative suggested amount', false, 40)
on conflict (slug) do nothing;

insert into public.payment_methods
  (name, kind, currency, destination, instructions, is_enabled, sort_order)
values
  ('Charity bank transfer', 'bank_transfer', 'PKR', 'PK75TMFB0000000103772691',
   'Use your banking or Easypaisa app to make a bank transfer. Verify that the recipient name shown by your bank is the intended charity before confirming.',
   false, 10)
on conflict (name, currency) do nothing;
