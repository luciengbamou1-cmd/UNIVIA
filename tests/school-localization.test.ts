import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  isValidCurrency,
  isValidLocale,
  isValidTimezone,
} from "../src/lib/localization.ts";

const base = {
  school_id: "school-1",
  school_name: "École fictive",
  slug: "ecole-fictive",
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

test("formatCurrency n'effectue aucune conversion", () => {
  assert.equal(formatCurrency(125000, base), "125\u202f000 FG");
  assert.equal(formatCurrency(125000, { ...base, currency_code: "EUR", currency_symbol: "€", currency_decimals: 2 }), "125\u202f000,00 €");
});

test("formatDate respecte le fuseau établissement", () => {
  const instant = "2026-12-31T23:30:00Z";
  assert.equal(formatDate(instant, { ...base, timezone: "Africa/Conakry" }), "31/12/2026");
  assert.equal(formatDate(instant, { ...base, timezone: "Europe/Paris" }), "01/01/2027");
  assert.equal(formatDate(instant, { ...base, date_format: "YYYY-MM-DD" }), "2026-12-31");
});

test("formatTime calcule l'heure locale sans heure d'été surprise", () => {
  assert.equal(formatTime("2026-12-31T23:30:00Z", base), "23:30");
  assert.equal(formatTime("2026-12-31T23:30:00Z", { ...base, timezone: "Europe/Paris" }), "00:30");
});

test("formatDateTime combine date et heure du tenant", () => {
  assert.equal(formatDateTime("2026-12-31T23:30:00Z", base), "31/12/2026 23:30");
});

test("les paramètres institutionnels sont validés", () => {
  assert.ok(isValidTimezone("Africa/Conakry"));
  assert.ok(isValidTimezone("Europe/Paris"));
  assert.ok(!isValidTimezone("Mars/Olympus"));
  assert.ok(isValidLocale("fr-FR"));
  assert.ok(!isValidLocale("xx"));
  assert.ok(isValidCurrency("GNF"));
  assert.ok(isValidCurrency("EUR"));
  assert.ok(!isValidCurrency("XXX"));
});
