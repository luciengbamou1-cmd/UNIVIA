import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { resolveSchoolAccess } from "@/lib/school-access";
import SchoolShell from "@/components/schools/SchoolShell";
import SupportWorkspace from "@/components/schools/SupportWorkspace";
import styles from "@/components/schools/SchoolWorkspace.module.css";

export const metadata = { title: "Support — UNIVIA" };

export default async function SchoolSupportPage({ params }: { params: Promise<{ slug: string }> }) {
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
  const canManage = access.role === "director" || access.role === "admin";

  return (
    <SchoolShell
      schoolName={access.school.name}
      slug={slug}
      role={access.role}
      email={access.email}
    >
      <div className={styles.page}>
        <header className={styles.pageHeader}>
          <div className={styles.pageIntro}>
            <p className={styles.eyebrow}>ASSISTANCE ET INCIDENTS</p>
            <h1 className={styles.title}>Support</h1>
            <p className={styles.lead}>
              Créez une demande pour {access.school.name} et suivez son état. Les pièces jointes et les engagements de service restent à finaliser.
            </p>
          </div>
          <span className={styles.pill}>Périmètre établissement</span>
        </header>
        <SupportWorkspace slug={slug} canManage={canManage} />
      </div>
    </SchoolShell>
  );
}
