-- Harde les paramètres de localisation après la migration additive #240.
begin;

alter table public.school_settings
  drop constraint if exists school_settings_timezone_check,
  drop constraint if exists school_settings_locale_check;

alter table public.school_settings
  add constraint school_settings_timezone_check
    check (
      timezone = 'UTC'
      or timezone ~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){1,2}$'
    ),
  add constraint school_settings_locale_check
    check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$');

-- La devise reste une étiquette d'affichage: aucune table ne porte de taux
-- de conversion et aucune migration ne transforme les montants existants.
comment on table public.school_settings is
  'Localisation par établissement; la devise ne transforme aucun montant stocké.';

commit;
