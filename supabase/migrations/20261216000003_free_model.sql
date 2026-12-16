-- VIRTURO is free for everyone: remove the credit system and replace it with a fair-use daily limit.

-- New users no longer receive credits.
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
  return new;
end;
$$;

-- Failing a version no longer refunds anything.
create or replace function public.fail_version(p_version_id uuid, p_error text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  update public.design_versions
  set status = 'failed', error = left(p_error, 500), completed_at = now()
  where id = p_version_id and owner_id = auth.uid() and status in ('queued', 'running');
  get diagnostics v_count = row_count;
  return v_count > 0;
end; $$;

drop function if exists public.charge_generation(uuid, int);
drop function if exists public.refund_generation(uuid);
drop function if exists public.credit_balance();
drop table if exists public.credit_ledger;

-- Images the caller generated (or is generating) since midnight UTC. Failed runs don't count.
create or replace function public.images_today()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(variation_count), 0)::int from public.design_versions
  where owner_id = auth.uid() and status <> 'failed' and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;

revoke execute on function public.images_today() from public, anon;
grant execute on function public.images_today() to authenticated;

-- complete_version also records which free provider actually produced the images.
drop function if exists public.complete_version(uuid, jsonb, numeric);
create or replace function public.complete_version(p_version_id uuid, p_assets jsonb, p_cost numeric, p_provider text default null, p_model text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  update public.design_versions
  set status = 'completed', assets = p_assets, selected_asset_id = p_assets -> 0 ->> 'id', cost_usd = p_cost,
      provider = coalesce(left(p_provider, 40), provider), model = coalesce(left(p_model, 120), model),
      variation_count = greatest(1, least(4, jsonb_array_length(p_assets))), completed_at = now()
  where id = p_version_id and owner_id = auth.uid() and status in ('queued', 'running');
  get diagnostics v_count = row_count;
  return v_count > 0;
end; $$;
revoke execute on function public.complete_version(uuid, jsonb, numeric, text, text) from public, anon;
grant execute on function public.complete_version(uuid, jsonb, numeric, text, text) to authenticated;
