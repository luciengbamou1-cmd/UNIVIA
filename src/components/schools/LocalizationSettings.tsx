"use client";

import { useState, type FormEvent } from "react";
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
  SUPPORTED_TIMEZONES,
  type SchoolLocalizationSettings,
} from "@/lib/localization";

type Props = {
  slug: string;
  initialSettings: SchoolLocalizationSettings;
};

export default function LocalizationSettings({ slug, initialSettings }: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/schools/${encodeURIComponent(slug)}/settings`, {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timezone: settings.timezone,
          locale: settings.locale,
          currency_code: settings.currency_code,
          date_format: settings.date_format,
          time_format: settings.time_format,
          datetime_format: settings.datetime_format,
          number_format: settings.number_format,
          week_start: settings.week_start,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error((body as { error?: string }).error ?? "parametres_non_enregistres");
      setSettings((body as { settings: SchoolLocalizationSettings }).settings);
      setNotice("Paramètres de localisation enregistrés.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "parametres_non_enregistres");
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle = {
    display: "grid",
    gap: 6,
    color: "#526780",
    fontSize: 13,
    fontWeight: 600,
  } as const;
  const inputStyle = {
    minHeight: 42,
    padding: "9px 11px",
    border: "1px solid #d5dee8",
    borderRadius: 8,
    background: "#fff",
    color: "#172b45",
    font: "inherit",
  } as const;

  return (
    <form onSubmit={save} style={{ display: "grid", gap: 14, maxWidth: 760 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
        <label style={fieldStyle}>
          Langue
          <select
            style={inputStyle}
            value={settings.locale}
            onChange={(event) => setSettings({ ...settings, locale: event.target.value })}
          >
            {SUPPORTED_LOCALES.map((locale) => <option key={locale} value={locale}>{locale}</option>)}
          </select>
        </label>
        <label style={fieldStyle}>
          Fuseau horaire
          <select
            style={inputStyle}
            value={settings.timezone}
            onChange={(event) => setSettings({ ...settings, timezone: event.target.value })}
          >
            {SUPPORTED_TIMEZONES.map((timezone) => <option key={timezone} value={timezone}>{timezone}</option>)}
          </select>
        </label>
        <label style={fieldStyle}>
          Devise
          <select
            style={inputStyle}
            value={settings.currency_code}
            onChange={(event) => setSettings({ ...settings, currency_code: event.target.value })}
          >
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code} — {currency.name} ({currency.symbol})
              </option>
            ))}
          </select>
        </label>
        <label style={fieldStyle}>
          Format de date
          <select
            style={inputStyle}
            value={settings.date_format}
            onChange={(event) => setSettings({ ...settings, date_format: event.target.value })}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
          </select>
        </label>
        <label style={fieldStyle}>
          Format horaire
          <select
            style={inputStyle}
            value={settings.time_format}
            onChange={(event) => setSettings({ ...settings, time_format: event.target.value })}
          >
            <option value="HH:mm">HH:mm</option>
            <option value="HH:mm:ss">HH:mm:ss</option>
          </select>
        </label>
        <label style={fieldStyle}>
          Premier jour de la semaine
          <select
            style={inputStyle}
            value={settings.week_start}
            onChange={(event) => setSettings({ ...settings, week_start: Number(event.target.value) })}
          >
            <option value={1}>Lundi</option>
            <option value={0}>Dimanche</option>
          </select>
        </label>
      </div>
      <p style={{ margin: 0, color: "#718197", fontSize: 13 }}>
        La modification de la devise change uniquement l’affichage. Aucun montant n’est converti.
      </p>
      {error ? <p role="alert" style={{ margin: 0, color: "#9c3f32", fontSize: 13 }}>{error}</p> : null}
      {notice ? <p role="status" style={{ margin: 0, color: "#24634b", fontSize: 13 }}>{notice}</p> : null}
      <button
        type="submit"
        disabled={saving}
        style={{
          width: "fit-content",
          minHeight: 42,
          padding: "0 16px",
          border: 0,
          borderRadius: 8,
          background: "#173f70",
          color: "#fff",
          fontWeight: 650,
          cursor: saving ? "wait" : "pointer",
        }}
      >
        {saving ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
