"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import styles from "@/components/dashboard/Management.module.css";

type ClassItem = { id: string; nom: string };
type Student = {
  id: string;
  nom: string;
  prenom: string | null;
  code_qr: string;
  classe_id: string;
  email: string | null;
  telephone: string | null;
  created_at: string;
};

async function requestJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((body as { error?: string }).error ?? "erreur");
  return body as T;
}

function errorLabel(code: string): string {
  const labels: Record<string, string> = {
    classe_invalide: "La classe sélectionnée n'appartient pas à cet établissement.",
    champs_invalides: "Vérifie les champs saisis.",
    matricule_duplique: "Ce matricule existe déjà.",
    creation_impossible: "La fiche élève n'a pas pu être créée.",
    trop_de_requetes: "Trop de demandes. Réessaie dans une minute.",
  };
  return labels[code] ?? "Une erreur est survenue. Vérifie les informations et réessaie.";
}

export default function StudentManager({ slug, classes }: { slug: string; classes: ClassItem[] }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [classeId, setClasseId] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [codeQr, setCodeQr] = useState("");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const className = useMemo(() => new Map(classes.map((item) => [item.id, item.nom])), [classes]);
  const filteredStudents = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("fr");
    return students.filter((student) => {
      const fullName = [student.prenom, student.nom].filter(Boolean).join(" ").toLocaleLowerCase("fr");
      const matchesQuery = !term || [fullName, student.code_qr, student.email ?? "", student.telephone ?? ""]
        .some((value) => value.toLocaleLowerCase("fr").includes(term));
      const matchesClass = classFilter === "all" || student.classe_id === classFilter;
      return matchesQuery && matchesClass;
    });
  }, [students, query, classFilter]);

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await requestJson<{ students: Student[] }>(
        await fetch(`/api/schools/${encodeURIComponent(slug)}/students?page=1&perPage=100`, {
          credentials: "same-origin",
          cache: "no-store",
        })
      );
      setStudents(result.students);
    } catch (cause) {
      setError(errorLabel(cause instanceof Error ? cause.message : "erreur_base"));
    }
  }, [slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function createStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await requestJson(await fetch(`/api/schools/${encodeURIComponent(slug)}/students`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom,
          prenom: prenom || null,
          classe_id: classeId,
          email: email || null,
          telephone: telephone || null,
          code_qr: codeQr || undefined,
        }),
      }));
      setNom("");
      setPrenom("");
      setEmail("");
      setTelephone("");
      setCodeQr("");
      setNotice("Fiche élève créée.");
      await load();
    } catch (cause) {
      setError(errorLabel(cause instanceof Error ? cause.message : "creation_impossible"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.manager} aria-label="Gestion des étudiants">
      <div className={styles.panel}>
        <div className={styles.pagination}>
          <div>
            <h2 className={styles.panelTitle}>Ajouter un étudiant</h2>
            <p className={styles.hint}>Les fiches et matricules sont limités à cet établissement.</p>
          </div>
          <span className={styles.muted}>Nouveau dossier</span>
        </div>
        <form onSubmit={createStudent} className={styles.manager} style={{ marginTop: 16 }}>
          <div className={styles.formGrid}>
            <label className={styles.field}>Nom *
              <input className={styles.input} required minLength={1} maxLength={100} value={nom} onChange={(event) => setNom(event.target.value)} />
            </label>
            <label className={styles.field}>Prénom
              <input className={styles.input} maxLength={100} value={prenom} onChange={(event) => setPrenom(event.target.value)} />
            </label>
            <label className={styles.field}>Classe *
              <select className={styles.select} required value={classeId} onChange={(event) => setClasseId(event.target.value)}>
                <option value="">Choisir une classe</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.nom}</option>)}
              </select>
            </label>
            <label className={styles.field}>Matricule QR (facultatif)
              <input className={styles.input} maxLength={64} value={codeQr} onChange={(event) => setCodeQr(event.target.value)} placeholder="Généré automatiquement" />
            </label>
            <label className={styles.field}>E-mail (facultatif)
              <input className={styles.input} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className={styles.field}>Téléphone (facultatif)
              <input className={styles.input} maxLength={32} value={telephone} onChange={(event) => setTelephone(event.target.value)} />
            </label>
          </div>
          <div className={styles.actions}>
            <button className={styles.button} type="submit" disabled={busy || !classeId}>
              {busy ? "Création…" : "Ajouter l'étudiant"}
            </button>
          </div>
        </form>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        {notice ? <p className={styles.success} role="status">{notice}</p> : null}
      </div>

      <div className={styles.manager}>
        <div className={styles.pagination}>
          <div>
            <h2 className={styles.panelTitle}>Liste des étudiants</h2>
            <p className={styles.hint}>{students.length} fiche(s) chargée(s), jusqu'à 100 dossiers actifs.</p>
          </div>
          <button className={styles.buttonSecondary} type="button" onClick={() => void load()}>Actualiser</button>
        </div>

        <div className={styles.toolbar}>
          <label className={styles.field}>
            Rechercher
            <input className={styles.input} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, matricule, e-mail ou téléphone" />
          </label>
          <label className={styles.field}>
            Classe
            <select className={styles.select} value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
              <option value="all">Toutes les classes</option>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.nom}</option>)}
            </select>
          </label>
          <span className={styles.muted}>{filteredStudents.length} résultat(s)</span>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th>Étudiant</th><th>Classe</th><th>Matricule QR</th><th>Contact</th></tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => {
                const fullName = [student.prenom, student.nom].filter(Boolean).join(" ");
                const initials = [student.prenom?.[0], student.nom[0]].filter(Boolean).join("").toUpperCase();
                return (
                  <tr key={student.id}>
                    <td>
                      <div className={styles.studentIdentity}>
                        <span className={styles.studentInitials}>{initials}</span>
                        <span><strong className={styles.name}>{fullName}</strong></span>
                      </div>
                    </td>
                    <td>{className.get(student.classe_id) ?? "—"}</td>
                    <td><span className={styles.muted}>{student.code_qr}</span></td>
                    <td>{student.telephone ?? student.email ?? "—"}</td>
                  </tr>
                );
              })}
              {!filteredStudents.length ? (
                <tr><td colSpan={4} className={styles.empty}>Aucun étudiant ne correspond à cette sélection.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className={styles.hint}>La recherche et le filtre s'appliquent aux 100 premières fiches chargées. La modification et l'archivage ne sont pas encore exposés dans cette interface.</p>
      </div>
    </section>
  );
}
