import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { accountHome, resolveSignedInAccount } from "@/lib/account-access";
import PublicLanding from "@/components/landing/PublicLanding";

export const metadata: Metadata = {
  title: "UNIVIA — Suivi des présences et opérations académiques",
  description:
    "UNIVIA accompagne les établissements d’enseignement dans l’organisation des dossiers étudiants, du pointage QR et du suivi des présences. Périmètre pilote ciblé en Guinée.",
  alternates: {
    canonical: "/",
  },
  robots: { index: true, follow: true },
  openGraph: {
    title: "UNIVIA — Suivi des présences et opérations académiques",
    description:
      "Pointage QR, gestion des dossiers étudiants et consultation des présences pour les établissements d’enseignement.",
    url: "/",
    siteName: "UNIVIA",
    type: "website",
    locale: "fr_GN",
  },
  twitter: {
    card: "summary",
    title: "UNIVIA — Suivi des présences et opérations académiques",
    description:
      "Pointage QR, gestion des dossiers étudiants et consultation des présences pour les établissements d’enseignement.",
  },
};

export default async function Home() {
  const jar = await cookies();
  const accessToken = jar.get(SESSION_COOKIE)?.value ?? "";
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) return <PublicLanding />;

  const account = await resolveSignedInAccount(accessToken, refreshToken);
  if (account) redirect(accountHome(account));
  redirect("/login");
}
