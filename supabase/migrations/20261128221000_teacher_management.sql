begin;

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(btrim(nom)) between 1 and 100),
  prenom text,
  email text,
  telephone text,
  hourly_rate_gnf bigint not null check (hourly_rate_gnf between 0 and 1000000000),
  archived_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists teachers_email_active_idx
  on public.teachers (lower(email), is_demo)
  where email is not null and archived_at is null;
create index if not exists teachers_active_name_idx
  on public.teachers (is_demo, nom, prenom)
  where archived_at is null;

alter table public.courses
  add column if not exists teacher_id uuid references public.teachers(id) on delete set null;
create index if not exists courses_teacher_schedule_active_idx
  on public.courses (teacher_id, jour_semaine, heure_debut)
  where archived_at is null and teacher_id is not null;

create table if not exists public.teacher_activities (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete restrict,
  activity_date date not null,
  subject text not null check (length(btrim(subject)) between 1 and 120),
  classe_id uuid references public.classes(id) on delete set null,
  hours numeric(5,2) not null check (hours > 0 and hours <= 24),
  note text,
  validated boolean not null default false,
  validated_at timestamptz,
  validated_by uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teacher_activity_validation_check check (
    (validated is false and validated_at is null)
    or (validated is true and validated_at is not null)
  )
);
create index if not exists teacher_activities_month_idx
  on public.teacher_activities (teacher_id, activity_date desc)
  where validated is true;

create table if not exists public.teacher_payrolls (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete restrict,
  teacher_name text not null,
  month_start date not null check (extract(day from month_start) = 1),
  total_hours numeric(8,2) not null check (total_hours >= 0),
  hourly_rate_gnf bigint not null check (hourly_rate_gnf between 0 and 1000000000),
  salary_gnf bigint not null check (salary_gnf >= 0),
  is_demo boolean not null default false,
  finalized_by uuid references auth.users(id) on delete set null,
  finalized_at timestamptz not null default now(),
  unique (teacher_id, month_start)
);
create index if not exists teacher_payrolls_month_idx
  on public.teacher_payrolls (is_demo, month_start desc);

alter table public.teachers enable row level security;
alter table public.teacher_activities enable row level security;
alter table public.teacher_payrolls enable row level security;

revoke all on public.teachers, public.teacher_activities, public.teacher_payrolls from anon, authenticated;
grant select, insert, update on public.teachers to authenticated;
grant select, insert, update on public.teacher_activities to authenticated;
grant select, insert on public.teacher_payrolls to authenticated;
grant all on public.teachers, public.teacher_activities, public.teacher_payrolls to service_role;

drop policy if exists "operational access teachers" on public.teachers;
create policy "operational access teachers" on public.teachers
  for all to authenticated
  using (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  )
  with check (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  );

drop policy if exists "operational access teacher activities" on public.teacher_activities;
create policy "operational access teacher activities" on public.teacher_activities
  for all to authenticated
  using (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  )
  with check (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  );

drop policy if exists "operational access teacher payrolls" on public.teacher_payrolls;
create policy "operational access teacher payrolls" on public.teacher_payrolls
  for select to authenticated
  using (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  );
drop policy if exists "operational roles finalize teacher payrolls" on public.teacher_payrolls;
create policy "operational roles finalize teacher payrolls" on public.teacher_payrolls
  for insert to authenticated
  with check (
    (select private.has_app_role('dev'))
    or ((select private.has_app_role('admin')) and is_demo is false)
  );

create or replace function private.validate_teacher_data_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  related_is_demo boolean;
begin
  if tg_table_name = 'courses' then
    if new.teacher_id is not null then
      select t.is_demo into related_is_demo
      from public.teachers t where t.id = new.teacher_id;
      if not found or related_is_demo is distinct from new.is_demo then
        raise exception 'teacher_demo_scope_mismatch' using errcode = '23514';
      end if;
    end if;
  elsif tg_table_name = 'teacher_activities' then
    select t.is_demo into related_is_demo
    from public.teachers t where t.id = new.teacher_id;
    if not found or related_is_demo is distinct from new.is_demo then
      raise exception 'teacher_demo_scope_mismatch' using errcode = '23514';
    end if;
    if new.classe_id is not null then
      select c.is_demo into related_is_demo
      from public.classes c where c.id = new.classe_id;
      if not found or related_is_demo is distinct from new.is_demo then
        raise exception 'class_demo_scope_mismatch' using errcode = '23514';
      end if;
    end if;
  else
    select t.is_demo into related_is_demo
    from public.teachers t where t.id = new.teacher_id;
    if not found or related_is_demo is distinct from new.is_demo then
      raise exception 'teacher_demo_scope_mismatch' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.validate_teacher_data_scope() from public, anon, authenticated;
drop trigger if exists validate_course_teacher_scope on public.courses;
create trigger validate_course_teacher_scope
  before insert or update of teacher_id, is_demo on public.courses
  for each row execute function private.validate_teacher_data_scope();
drop trigger if exists validate_teacher_activity_scope on public.teacher_activities;
create trigger validate_teacher_activity_scope
  before insert or update of teacher_id, classe_id, is_demo on public.teacher_activities
  for each row execute function private.validate_teacher_data_scope();
drop trigger if exists validate_teacher_payroll_scope on public.teacher_payrolls;
create trigger validate_teacher_payroll_scope
  before insert on public.teacher_payrolls
  for each row execute function private.validate_teacher_data_scope();

create or replace function private.prepare_teacher_payroll_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_teacher_name text;
  current_hourly_rate bigint;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    74003,
    pg_catalog.hashtext(new.teacher_id::text || ':' || new.month_start::text)
  );

  select concat_ws(' ', nullif(btrim(t.prenom), ''), btrim(t.nom)), t.hourly_rate_gnf
    into current_teacher_name, current_hourly_rate
  from public.teachers t
  where t.id = new.teacher_id and t.is_demo = new.is_demo
  for update;
  if not found then
    raise exception 'teacher_demo_scope_mismatch' using errcode = '23514';
  end if;
  new.teacher_name := current_teacher_name;
  new.hourly_rate_gnf := current_hourly_rate;

  select coalesce(sum(a.hours), 0)::numeric(8,2)
    into new.total_hours
  from public.teacher_activities a
  where a.teacher_id = new.teacher_id
    and a.is_demo = new.is_demo
    and a.validated is true
    and a.activity_date >= new.month_start
    and a.activity_date < (new.month_start + interval '1 month')::date;
  new.salary_gnf := round(new.total_hours * new.hourly_rate_gnf)::bigint;
  return new;
end;
$$;
revoke all on function private.prepare_teacher_payroll_snapshot() from public, anon, authenticated;
drop trigger if exists prepare_teacher_payroll_snapshot on public.teacher_payrolls;
create trigger prepare_teacher_payroll_snapshot
  before insert on public.teacher_payrolls
  for each row execute function private.prepare_teacher_payroll_snapshot();

create or replace function private.prevent_finalized_teacher_activity_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  activity_teacher_id uuid;
  activity_month date;
begin
  if tg_op = 'INSERT' then
    activity_teacher_id := new.teacher_id;
    activity_month := date_trunc('month', new.activity_date)::date;
    perform pg_catalog.pg_advisory_xact_lock(
      74003,
      pg_catalog.hashtext(activity_teacher_id::text || ':' || activity_month::text)
    );
    if exists (
      select 1 from public.teacher_payrolls p
      where p.teacher_id = activity_teacher_id and p.month_start = activity_month
    ) then
      raise exception 'teacher_payroll_finalized' using errcode = '23514';
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    perform pg_catalog.pg_advisory_xact_lock(
      74003,
      pg_catalog.hashtext(old.teacher_id::text || ':' || date_trunc('month', old.activity_date)::date::text)
    );
    if new.teacher_id is distinct from old.teacher_id
      or new.activity_date is distinct from old.activity_date
      or new.is_demo is distinct from old.is_demo then
      raise exception 'teacher_activity_identity_immutable' using errcode = '23514';
    end if;
    if old.validated is true then
      raise exception 'teacher_activity_validated_immutable' using errcode = '23514';
    end if;
    if exists (
      select 1 from public.teacher_payrolls p
      where p.teacher_id = old.teacher_id
        and p.month_start = date_trunc('month', old.activity_date)::date
    ) then
      raise exception 'teacher_payroll_finalized' using errcode = '23514';
    end if;
    if new.validated is true and (
      new.teacher_id is distinct from old.teacher_id
      or new.activity_date is distinct from old.activity_date
      or new.subject is distinct from old.subject
      or new.classe_id is distinct from old.classe_id
      or new.hours is distinct from old.hours
      or new.note is distinct from old.note
      or new.is_demo is distinct from old.is_demo
    ) then
      raise exception 'teacher_activity_validation_only' using errcode = '23514';
    end if;
    if exists (
      select 1 from public.teacher_payrolls p
      where p.teacher_id = new.teacher_id
        and p.month_start = date_trunc('month', new.activity_date)::date
    ) then
      raise exception 'teacher_payroll_finalized' using errcode = '23514';
    end if;
    return new;
  else
    perform pg_catalog.pg_advisory_xact_lock(
      74003,
      pg_catalog.hashtext(old.teacher_id::text || ':' || date_trunc('month', old.activity_date)::date::text)
    );
    if old.validated is true then
      raise exception 'teacher_activity_validated_immutable' using errcode = '23514';
    end if;
    if exists (
      select 1 from public.teacher_payrolls p
      where p.teacher_id = old.teacher_id
        and p.month_start = date_trunc('month', old.activity_date)::date
    ) then
      raise exception 'teacher_payroll_finalized' using errcode = '23514';
    end if;
    return old;
  end if;
end;
$$;
revoke all on function private.prevent_finalized_teacher_activity_change() from public, anon, authenticated;
drop trigger if exists prevent_finalized_teacher_activity_change on public.teacher_activities;
create trigger prevent_finalized_teacher_activity_change
  before insert or update or delete on public.teacher_activities
  for each row execute function private.prevent_finalized_teacher_activity_change();

drop trigger if exists audit_teachers_changes on public.teachers;
create trigger audit_teachers_changes after insert or update or delete on public.teachers
  for each row execute function private.audit_row_change();
drop trigger if exists audit_teacher_activities_changes on public.teacher_activities;
create trigger audit_teacher_activities_changes after insert or update or delete on public.teacher_activities
  for each row execute function private.audit_row_change();
drop trigger if exists audit_teacher_payrolls_changes on public.teacher_payrolls;
create trigger audit_teacher_payrolls_changes after insert on public.teacher_payrolls
  for each row execute function private.audit_row_change();

create or replace function private.prevent_course_schedule_conflicts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.archived_at is not null then
    return new;
  end if;

  perform pg_advisory_xact_lock(74002, 20261124);

  if exists (
    select 1
    from public.courses as c
    where c.id is distinct from new.id
      and c.is_demo = new.is_demo
      and c.archived_at is null
      and c.jour_semaine = new.jour_semaine
      and new.heure_debut < c.heure_fin
      and new.heure_fin > c.heure_debut
      and (
        c.classe_id = new.classe_id
        or (new.teacher_id is not null and c.teacher_id = new.teacher_id)
        or (
          nullif(lower(btrim(coalesce(new.enseignant, ''))), '') is not null
          and lower(btrim(coalesce(c.enseignant, ''))) = lower(btrim(new.enseignant))
        )
        or (
          nullif(lower(btrim(coalesce(new.salle, ''))), '') is not null
          and lower(btrim(coalesce(c.salle, ''))) = lower(btrim(new.salle))
        )
      )
  ) then
    raise exception 'course_schedule_conflict'
      using errcode = '23P01';
  end if;

  return new;
end;
$$;
drop trigger if exists prevent_course_schedule_conflicts on public.courses;
create trigger prevent_course_schedule_conflicts
  before insert or update of classe_id, teacher_id, enseignant, salle, jour_semaine,
    heure_debut, heure_fin, archived_at, is_demo
  on public.courses
  for each row execute function private.prevent_course_schedule_conflicts();

commit;
