-- UNIVIA — Log d'événements notifications.
-- Additive migration: préserve les tables existantes.
-- Dépendances : aucune (indépendante, peut s'appliquer seule).
-- Ce fichier est le vrai contenu de la migration notifications_event_log.
-- Il restaure le schéma de notification existant après réconciliation.

begin;

-- Table de log des événements de notification (suivi des envois, statuts, erreurs)
create table if not exists public.notification_events (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.schools(id) on delete set null,
  recipient_id uuid references auth.users(id) on delete set null,
  channel text not null check (channel in ('email', 'sms', 'push', 'in_app')),
  event_type text not null check (event_type in ('invite', 'reset_password', 'presence_confirmed', 'absence_alert', 'payment_receipt', 'system_alert')),
  status text not null default 'pending' check (status in ('pending', 'sent', 'delivered', 'failed', 'bounced')),
  subject text,
  body text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notification_events_school_idx on public.notification_events (school_id);
create index if not exists notification_events_recipient_idx on public.notification_events (recipient_id);
create index if not exists notification_events_status_idx on public.notification_events (status);
create index if not exists notification_events_created_at_idx on public.notification_events (created_at desc);

alter table public.notification_events enable row level security;

revoke all on public.notification_events from anon, authenticated;
grant select on public.notification_events to authenticated;
grant all on public.notification_events to service_role;

create policy "school scoped notification events" on public.notification_events
for all to authenticated
using (
  school_id = (select private.current_school_id())
  or private.is_platform_admin()
)
with check (
  school_id = (select private.current_school_id())
  or private.is_platform_admin()
);

commit;