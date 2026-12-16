-- VIRTURO initial schema
-- Two domains that never write to each other:
--   catalog (manufacturers, categories, vehicles, vehicle_assets) — admin-only writes, public reads
--   designs (design_projects, design_versions, reference_images, collections…) — owner-scoped
-- Every table has row-level security on. The anon/publishable key can only do what policies allow.

create extension if not exists pg_trgm;

-- ---------- identity ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  locale text not null default 'en' check (locale in ('en', 'ur', 'ar')),
  role text not null default 'user' check (role in ('user', 'creator', 'moderator', 'admin')),
  created_at timestamptz not null default now()
);

-- Emails listed here become admins when they sign up (or immediately, if they already exist).
create table public.admin_emails (
  email text primary key
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ---------- catalog ----------

create table public.manufacturers (
  slug text primary key,
  name text not null,
  country text not null,
  founded int,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table public.categories (
  slug text primary key,
  name text not null,
  blurb text not null default '',
  sort int not null default 0,
  parent_slug text references public.categories (slug)
);

create table public.vehicles (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  manufacturer_slug text not null references public.manufacturers (slug),
  model text not null,
  year int not null check (year between 1885 and 2100),
  trim text,
  categories text[] not null default '{}',
  body_style text not null,
  powertrain text not null,
  markets text[] not null default '{}',
  price_band text check (price_band in ('$', '$$', '$$$', '$$$$')),
  summary text not null default '',
  design_highlights text[] not null default '{}',
  specs jsonb not null default '[]',
  paint_hex text not null default '#8a94a3',
  capability smallint not null default 1 check (capability between 1 and 5),
  model_3d jsonb,
  is_sample boolean not null default false,
  featured boolean not null default false,
  trending boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index vehicles_maker_year_idx on public.vehicles (manufacturer_slug, year);
create index vehicles_categories_idx on public.vehicles using gin (categories);
create index vehicles_model_trgm_idx on public.vehicles using gin (model gin_trgm_ops);

create table public.vehicle_assets (
  id uuid primary key default gen_random_uuid(),
  vehicle_id text not null references public.vehicles (id) on delete cascade,
  kind text not null check (kind in ('photo', 'render', 'ai-concept', 'illustration', 'model-3d')),
  url text not null,
  angle text,
  width int,
  height int,
  author text,
  source_name text not null,
  source_url text,
  license jsonb not null,
  permitted_uses text[] not null default '{display}',
  verification_status text not null default 'unreviewed' check (verification_status in ('unreviewed', 'approved', 'rejected')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (vehicle_id, url)
);

create index vehicle_assets_vehicle_idx on public.vehicle_assets (vehicle_id, sort);

-- ---------- designs ----------

create table public.design_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title text not null default 'Untitled design' check (char_length(title) <= 120),
  notes text check (char_length(notes) <= 4000),
  mode text not null check (mode in ('transform', 'imagine')),
  base_vehicle_slug text references public.vehicles (slug) on delete set null,
  visibility text not null default 'private' check (visibility in ('private', 'link', 'public')),
  allow_remix boolean not null default false,
  is_favorite boolean not null default false,
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index design_projects_owner_idx on public.design_projects (owner_id, updated_at desc);
create index design_projects_public_idx on public.design_projects (visibility, updated_at desc) where visibility = 'public';

create table public.design_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.design_projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  parent_version_id uuid references public.design_versions (id) on delete set null,
  label text not null default 'Version',
  prompt text not null check (char_length(prompt) between 1 and 4000),
  plan jsonb not null,
  provider text not null,
  model text not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed', 'canceled')),
  error text,
  provider_request_id text,
  variation_count smallint not null default 1 check (variation_count between 1 and 4),
  reference_image_ids uuid[] not null default '{}',
  assets jsonb not null default '[]',
  selected_asset_id text,
  credits_charged int not null default 0,
  cost_usd numeric(10, 4),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index design_versions_project_idx on public.design_versions (project_id, created_at);
create index design_versions_status_idx on public.design_versions (status, created_at) where status in ('queued', 'running');

create table public.reference_images (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  storage_path text not null,
  name text not null,
  usage_consent boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.collection_items (
  collection_id uuid not null references public.collections (id) on delete cascade,
  project_id uuid not null references public.design_projects (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, project_id)
);

create table public.saved_vehicles (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  vehicle_slug text not null references public.vehicles (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, vehicle_slug)
);

-- ---------- credits (append-only ledger) ----------

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  delta int not null,
  reason text not null,
  version_id uuid references public.design_versions (id) on delete set null,
  created_at timestamptz not null default now()
);

create index credit_ledger_user_idx on public.credit_ledger (user_id);

create or replace function public.credit_balance()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(delta), 0)::int from public.credit_ledger where user_id = auth.uid();
$$;

-- Atomically charge credits for a version the caller owns. Raises if the balance is too low.
create or replace function public.charge_generation(p_version_id uuid, p_amount int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance int;
  v_owner uuid;
begin
  if p_amount < 0 then raise exception 'invalid amount'; end if;
  select owner_id into v_owner from public.design_versions where id = p_version_id;
  if v_owner is null or v_owner <> auth.uid() then raise exception 'not found'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = auth.uid();
  if v_balance < p_amount then raise exception 'insufficient_credits'; end if;
  insert into public.credit_ledger (user_id, delta, reason, version_id) values (auth.uid(), -p_amount, 'generation', p_version_id);
  update public.design_versions set credits_charged = p_amount where id = p_version_id;
  return v_balance - p_amount;
end;
$$;

-- Refund a failed generation exactly once.
create or replace function public.refund_generation(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.design_versions%rowtype;
begin
  select * into v_row from public.design_versions where id = p_version_id and owner_id = auth.uid();
  if not found or v_row.credits_charged = 0 then return; end if;
  if exists (select 1 from public.credit_ledger where version_id = p_version_id and reason = 'refund') then return; end if;
  insert into public.credit_ledger (user_id, delta, reason, version_id) values (auth.uid(), v_row.credits_charged, 'refund', p_version_id);
end;
$$;

-- Generations started by the caller in the last N seconds (rate limiting).
create or replace function public.recent_generation_count(p_seconds int)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.design_versions
  where owner_id = auth.uid() and created_at > now() - make_interval(secs => p_seconds);
$$;

-- ---------- moderation & audit ----------

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  project_id uuid not null references public.design_projects (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null default auth.uid(),
  action text not null,
  entity text not null,
  entity_id text,
  data jsonb,
  created_at timestamptz not null default now()
);

-- ---------- new-user setup ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case when exists (select 1 from public.admin_emails a where lower(a.email) = lower(new.email)) then 'admin' else 'user' end
  );
  insert into public.credit_ledger (user_id, delta, reason) values (new.id, 30, 'welcome_grant');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

create trigger vehicles_touch before update on public.vehicles for each row execute function public.touch_updated_at();
create trigger design_projects_touch before update on public.design_projects for each row execute function public.touch_updated_at();

-- ---------- row-level security ----------

alter table public.profiles enable row level security;
alter table public.admin_emails enable row level security;
alter table public.manufacturers enable row level security;
alter table public.categories enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_assets enable row level security;
alter table public.design_projects enable row level security;
alter table public.design_versions enable row level security;
alter table public.reference_images enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.saved_vehicles enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.content_reports enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: everyone can read display names (creator profiles); you edit only yours, never your role.
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles self update" on public.profiles for update using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = (select p.role from public.profiles p where p.id = (select auth.uid())));
create policy "profiles admin update" on public.profiles for update using ((select public.is_admin()));

create policy "admin emails admin" on public.admin_emails for all using ((select public.is_admin())) with check ((select public.is_admin()));

-- catalog: public read of published rows; admins write.
create policy "manufacturers read" on public.manufacturers for select using (true);
create policy "manufacturers admin" on public.manufacturers for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories read" on public.categories for select using (true);
create policy "categories admin" on public.categories for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "vehicles read" on public.vehicles for select using (status = 'published' or (select public.is_admin()));
create policy "vehicles admin" on public.vehicles for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "assets read" on public.vehicle_assets for select using (verification_status <> 'rejected' or (select public.is_admin()));
create policy "assets admin" on public.vehicle_assets for all using ((select public.is_admin())) with check ((select public.is_admin()));

-- designs: owners do everything; public/link projects are readable by anyone.
create policy "projects owner" on public.design_projects for all using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "projects shared read" on public.design_projects for select using (visibility in ('public', 'link'));
create policy "projects admin read" on public.design_projects for select using ((select public.is_admin()));
create policy "projects admin moderate" on public.design_projects for update using ((select public.is_admin()));

create policy "versions owner" on public.design_versions for all using (owner_id = (select auth.uid())) with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.design_projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy "versions shared read" on public.design_versions for select using (
  exists (select 1 from public.design_projects p where p.id = project_id and p.visibility in ('public', 'link'))
);
create policy "versions admin read" on public.design_versions for select using ((select public.is_admin()));

create policy "refs owner" on public.reference_images for all using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "collections owner" on public.collections for all using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "collection items owner" on public.collection_items for all using (
  exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid()))
) with check (
  exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid()))
  and exists (select 1 from public.design_projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy "saved vehicles owner" on public.saved_vehicles for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ledger: read your own; writes only through the security-definer functions above.
create policy "ledger read own" on public.credit_ledger for select using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "ledger admin grant" on public.credit_ledger for insert with check ((select public.is_admin()));

create policy "reports create" on public.content_reports for insert with check (reporter_id = (select auth.uid()));
create policy "reports read" on public.content_reports for select using (reporter_id = (select auth.uid()) or (select public.is_admin()));
create policy "reports admin" on public.content_reports for update using ((select public.is_admin()));

create policy "audit admin read" on public.audit_logs for select using ((select public.is_admin()));
create policy "audit insert self" on public.audit_logs for insert with check (actor_id = (select auth.uid()));

-- ---------- storage ----------
-- Both buckets are private. Files live under <user id>/…; the app serves them with short-lived signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('references', 'references', false, 10485760, array['image/png', 'image/jpeg', 'image/webp']),
  ('generations', 'generations', false, 20971520, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "refs files owner" on storage.objects for all
  using (bucket_id = 'references' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'references' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "generation files owner" on storage.objects for all
  using (bucket_id = 'generations' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'generations' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Shared designs: anyone may read generated files that belong to a public or link-shared project.
create policy "generation files shared" on storage.objects for select using (
  bucket_id = 'generations'
  and exists (
    select 1 from public.design_projects p
    where p.id::text = (storage.foldername(name))[2] and p.visibility in ('public', 'link')
  )
);
