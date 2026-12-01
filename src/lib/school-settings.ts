"use server";

import { createServerSupabase } from "@/lib/auth";
import {
  DEFAULT_LOCALIZATION,
  type SchoolLocalizationSettings,
} from "@/lib/localization";

export {
  DEFAULT_LOCALIZATION,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
  SUPPORTED_TIMEZONES,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatTime,
  isValidCurrency,
  isValidLocale,
  isValidTimezone,
  type SchoolLocalizationSettings,
} from "@/lib/localization";

export type SchoolSettings = SchoolLocalizationSettings;

export async function getSchoolSettings(
  accessToken: string,
  schoolId: string
): Promise<SchoolSettings | null> {
  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase
    .from("school_settings")
    .select("school_id,timezone,locale,currency_code,currency_symbol,currency_decimals,date_format,time_format,datetime_format,number_format,week_start")
    .eq("school_id", schoolId)
    .maybeSingle();
  if (error) return null;

  return {
    school_id: schoolId,
    school_name: "",
    slug: "",
    timezone: data?.timezone ?? DEFAULT_LOCALIZATION.timezone,
    locale: data?.locale ?? DEFAULT_LOCALIZATION.locale,
    currency_code: data?.currency_code ?? DEFAULT_LOCALIZATION.currency_code,
    currency_symbol: data?.currency_symbol ?? DEFAULT_LOCALIZATION.currency_symbol,
    currency_decimals: data?.currency_decimals ?? DEFAULT_LOCALIZATION.currency_decimals,
    date_format: data?.date_format ?? DEFAULT_LOCALIZATION.date_format,
    time_format: data?.time_format ?? DEFAULT_LOCALIZATION.time_format,
    datetime_format: data?.datetime_format ?? DEFAULT_LOCALIZATION.datetime_format,
    number_format: data?.number_format ?? DEFAULT_LOCALIZATION.number_format,
    week_start: data?.week_start ?? DEFAULT_LOCALIZATION.week_start,
  };
}

export async function getCurrentSchoolSettings(
  accessToken: string
): Promise<SchoolSettings | null> {
  const supabase = createServerSupabase(accessToken);
  const { data, error } = await supabase.rpc("get_current_school_settings");
  if (error || !data) return null;
  return data as SchoolSettings;
}
