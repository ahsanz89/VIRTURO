-- Harden credits and version state.
-- Users may still read/insert their own versions and rename them or pick a variation,
-- but status, assets and charges change only through the guarded functions below.

revoke update on public.design_versions from authenticated, anon;
grant update (label, selected_asset_id) on public.design_versions to authenticated;

-- Charge once per version, only while it is new.
create or replace function public.charge_generation(p_version_id uuid, p_amount int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance int;
  v_row public.design_versions%rowtype;
begin
  if p_amount < 0 or p_amount > 4 then raise exception 'invalid amount'; end if;
  select * into v_row from public.design_versions where id = p_version_id and owner_id = auth.uid();
  if not found then raise exception 'not found'; end if;
  if v_row.status <> 'queued' then raise exception 'not chargeable'; end if;
  if exists (select 1 from public.credit_ledger where version_id = p_version_id and reason = 'generation') then raise exception 'already charged'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = auth.uid();
  if v_balance < p_amount then raise exception 'insufficient_credits'; end if;
  if p_amount > 0 then
    insert into public.credit_ledger (user_id, delta, reason, version_id) values (auth.uid(), -p_amount, 'generation', p_version_id);
  end if;
  update public.design_versions set credits_charged = p_amount where id = p_version_id;
  return v_balance - p_amount;
end;
$$;

-- Refund exactly what was charged, only for failed versions, only once.
create or replace function public.refund_generation(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_charged int;
begin
  if not exists (select 1 from public.design_versions where id = p_version_id and owner_id = auth.uid() and status = 'failed') then return; end if;
  if exists (select 1 from public.credit_ledger where version_id = p_version_id and reason = 'refund') then return; end if;
  select coalesce(-sum(delta), 0) into v_charged from public.credit_ledger where version_id = p_version_id and reason = 'generation';
  if v_charged <= 0 then return; end if;
  insert into public.credit_ledger (user_id, delta, reason, version_id) values (auth.uid(), v_charged, 'refund', p_version_id);
end;
$$;

-- State transitions (queued → running → completed | failed).
create or replace function public.start_version(p_version_id uuid, p_request_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.design_versions set provider_request_id = p_request_id, status = 'running'
  where id = p_version_id and owner_id = auth.uid() and status = 'queued';
end; $$;

create or replace function public.complete_version(p_version_id uuid, p_assets jsonb, p_cost numeric)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  update public.design_versions
  set status = 'completed', assets = p_assets, selected_asset_id = p_assets -> 0 ->> 'id', cost_usd = p_cost, completed_at = now()
  where id = p_version_id and owner_id = auth.uid() and status in ('queued', 'running');
  get diagnostics v_count = row_count;
  return v_count > 0;
end; $$;

create or replace function public.fail_version(p_version_id uuid, p_error text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  update public.design_versions
  set status = 'failed', error = left(p_error, 500), completed_at = now()
  where id = p_version_id and owner_id = auth.uid() and status in ('queued', 'running');
  get diagnostics v_count = row_count;
  if v_count > 0 then perform public.refund_generation(p_version_id); end if;
  return v_count > 0;
end; $$;

-- Nothing here is for signed-out callers; the trigger function is for the trigger only.
revoke execute on function public.charge_generation(uuid, int), public.refund_generation(uuid), public.credit_balance(),
  public.recent_generation_count(int), public.start_version(uuid, text), public.complete_version(uuid, jsonb, numeric),
  public.fail_version(uuid, text), public.handle_new_user() from public, anon;
revoke execute on function public.handle_new_user() from authenticated;
grant execute on function public.charge_generation(uuid, int), public.refund_generation(uuid), public.credit_balance(),
  public.recent_generation_count(int), public.start_version(uuid, text), public.complete_version(uuid, jsonb, numeric),
  public.fail_version(uuid, text) to authenticated;

-- Keep pg_trgm out of the exposed schema.
create schema if not exists extensions;
alter extension pg_trgm set schema extensions;
