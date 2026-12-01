export type SchoolLocalizationSettings = {
  school_id: string;
  school_name: string;
  slug: string;
  timezone: string;
  locale: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimals: number;
  date_format: string;
  time_format: string;
  datetime_format: string;
  number_format: string;
  week_start: number;
};

export type LocalizationDefaults = Pick<
  SchoolLocalizationSettings,
  "timezone" | "locale" | "currency_code" | "currency_symbol" |
  "currency_decimals" | "date_format" | "time_format" |
  "datetime_format" | "number_format" | "week_start"
>;

export const DEFAULT_LOCALIZATION: LocalizationDefaults = {
  timezone: "Africa/Conakry",
  locale: "fr-FR",
  currency_code: "GNF",
  currency_symbol: "FG",
  currency_decimals: 0,
  date_format: "DD/MM/YYYY",
  time_format: "HH:mm",
  datetime_format: "DD/MM/YYYY HH:mm",
  number_format: "fr-FR",
  week_start: 1,
};

export const SUPPORTED_TIMEZONES = [
  "Africa/Conakry",
  "Africa/Dakar",
  "Africa/Abidjan",
  "Africa/Bamako",
  "Africa/Nouakchott",
  "Africa/Ouagadougou",
  "Africa/Niamey",
  "Africa/Lome",
  "Africa/Porto-Novo",
  "Europe/Paris",
  "UTC",
] as const;

export const SUPPORTED_LOCALES = [
  "fr-FR",
  "fr-SN",
  "fr-CI",
  "fr-ML",
  "fr-BF",
  "fr-NE",
  "fr-TG",
  "fr-BJ",
  "en-US",
] as const;

export const SUPPORTED_CURRENCIES = [
  { code: "GNF", symbol: "FG", decimals: 0, name: "Franc guinéen" },
  { code: "XOF", symbol: "CFA", decimals: 0, name: "Franc CFA BCEAO" },
  { code: "XAF", symbol: "FCFA", decimals: 0, name: "Franc CFA BEAC" },
  { code: "EUR", symbol: "€", decimals: 2, name: "Euro" },
  { code: "USD", symbol: "$", decimals: 2, name: "Dollar US" },
] as const;

export function isValidTimezone(timezone: string): boolean {
  if (!(SUPPORTED_TIMEZONES as readonly string[]).includes(timezone)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function isValidLocale(locale: string): boolean {
  if (!(SUPPORTED_LOCALES as readonly string[]).includes(locale)) return false;
  try {
    new Intl.DateTimeFormat(locale).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function isValidCurrency(code: string): boolean {
  return SUPPORTED_CURRENCIES.some((currency) => currency.code === code);
}

function parseDate(value: string): Date | null {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return value.toString();
  }
}

export function formatCurrency(
  amount: number,
  settings: Pick<
    SchoolLocalizationSettings,
    "currency_code" | "currency_symbol" | "currency_decimals" | "number_format"
  >
): string {
  const decimals = Number.isInteger(settings.currency_decimals)
    ? Math.max(0, Math.min(3, settings.currency_decimals))
    : 0;
  const formatted = formatNumberWithDecimals(amount, settings.number_format, decimals);
  return `${formatted} ${settings.currency_symbol || settings.currency_code}`.trim();
}

function formatNumberWithDecimals(value: number, locale: string, decimals: number): string {
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals);
  }
}

export function formatDate(
  isoDate: string,
  settings: Pick<SchoolLocalizationSettings, "date_format" | "locale" | "timezone">
): string {
  const date = parseDate(isoDate);
  if (!date) return "—";
  const parts = new Intl.DateTimeFormat(settings.locale, {
    timeZone: settings.timezone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const day = value("day");
  const month = value("month");
  const year = value("year");
  if (settings.date_format === "YYYY-MM-DD") return `${year}-${month}-${day}`;
  if (settings.date_format === "MM/DD/YYYY") return `${month}/${day}/${year}`;
  return `${day}/${month}/${year}`;
}

export function formatTime(
  isoDateTime: string,
  settings: Pick<SchoolLocalizationSettings, "time_format" | "locale" | "timezone">
): string {
  const date = parseDate(isoDateTime);
  if (!date) return "—";
  const parts = new Intl.DateTimeFormat(settings.locale, {
    timeZone: settings.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("hour")}:${value("minute")}`;
}

export function formatDateTime(
  isoDateTime: string,
  settings: Pick<SchoolLocalizationSettings, "datetime_format" | "locale" | "timezone">
): string {
  const dateFormat = settings.datetime_format
    .replace(/\s+HH:mm(?::ss)?$/, "")
    .trim();
  const timeFormat: "HH:mm" | "HH:mm:ss" =
    settings.datetime_format.endsWith("ss") ? "HH:mm:ss" : "HH:mm";
  const date = formatDate(isoDateTime, {
    date_format: dateFormat,
    locale: settings.locale,
    timezone: settings.timezone,
  });
  const time = formatTime(isoDateTime, {
    time_format: timeFormat,
    locale: settings.locale,
    timezone: settings.timezone,
  });
  return `${date} ${time}`.trim();
}
