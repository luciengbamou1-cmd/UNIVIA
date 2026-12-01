import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { resolveSchoolAccess } from "@/lib/school-access";
import { DEFAULT_LOCALIZATION, type SchoolLocalizationSettings } from "@/lib/localization";
import SchoolShell from "@/components/schools/SchoolShell";
import LocalizationSettings from "@/components/schools/LocalizationSettings";
import styles from "@/components/schools/SchoolWorkspace.module.css";

export const metadata = { title: "Paramètres — UNIVIA" };

export default async function SchoolSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const jar = await cookies();
  const result = await resolveSchoolAccess(
    jar.get(SESSION_COOKIE)?.value,
    slug,
    jar.get(REFRESH_COOKIE)?.value
  );

  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    if (result.status === 404) notFound();
    redirect(`/${slug}/dashboard`);
  }

  const { access } = result;
  if (!["dev", "director", "admin"].includes(access.role)) redirect(`/${slug}/dashboard`);

  const { data } = await access.supabase
    .from("school_settings")
    .select("timezone,locale,currency_code,currency_symbol,currency_decimals,date_format,time_format,datetime_format,number_format,week_start")
    .eq("school_id", access.school.id)
    .maybeSingle();

  const settings: SchoolLocalizationSettings = {
    school_id: access.school.id,
    school_name: access.school.name,
    slug: access.school.slug,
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

  return (
    <SchoolShell schoolName={access.school.name} slug={slug} role={access.role} email={access.email}>
      <div className={styles.page}>
        <header className={styles.pageHeader}>
          <div className={styles.pageIntro}>
            <p className={styles.eyebrow}>ESPACE ÉTABLISSEMENT · PARAMÈTRES</p>
            <h1 className={styles.title}>Localisation</h1>
            <p className={styles.lead}>Configure la langue, la devise, le fuseau horaire et les formats propres à {access.school.name}.</p>
          </div>
        </header>
        <section className={styles.panel} aria-label="Paramètres de localisation">
          <LocalizationSettings slug={slug} initialSettings={settings} />
        </section>
      </div>
    </SchoolShell>
  );
}
