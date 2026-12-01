-- Temporary, revocable support access. Additive only; no Production execution.
begin;

-- Tenant context is an authoritative server-side membership field. Existing
-- accounts stay fail-closed until a tenant is assigned through the trusted
-- role-management path.
alter table public.app_user_roles
  add column if not exists tenant_key text;

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete restrict,
  tenant_key text not null,
  reason text not null check (length(btrim(reason)) between 3 and 500),
  resource_keys text[] not null,
  requested_actions text[] not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_approvals (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.support_requests(id) on delete cascade,
  approval_type text not null check (approval_type in ('establishment', 'platform_security')),
  approver_id uuid not null references auth.users(id) on delete restrict,
  approver_role text not null check (approver_role in ('admin', 'dev')),
  approved_at timestamptz not null default now(),
  unique (request_id, approval_type)
);

create table if not exists public.support_grants (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.support_requests(id) on delete restrict,
  support_user_id uuid not null references auth.users(id) on delete restrict,
  tenant_key text not null,
  resource_keys text[] not null,
  allowed_actions text[] not null,
  allow_write boolean not null default false,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'active', 'expired', 'revoked', 'ended')),
  starts_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint support_grant_duration check (
    starts_at is null or expires_at is null or
    expires_at <= starts_at + interval '20 minutes'
  )
);

create table if not exists public.support_audit_events (
  id uuid primary key default gen_random_uuid(),
  grant_id uuid references public.support_grants(id) on delete restrict,
  request_id uuid not null references public.support_requests(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  tenant_key text not null,
  event_type text not null check (event_type in (
    'SUPPORT_REQUESTED',
    'SUPPORT_ACCESS_GRANTED',
    'SUPPORT_ACCESS_REVOKED',
    'SUPPORT_SESSION_START',
    'SUPPORT_SESSION_END',
    'SUPPORT_TRANSITION_REJECTED'
  )),
  resource_key text,
  action text,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.support_requests enable row level security;
alter table public.support_approvals enable row level security;
alter table public.support_grants enable row level security;
alter table public.support_audit_events enable row level security;

revoke all on public.support_requests, public.support_approvals,
  public.support_grants, public.support_audit_events
  from public, anon, authenticated;
grant all on public.support_requests, public.support_approvals,
  public.support_grants, public.support_audit_events
  to service_role;

create or replace function private.validate_support_grant(
  p_grant_id uuid,
  p_tenant_key text,
  p_resource_key text,
  p_action text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  g record;
begin
  if auth.uid() is null then
    return false;
  end if;

  select * into g
  from public.support_grants
  where id = p_grant_id;

  if not found
    or g.support_user_id <> auth.uid()
    or g.status <> 'active'
    or g.starts_at is null
    or g.expires_at is null
    or g.starts_at > now()
    or g.expires_at <= now()
    or g.revoked_at is not null
    or g.tenant_key <> p_tenant_key
    or not (p_resource_key = any(g.resource_keys))
    or not (p_action = any(g.allowed_actions))
    or (p_action = 'write' and g.allow_write is not true)
  then
    insert into public.support_audit_events (
      grant_id, request_id, actor_id, tenant_key, event_type,
      resource_key, action, reason
    )
    select g.id, g.request_id, auth.uid(), coalesce(p_tenant_key, g.tenant_key),
      'SUPPORT_TRANSITION_REJECTED', p_resource_key, p_action,
      'grant absent, invalid, expired, revoked or outside scope'
    from public.support_grants g
    where g.id = p_grant_id;

    return false;
  end if;

  insert into public.support_audit_events (
    grant_id, request_id, actor_id, tenant_key, event_type,
    resource_key, action
  ) values (
    g.id, g.request_id, auth.uid(), g.tenant_key,
    'SUPPORT_ACCESS_GRANTED', p_resource_key, p_action
  );
  return true;
end;
$$;

revoke all on function private.validate_support_grant(uuid, text, text, text)
  from public, anon;
grant execute on function private.validate_support_grant(uuid, text, text, text)
  to authenticated;

create or replace function private.prevent_support_self_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.support_requests r
    where r.id = new.request_id
      and r.requester_id = new.approver_id
  ) then
    raise exception 'support requester cannot approve own request'
      using errcode = '23514';
  end if;

  if new.approval_type = 'establishment'
    and new.approver_role <> 'admin' then
    raise exception 'establishment approval requires admin'
      using errcode = '23514';
  end if;

  if new.approval_type = 'platform_security'
    and new.approver_role <> 'dev' then
    raise exception 'platform approval requires dev'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.prevent_support_self_approval()
  from public, anon, authenticated;
drop trigger if exists prevent_support_self_approval on public.support_approvals;
create trigger prevent_support_self_approval
  before insert on public.support_approvals
  for each row execute function private.prevent_support_self_approval();

create or replace function private.prevent_support_grant_without_approvals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'scheduled'
    and not (
      exists (
        select 1 from public.support_approvals a
        where a.request_id = new.request_id
          and a.approval_type = 'establishment'
      )
      and exists (
        select 1 from public.support_approvals a
        where a.request_id = new.request_id
          and a.approval_type = 'platform_security'
      )
    )
  then
    raise exception 'double approval required'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.prevent_support_grant_without_approvals()
  from public, anon, authenticated;
drop trigger if exists prevent_support_grant_without_approvals on public.support_grants;
create trigger prevent_support_grant_without_approvals
  before insert or update on public.support_grants
  for each row execute function private.prevent_support_grant_without_approvals();

create index if not exists support_requests_requester_idx
  on public.support_requests(requester_id, created_at desc);
create index if not exists support_grants_active_idx
  on public.support_grants(support_user_id, status, expires_at);
create index if not exists support_audit_events_grant_idx
  on public.support_audit_events(grant_id, created_at desc);

commit;
